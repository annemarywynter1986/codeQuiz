import { expect, test } from '@playwright/test';

import {
  advance,
  answerCurrentQuestion,
  completeLesson,
  completePractice,
  el,
  leaveEndScreen,
  openTab,
  readNumber,
  resetStorage,
  startNextLesson,
} from './helpers';

/**
 * Choice D is wrong for every question in the easy Smoke level, which is the
 * first lesson on the path. Answering with it drives the miss, heart, and
 * re-ask paths deterministically.
 */
const WRONG = 3;

test.describe('taking a lesson', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('runs untimed, with hearts instead of a clock', async ({ page }) => {
    await startNextLesson(page);

    await expect(el(page, 'quiz-hearts')).toBeVisible();
    await expect(page.getByTestId('quiz-timer')).toHaveCount(0);
    await expect(page.getByTestId('quiz-score')).toHaveCount(0);
  });

  test('shows the question and four choices', async ({ page }) => {
    await startNextLesson(page);

    await expect(el(page, 'quiz-question')).not.toBeEmpty();
    for (const index of [0, 1, 2, 3]) {
      await expect(page.getByTestId(`choice-${index}`)).toBeVisible();
    }
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 3');
  });

  test('reveals an explanation after answering', async ({ page }) => {
    await startNextLesson(page);

    await expect(page.getByTestId('quiz-explanation')).toHaveCount(0);
    await answerCurrentQuestion(page, 0);

    await expect(el(page, 'quiz-explanation')).not.toBeEmpty();
    await expect(el(page, 'quiz-next')).toBeVisible();
  });

  test('spends a heart on a wrong answer', async ({ page }) => {
    await startNextLesson(page);
    expect(await readNumber(page, 'quiz-hearts')).toBe(5);

    await answerCurrentQuestion(page, WRONG);
    expect(await readNumber(page, 'quiz-hearts')).toBe(4);
  });

  test('spends a heart per miss and no more', async ({ page }) => {
    await startNextLesson(page);

    await answerCurrentQuestion(page, WRONG);
    await advance(page);
    await answerCurrentQuestion(page, WRONG);
    expect(await readNumber(page, 'quiz-hearts')).toBe(3);
  });

  test('warns that a missed question is coming back, then re-asks it', async ({ page }) => {
    await startNextLesson(page);
    await answerCurrentQuestion(page, WRONG);

    await expect(page.getByText('You will see this one again before the end.')).toBeVisible();

    // Three questions, all answered wrong, so all three come back.
    for (let i = 0; i < 3; i++) {
      if (i > 0) await answerCurrentQuestion(page, WRONG);
      await advance(page);
    }

    await expect(el(page, 'quiz-question')).toBeVisible();
    await expect(page.getByText('Second look').first()).toBeVisible();
  });

  // Note: the progress bar stalling on a miss is covered by unit tests instead —
  // react-native-web does not forward `accessibilityValue` to `aria-valuenow`,
  // so the value is not readable from the DOM.

  test('can be abandoned with the close control', async ({ page }) => {
    await startNextLesson(page);
    await el(page, 'quiz-close').click();

    await expect(el(page, 'continue-lesson')).toBeVisible();
    await expect(page.getByTestId('quiz-question')).toHaveCount(0);
  });
});

test.describe('finishing a lesson', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('awards XP and a crown', async ({ page }) => {
    await startNextLesson(page);
    expect(await completeLesson(page, 0)).toBe('complete');

    await expect(el(page, 'lesson-xp-value')).toContainText('+');
    await expect(page.getByText('Crown earned')).toBeVisible();
    await expect(page.getByText('Crown 1 of 3')).toBeVisible();
  });

  test('reports first-try accuracy', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, 0);

    await expect(el(page, 'lesson-accuracy')).toContainText('%');
    await expect(el(page, 'lesson-accuracy')).toContainText('of 3');
  });

  test('unlocks the next node and moves the up-next card on', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, 0);
    await leaveEndScreen(page);

    await expect(el(page, 'lesson-node-smoke-l2')).not.toHaveAttribute('aria-label', /locked/);
    await expect(el(page, 'continue-lesson')).toContainText('Practice');
  });

  test('offers to continue straight into the next lesson', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, 0);

    await expect(el(page, 'lesson-continue')).toBeVisible();
    await el(page, 'lesson-continue').click();
    await expect(el(page, 'quiz-progress-text')).toContainText('Question 1 of 3');
  });

  test('records XP and a crown on the profile', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, 0);
    await leaveEndScreen(page);
    await openTab(page, 'Profile');

    expect(await readNumber(page, 'stat-xp-value')).toBeGreaterThan(0);
    await expect(el(page, 'stat-crowns-value')).toContainText('1');
    await expect(el(page, 'stat-lessons-value')).toContainText('1');
  });

  test('progress survives a reload', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, 0);
    await leaveEndScreen(page);

    await page.reload();
    await expect(el(page, 'continue-lesson')).toBeVisible({ timeout: 90_000 });
    expect(await readNumber(page, 'chip-xp-value')).toBeGreaterThan(0);
  });
});

test.describe('running out of hearts', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('ends the lesson once every heart is gone', async ({ page }) => {
    await startNextLesson(page);
    // Three questions answered wrong, then the three re-asks: five misses in,
    // the hearts are gone and the run stops.
    expect(await completeLesson(page, WRONG)).toBe('failed');

    await expect(el(page, 'lesson-failed')).toBeVisible();
    await expect(page.getByText(/comes back in about \d+ min/)).toBeVisible();
  });

  test('withholds the crown and leaves the next node locked', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, WRONG);
    await leaveEndScreen(page);

    await expect(el(page, 'lesson-node-smoke-l2')).toHaveAttribute('aria-label', /locked/);
    await expect(el(page, 'continue-lesson')).toContainText('Basics');
  });

  test('still files the misses into the practice deck', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, WRONG);

    await expect(page.getByText(/added to your practice deck/)).toBeVisible();
    await expect(el(page, 'failed-practice')).toBeVisible();

    await leaveEndScreen(page);
    await openTab(page, 'Practice');
    await expect(el(page, 'practice-deck-size')).toContainText('in your deck');
  });

  test('spends the hearts on the path header too', async ({ page }) => {
    await startNextLesson(page);
    await completeLesson(page, WRONG);
    await leaveEndScreen(page);

    await expect(el(page, 'chip-hearts-value')).toContainText('0');
  });
});

test.describe('practising mistakes', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
    // Bank some misses first, so the deck has something in it.
    await startNextLesson(page);
    await completeLesson(page, WRONG);
    await leaveEndScreen(page);
  });

  test('drills the deck without spending hearts', async ({ page }) => {
    await openTab(page, 'Practice');
    await el(page, 'start-practice').click();

    await expect(el(page, 'quiz-question')).toBeVisible();
    await expect(page.getByTestId('quiz-hearts')).toHaveCount(0);
    await expect(page.getByTestId('quiz-timer')).toHaveCount(0);
  });

  test('reports what left the deck and awards XP', async ({ page }) => {
    await openTab(page, 'Practice');
    await el(page, 'start-practice').click();
    await completePractice(page, 0);

    await expect(el(page, 'practice-complete')).toBeVisible();
    await expect(el(page, 'practice-xp-value')).toContainText('+');
    await expect(el(page, 'practice-correct')).toBeVisible();
  });
});
