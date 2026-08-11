import { expect, type Page } from '@playwright/test';

/**
 * Locates a `testID` among the elements the user can actually see.
 *
 * react-native-web renders `testID` as `data-testid`. The web fallback for
 * native tabs keeps inactive tab screens mounted, so a plain `getByTestId` can
 * match a hidden copy on another tab as well as the live one. Scoping to
 * `:visible` picks the one on screen — which is what an assertion about the UI
 * means anyway.
 */
export const el = (page: Page, testId: string) =>
  page.locator(`[data-testid="${testId}"]:visible`).first();

/**
 * Waits for the app shell to be interactive. Metro's first compile can take a
 * while, so this is deliberately generous.
 *
 * The Learn tab opens on the path, whose "up next" card is present from a clean
 * install onwards — it is the app's most reliable readiness signal.
 */
export async function gotoHome(page: Page) {
  await page.goto('/');
  await expect(el(page, 'continue-lesson')).toBeVisible({ timeout: 90_000 });
}

/** Clears persisted progress so each spec starts from a known state. */
export async function resetStorage(page: Page) {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(el(page, 'continue-lesson')).toBeVisible({ timeout: 90_000 });
}

/**
 * Switches tabs. The tab label also appears as the screen heading, so this
 * targets the tab role specifically rather than matching on text.
 */
export async function openTab(page: Page, name: 'Learn' | 'Practice' | 'Scores' | 'Profile') {
  await page.getByRole('tab', { name }).click();
}

/** Opens the Practice tab, where the timed challenge and free play live. */
export async function openPractice(page: Page) {
  await openTab(page, 'Practice');
  await expect(el(page, 'start-mixed-quiz')).toBeVisible();
}

/** Reads the visible integer out of a score/points element. */
export async function readNumber(page: Page, testId: string) {
  const raw = (await el(page, testId).innerText()).replace(/[^\d]/g, '');
  return Number(raw);
}

/**
 * Answers the question on screen and waits for the reveal.
 *
 * The UI deliberately does not expose which choice is correct, so specs pick a
 * fixed index. Choice A happens to be right for some questions and wrong for
 * others, which is enough to exercise both paths; index 3 is wrong throughout
 * the easy Smoke level, which the progress specs rely on.
 */
export async function answerCurrentQuestion(page: Page, choiceIndex = 0) {
  await expect(el(page, 'quiz-question')).toBeVisible();
  await el(page, `choice-${choiceIndex}`).click();

  // The explanation appearing is the signal that the answer registered.
  await expect(el(page, 'quiz-explanation')).toBeVisible();
}

/**
 * Taps Continue and waits for the reveal to clear.
 *
 * The explanation disappearing is the signal that the advance landed — either a
 * fresh unanswered question is on screen, or the run has moved to an end
 * screen. Without this barrier a following read can still see the old question.
 */
export async function advance(page: Page) {
  await el(page, 'quiz-next').click();
  await expect(page.getByTestId('quiz-explanation')).toHaveCount(0);
}

/** What is on screen after an advance. */
type Stage = 'question' | 'lesson-complete' | 'lesson-failed' | 'results';

async function waitForStage(page: Page): Promise<Stage> {
  let stage: Stage = 'question';
  await expect
    .poll(
      async () => {
        for (const candidate of ['lesson-complete', 'lesson-failed', 'results-score'] as const) {
          if ((await el(page, candidate).count()) > 0) {
            stage = candidate === 'results-score' ? 'results' : candidate;
            return true;
          }
        }
        if ((await el(page, 'quiz-question').count()) > 0) {
          stage = 'question';
          return true;
        }
        return false;
      },
      { timeout: 20_000 }
    )
    .toBe(true);
  return stage;
}

/** Plays a whole timed quiz through to the results screen. */
export async function completeQuiz(page: Page, choiceIndex = 0) {
  for (let guard = 0; guard < 60; guard++) {
    await answerCurrentQuestion(page, choiceIndex);
    await advance(page);

    if ((await waitForStage(page)) === 'results') return;
  }
  throw new Error('Quiz did not reach the results screen within 60 questions');
}

/**
 * Plays a lesson on the path to whichever end screen it reaches.
 *
 * A lesson re-asks what you miss and can end early on hearts, so the loop runs
 * until an end screen shows rather than for a fixed number of questions.
 */
export async function completeLesson(page: Page, choiceIndex = 0) {
  for (let guard = 0; guard < 60; guard++) {
    await answerCurrentQuestion(page, choiceIndex);
    await advance(page);

    const stage = await waitForStage(page);
    if (stage === 'lesson-complete') return 'complete' as const;
    if (stage === 'lesson-failed') return 'failed' as const;
  }
  throw new Error('Lesson did not reach an end screen within 60 questions');
}

/**
 * Plays a round of the mistakes deck to its summary. Practice has no hearts, so
 * it can only end by running out of questions.
 */
export async function completePractice(page: Page, choiceIndex = 0) {
  for (let guard = 0; guard < 60; guard++) {
    await answerCurrentQuestion(page, choiceIndex);
    await advance(page);

    if ((await el(page, 'practice-complete').count()) > 0) return;
  }
  throw new Error('Practice did not reach its summary within 60 questions');
}

/** Starts the next lesson on the path from the Learn tab. */
export async function startNextLesson(page: Page) {
  await el(page, 'continue-lesson').click();
  await expect(el(page, 'quiz-question')).toBeVisible();
}

/**
 * Returns to the path from whichever end screen is showing. A completed lesson
 * and one that ran out of hearts offer different buttons.
 */
export async function leaveEndScreen(page: Page) {
  const home = (await el(page, 'lesson-home').count()) > 0 ? 'lesson-home' : 'failed-home';
  await el(page, home).click();
  await expect(el(page, 'continue-lesson')).toBeVisible();
}
