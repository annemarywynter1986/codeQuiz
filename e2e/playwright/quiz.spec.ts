import { expect, test } from '@playwright/test';

import {
  advance,
  answerCurrentQuestion,
  el,
  openPractice,
  readNumber,
  resetStorage,
} from './helpers';

const startEasySmoke = async (page: import('@playwright/test').Page) => {
  await el(page, 'category-card-smoke').click();
  await el(page, 'level-easy').click();
  await expect(el(page, 'quiz-question')).toBeVisible();
};

/**
 * These are the timed, scored runs — the challenge and free play by level. They
 * live on the Practice tab; the path's untimed lessons are covered separately.
 */
test.describe('taking a timed quiz', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
    await openPractice(page);
  });

  test('shows a question, four choices, and the run header', async ({ page }) => {
    await startEasySmoke(page);

    await expect(el(page, 'quiz-question')).not.toBeEmpty();
    for (const index of [0, 1, 2, 3]) {
      await expect(page.getByTestId(`choice-${index}`)).toBeVisible();
    }
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 3');
    await expect(el(page, 'quiz-score')).toContainText('0 pts');
  });

  test('reveals an explanation after answering', async ({ page }) => {
    await startEasySmoke(page);

    await expect(page.getByTestId('quiz-explanation')).toHaveCount(0);
    await answerCurrentQuestion(page, 0);

    await expect(el(page, 'quiz-explanation')).toBeVisible();
    await expect(el(page, 'quiz-explanation')).not.toBeEmpty();
    await expect(el(page, 'quiz-next')).toBeVisible();
  });

  test('locks the choices once an answer is in', async ({ page }) => {
    await startEasySmoke(page);
    await answerCurrentQuestion(page, 0);

    // A second click must not change the score or advance the question.
    const scoreBefore = await readNumber(page, 'quiz-score');
    await el(page, 'choice-2').click({ force: true });

    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 3');
    expect(await readNumber(page, 'quiz-score')).toBe(scoreBefore);
  });

  test('advances through the run and updates progress', async ({ page }) => {
    await startEasySmoke(page);

    await answerCurrentQuestion(page, 0);
    await advance(page);
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 2 of 3');

    await answerCurrentQuestion(page, 0);
    await advance(page);
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 3 of 3');
  });

  test('labels the final step as the results step', async ({ page }) => {
    await startEasySmoke(page);

    for (let i = 0; i < 2; i++) {
      await answerCurrentQuestion(page, 0);
      await advance(page);
    }
    await answerCurrentQuestion(page, 0);
    await expect(el(page, 'quiz-next')).toContainText('See results');
  });

  test('never awards more than the maximum for the level', async ({ page }) => {
    await startEasySmoke(page);

    for (let i = 0; i < 3; i++) {
      await answerCurrentQuestion(page, 0);
      await advance(page);
    }

    await expect(el(page, 'results-score')).toBeVisible();
    // Three easy questions at 10 points each.
    const scored = await readNumber(page, 'results-score');
    expect(scored).toBeLessThanOrEqual(30);
    expect(scored % 10).toBe(0);
  });

  test('counts down the per-question timer', async ({ page }) => {
    await startEasySmoke(page);

    const initial = await readNumber(page, 'quiz-timer');
    expect(initial).toBeLessThanOrEqual(25);

    await expect
      .poll(async () => readNumber(page, 'quiz-timer'), { timeout: 12_000 })
      .toBeLessThan(initial);
  });

  test('runs all three levels back to back for an all-levels quiz', async ({ page }) => {
    await el(page, 'category-card-regression').click();
    await el(page, 'level-all').click();

    // Nine questions: three per level.
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 9');
  });

  test('the timed challenge spans categories and shows per-question difficulty', async ({ page }) => {
    await el(page, 'start-mixed-quiz').click();

    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 12');
    // With no fixed difficulty the prompt is annotated with its level and value.
    await expect(page.getByText(/(Easy|Medium|Hard) · \d+ pts/).first()).toBeVisible();
  });

  test('can be abandoned with the close control', async ({ page }) => {
    await startEasySmoke(page);
    await el(page, 'quiz-close').click();

    // Closing pops back to the level picker it was launched from.
    await expect(el(page, 'level-easy')).toBeVisible();
    await expect(page.getByTestId('quiz-question')).toHaveCount(0);
  });
});
