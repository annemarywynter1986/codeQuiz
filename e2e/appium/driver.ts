import { remote, type Browser } from 'webdriverio';

import { APPIUM_PORT, assertSimulatorAvailable, capabilities } from './config';

export type App = Browser;

const DEFAULT_TIMEOUT = 20_000;

export async function launchApp(): Promise<App> {
  assertSimulatorAvailable();

  return remote({
    hostname: '127.0.0.1',
    port: APPIUM_PORT,
    path: '/',
    logLevel: 'error',
    connectionRetryTimeout: 300_000,
    connectionRetryCount: 2,
    capabilities: capabilities(),
  });
}

/**
 * On iOS a React Native `testID` becomes the element's accessibility
 * identifier, so specs address elements the same way they do in Playwright.
 */
export const byTestId = (app: App, testId: string) => app.$(`~${testId}`);

export async function waitForTestId(app: App, testId: string, timeout = DEFAULT_TIMEOUT) {
  const element = byTestId(app, testId);
  await element.waitForDisplayed({ timeout, timeoutMsg: `"${testId}" never appeared` });
  return element;
}

export async function tapTestId(app: App, testId: string, timeout = DEFAULT_TIMEOUT) {
  const element = await waitForTestId(app, testId, timeout);
  await element.click();
  return element;
}

/**
 * Taps an element that may be scrolled out of view.
 *
 * Waits only for existence, not visibility — the results screen's actions sit
 * below its misses-review list, so they are mounted but off-screen. WebdriverIO
 * scrolls them into view as part of the click.
 */
export async function tapMaybeOffscreen(app: App, testId: string, timeout = DEFAULT_TIMEOUT) {
  const element = byTestId(app, testId);
  await element.waitForExist({ timeout, timeoutMsg: `"${testId}" does not exist` });
  await element.click();
  return element;
}

export async function isTestIdDisplayed(app: App, testId: string) {
  const element = byTestId(app, testId);
  return (await element.isExisting()) && (await element.isDisplayed());
}

/**
 * Reads an element's text.
 *
 * A React Native `View` exposes no text of its own on iOS, so for container
 * testIDs this falls back to concatenating the static text of its descendants.
 */
export async function textOfTestId(app: App, testId: string) {
  const element = await waitForTestId(app, testId);

  const direct =
    (await element.getAttribute('value')) ||
    (await element.getAttribute('label')) ||
    (await element.getText());
  if (direct && String(direct).trim()) return String(direct);

  // Relative XPath, so the search is scoped to this element's subtree. A
  // `**/`-prefixed class chain searches from the root instead and comes back
  // empty here.
  const descendants = await element.$$('.//XCUIElementTypeStaticText');
  const parts: string[] = [];
  for (const child of descendants) {
    const text = (await child.getAttribute('label')) || (await child.getText());
    if (text) parts.push(String(text));
  }
  return parts.join(' ');
}

/**
 * Reads the integer out of a value element.
 *
 * Prefers the dedicated `<testId>-value` Text node where the build has one.
 * Otherwise it falls back to the container, whose text concatenates the value
 * with its label — "1 Day streak Best 1" — so it takes the FIRST digit group
 * rather than stripping all non-digits, which would read that as 11.
 */
export async function numberOfTestId(app: App, testId: string) {
  const valueNode = byTestId(app, `${testId}-value`);
  const source = (await valueNode.isExisting()) ? `${testId}-value` : testId;
  const raw = await textOfTestId(app, source);

  const match = String(raw).match(/\d+/);
  if (!match) {
    throw new Error(`No number found in "${source}" (read: ${JSON.stringify(raw)})`);
  }
  return Number(match[0]);
}

/**
 * Waits for the native tab bar to be on screen.
 *
 * The quiz and results screens are presented as full-screen modals that cover
 * the tab bar, and their dismissal is animated — so anything that needs a tab
 * must wait for the bar itself rather than probing immediately after a tap.
 */
export async function waitForTabBar(app: App, timeout = 30_000) {
  // An open keyboard sits over the tab bar, so clear it before waiting.
  await dismissKeyboard(app);

  const bar = app.$('-ios class chain:**/XCUIElementTypeTabBar');
  try {
    await bar.waitForDisplayed({ timeout });
  } catch {
    const keyboardUp = await app.isKeyboardShown().catch(() => 'unknown');
    throw new Error(
      `Native tab bar never appeared (keyboard shown: ${keyboardUp}). ` +
        'The tab bar is hidden by the category screen and by the quiz/results modals.'
    );
  }
  return bar;
}

/** Taps a tab in the native tab bar by its visible label. */
export async function openTab(app: App, label: 'Learn' | 'Practice' | 'Scores' | 'Profile') {
  await waitForTabBar(app);
  const tab = app.$(
    `-ios class chain:**/XCUIElementTypeTabBar/XCUIElementTypeButton[\`label == "${label}"\`]`
  );
  await tab.waitForDisplayed({ timeout: DEFAULT_TIMEOUT, timeoutMsg: `Tab "${label}" not found` });
  await tab.click();
}

