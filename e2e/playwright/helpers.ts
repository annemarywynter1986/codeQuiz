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
 */
export async function gotoHome(page: Page) {
  await page.goto('/');
  await expect(el(page, 'start-mixed-quiz')).toBeVisible({ timeout: 90_000 });
}

/** Clears persisted progress so each spec starts from a known state. */
export async function resetStorage(page: Page) {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(el(page, 'start-mixed-quiz')).toBeVisible({ timeout: 90_000 });
}

/**
 * Switches tabs. The tab label also appears as the screen heading, so this
 * targets the tab role specifically rather than matching on text.
 */
export async function openTab(page: Page, name: 'Practice' | 'Progress' | 'Scores') {
  await page.getByRole('tab', { name }).click();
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

export async function advance(page: Page) {
  await el(page, 'quiz-next').click();
}

/** Plays a whole quiz through to the results screen, always picking the same choice. */
export async function completeQuiz(page: Page, choiceIndex = 0) {
  for (let guard = 0; guard < 60; guard++) {
    await answerCurrentQuestion(page, choiceIndex);
    await advance(page);

    if (await el(page, 'results-score').isVisible().catch(() => false)) return;
  }
  throw new Error('Quiz did not reach the results screen within 60 questions');
}
