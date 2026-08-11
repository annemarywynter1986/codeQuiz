import { expect, test, type Page } from '@playwright/test';

import {
  advance,
  answerCurrentQuestion,
  el,
  openPractice,
  openTab,
  readNumber,
  resetStorage,
} from './helpers';

/** Plays the 3-question easy Smoke level, from the Practice tab, to completion. */
async function playEasySmoke(page: Page, choiceIndex = 0) {
  await openPractice(page);
  await el(page, 'category-card-smoke').click();
  await el(page, 'level-easy').click();
  await expect(el(page, 'quiz-question')).toBeVisible();

  for (let i = 0; i < 3; i++) {
    await answerCurrentQuestion(page, choiceIndex);
    await advance(page);
  }
  await expect(el(page, 'results-score')).toBeVisible();
}

test.describe('results', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('reports score and accuracy', async ({ page }) => {
    await playEasySmoke(page);

    await expect(el(page, 'results-score')).toBeVisible();
    await expect(el(page, 'results-accuracy')).toContainText(/\d of 3 correct · \d+%/);
  });

  test('shows an explanation for each missed question', async ({ page }) => {
    // Choice D is wrong for every easy Smoke question, so all three appear here.
    await playEasySmoke(page, 3);

    await expect(page.getByText('Review your misses')).toBeVisible();
    await expect(page.getByText(/\d+ to revisit/)).toBeVisible();
  });

  test('offers retry and home actions', async ({ page }) => {
    await playEasySmoke(page);

    await expect(el(page, 'results-retry')).toBeVisible();
    await expect(el(page, 'results-home')).toBeVisible();
  });

  test('retry starts a fresh run of the same level', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-retry').click();

    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 3');
    await expect(el(page, 'quiz-score')).toContainText('0 pts');
  });

  test('home returns to the learning path', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();
    await expect(el(page, 'continue-lesson')).toBeVisible();
  });
});

test.describe('saving a score', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('keeps save disabled until a name is entered', async ({ page }) => {
    await playEasySmoke(page);
    await expect(el(page, 'results-save')).toHaveAttribute('aria-disabled', 'true');
  });

  test('saves the score and confirms', async ({ page }) => {
    await playEasySmoke(page);

    await el(page, 'results-name-input').fill('Anne');
    await el(page, 'results-save').click();

    await expect(page.getByText('Score saved')).toBeVisible();
  });

  test('a saved score appears on the leaderboard', async ({ page }) => {
    await playEasySmoke(page);
    const scored = await readNumber(page, 'results-score');

    await el(page, 'results-name-input').fill('Anne');
    await el(page, 'results-save').click();
    await expect(page.getByText('Score saved')).toBeVisible();

    await el(page, 'results-home').click();
    await openTab(page, 'Scores');

    await expect(el(page, 'leaderboard-list')).toBeVisible();
    await expect(el(page, 'leaderboard-row-0')).toContainText('Anne');
    await expect(el(page, 'leaderboard-row-0')).toContainText(String(scored));
  });

  test('shows an empty leaderboard before anything is saved', async ({ page }) => {
    await openTab(page, 'Scores');
    await expect(el(page, 'leaderboard-empty')).toBeVisible();
    await expect(page.getByText('No scores yet')).toBeVisible();
  });
});

test.describe('progress tracking', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('starts empty', async ({ page }) => {
    await openTab(page, 'Profile');
    await expect(el(page, 'stats-empty')).toBeVisible();
    await expect(page.getByText('Nothing tracked yet')).toBeVisible();
  });

  test('records a completed run', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await expect(el(page, 'stat-answers')).toContainText('3');
    await expect(el(page, 'stat-runs')).toContainText('1');
    // The streak tracks the daily XP goal, and 3 easy questions do not reach it.
    await expect(el(page, 'stat-streak-value')).toContainText('0');
  });

  test('accuracy is 0% when every answer is wrong', async ({ page }) => {
    await playEasySmoke(page, 3);
    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await expect(el(page, 'stat-accuracy')).toContainText('0%');
  });

  test('surfaces most-missed questions after wrong answers', async ({ page }) => {
    await playEasySmoke(page, 3);
    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await expect(el(page, 'stats-most-missed')).toBeVisible();
    await expect(el(page, 'stats-most-missed')).toContainText(/Missed \d+ of \d+/);
  });

  test('accumulates across runs', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-retry').click();
    for (let i = 0; i < 3; i++) {
      await answerCurrentQuestion(page, 0);
      await advance(page);
    }
    await expect(el(page, 'results-score')).toBeVisible();

    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await expect(el(page, 'stat-answers')).toContainText('6');
    await expect(el(page, 'stat-runs')).toContainText('2');
  });

  test('the practice tab reflects category accuracy after a run', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();
    await openPractice(page);

    await expect(el(page, 'category-card-smoke')).toContainText(/% correct · 3 answered/);
  });

  test('progress survives a reload', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();

    await page.reload();
    await expect(el(page, 'continue-lesson')).toBeVisible({ timeout: 90_000 });
    await openTab(page, 'Profile');

    await expect(el(page, 'stat-answers')).toContainText('3');
  });

  test('reset clears everything after confirmation', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await el(page, 'stats-reset').click();
    await expect(page.getByText('Reset all progress?')).toBeVisible();
    await el(page, 'stats-reset-confirm').click();

    await expect(el(page, 'stats-empty')).toBeVisible();
  });

  test('reset can be cancelled', async ({ page }) => {
    await playEasySmoke(page);
    await el(page, 'results-home').click();
    await openTab(page, 'Profile');

    await el(page, 'stats-reset').click();
    await el(page, 'stats-reset-cancel').click();

    await expect(el(page, 'stat-answers')).toContainText('3');
  });
});