/**
 * Dismisses the software keyboard if it is up.
 *
 * This matters more than it looks: an open keyboard covers the bottom of the
 * screen, including the tab bar and any footer button, so taps aimed there land
 * on the keyboard instead.
 */
export async function dismissKeyboard(app: App) {
  try {
    if (await app.isKeyboardShown()) {
      await app.hideKeyboard('pressKey', 'Done');
    }
  } catch {
    // Some keyboard layouts have no Done key; fall back to a tap outside.
    try {
      await app.hideKeyboard();
    } catch {
      // Nothing more to try — callers wait on the element they need anyway.
    }
  }
}

/** Types into a text field and puts the keyboard away afterwards. */
export async function typeIntoTestId(app: App, testId: string, text: string) {
  const field = await waitForTestId(app, testId);
  await field.setValue(text);
  await dismissKeyboard(app);
}

/** Polls until one of the given testIDs is on screen, and returns which. */
async function waitForAnyTestId(app: App, testIds: string[], timeout = 30_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    for (const testId of testIds) {
      if (await isTestIdDisplayed(app, testId)) return testId;
    }
    await app.pause(400);
  }
  throw new Error(`None of [${testIds.join(', ')}] appeared within ${timeout}ms`);
}

/**
 * Returns to the Learn tab root — the learning path — from wherever the app
 * currently is.
 *
 * The screen stack is: tabs → category (pushed, covers the tab bar) → lessons,
 * quizzes and their end screens (full-screen modals). Each dismissal is
 * animated, so this waits for the destination screen's own element rather than
 * probing immediately — and it must not wait on the tab bar, which the category
 * screen legitimately hides.
 */
export async function goHome(app: App) {
  await dismissKeyboard(app);

  // Identify the current screen by an element that is reliably ON screen, not
  // by the control being tapped: end-screen actions can sit below the fold, so
  // testing their visibility gives a false negative and skips the branch.
  for (const [marker, action] of [
    ['results-score', 'results-home'],
    ['lesson-complete', 'lesson-home'],
    ['lesson-failed', 'failed-home'],
    ['practice-complete', 'practice-home'],
  ] as const) {
    if (await isTestIdDisplayed(app, marker)) {
      await tapMaybeOffscreen(app, action);
      await waitForTestId(app, 'continue-lesson', 30_000);
      return;
    }
  }

  if (await isTestIdDisplayed(app, 'quiz-question')) {
    // Closing a run pops back to whichever screen launched it.
    await tapTestId(app, 'quiz-close');
    await waitForAnyTestId(app, ['level-easy', 'start-mixed-quiz', 'continue-lesson']);
  }

  if (await isTestIdDisplayed(app, 'level-easy')) {
    await tapTestId(app, 'category-back');
    await waitForTestId(app, 'start-mixed-quiz', 30_000);
  }

  if (!(await isTestIdDisplayed(app, 'continue-lesson'))) {
    await openTab(app, 'Learn');
  }
  await waitForTestId(app, 'continue-lesson', 30_000);
}

/** Returns to the Practice tab, where the timed challenge and free play live. */
export async function goPractice(app: App) {
  await goHome(app);
  await openTab(app, 'Practice');
  await waitForTestId(app, 'start-mixed-quiz', 30_000);
}

/** Answers the on-screen question and waits for the explanation to reveal. */
export async function answerCurrentQuestion(app: App, choiceIndex = 0) {
  await waitForTestId(app, 'quiz-question');
  await tapTestId(app, `choice-${choiceIndex}`);
  await waitForTestId(app, 'quiz-explanation');
}

export async function advance(app: App) {
  await tapTestId(app, 'quiz-next');
}

/**
 * Plays the 3-question easy level of a category through to the results screen.
 * Always picks the same choice so the outcome is deterministic.
 */
export async function playEasyLevel(app: App, categoryId: string, choiceIndex = 0) {
  await goPractice(app);
  await tapTestId(app, `category-card-${categoryId}`);
  await tapTestId(app, 'level-easy');

  for (let i = 0; i < 3; i++) {
    await answerCurrentQuestion(app, choiceIndex);
    await advance(app);
  }
  await waitForTestId(app, 'results-score', 30_000);
}

/**
 * Plays the next lesson on the path to whichever end screen it reaches.
 *
 * A lesson re-asks what you miss and can stop early on hearts, so the loop runs
 * until an end screen appears rather than for a fixed number of questions.
 */
export async function playNextLesson(app: App, choiceIndex = 0) {
  await goHome(app);
  await tapTestId(app, 'continue-lesson');
  await waitForTestId(app, 'quiz-question');

  for (let guard = 0; guard < 30; guard++) {
    await answerCurrentQuestion(app, choiceIndex);
    await advance(app);

    const reached = await waitForAnyTestId(
      app,
      ['quiz-question', 'lesson-complete', 'lesson-failed'],
      30_000
    );
    if (reached === 'lesson-complete') return 'complete' as const;
    if (reached === 'lesson-failed') return 'failed' as const;
  }
  throw new Error('Lesson did not reach an end screen within 30 questions');
}
