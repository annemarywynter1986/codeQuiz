import { expect, test } from '@playwright/test';

import { el, gotoHome, openPractice, openTab, resetStorage } from './helpers';

const CATEGORY_IDS = [
  'smoke',
  'functional',
  'regression',
  'integration',
  'e2e',
  'api',
  'exploratory',
  'uat',
  'performance',
  'accessibility',
  'security',
  'triage',
];

test.describe('the learning path', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('lays out a unit for every category', async ({ page }) => {
    for (const id of CATEGORY_IDS) {
      await expect(page.getByTestId(`unit-${id}`)).toBeAttached();
    }
  });

  test('groups the units into four sections', async ({ page }) => {
    for (const title of ['Core checks', 'Under the hood', 'Real users', 'The hard parts']) {
      await expect(page.getByText(title).first()).toBeAttached();
    }
  });

  test('opens on the first lesson of the first unit', async ({ page }) => {
    await expect(el(page, 'continue-lesson')).toBeVisible();
    await expect(el(page, 'continue-lesson')).toContainText('Up next');
    await expect(el(page, 'continue-lesson')).toContainText('Basics');
  });

  test('shows a full row of hearts, no streak, and no XP on a clean install', async ({ page }) => {
    await expect(el(page, 'chip-hearts-value')).toContainText('5');
    await expect(el(page, 'chip-streak-value')).toContainText('0');
    await expect(el(page, 'chip-xp-value')).toContainText('0');
  });

  test('starts the daily goal empty', async ({ page }) => {
    await expect(el(page, 'daily-goal')).toContainText('0 / 30 XP');
  });

  test('leaves later lessons locked', async ({ page }) => {
    // The very first node is open; the one after it is not.
    await expect(el(page, 'lesson-node-smoke-l1')).toHaveAttribute(
      'aria-label',
      /0 of 3 crowns/
    );
    await expect(el(page, 'lesson-node-smoke-l2')).toHaveAttribute('aria-label', /locked/);
  });

  test('explains why a locked node will not open', async ({ page }) => {
    await el(page, 'lesson-node-smoke-l2').click();

    await expect(page.getByText(/Finish the lesson before this one/)).toBeVisible();
    // It must not have started a run.
    await expect(page.getByTestId('quiz-question')).toHaveCount(0);
  });

  test('reports no logged console errors while rendering', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await gotoHome(page);
    expect(errors).toEqual([]);
  });
});

test.describe('the practice tab', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
    await openPractice(page);
  });

  test('lists every category for free play', async ({ page }) => {
    for (const id of CATEGORY_IDS) {
      await expect(page.getByTestId(`category-card-${id}`)).toBeAttached();
    }
  });

  test('offers the timed challenge', async ({ page }) => {
    await expect(el(page, 'start-mixed-quiz')).toBeVisible();
    await expect(page.getByText('Timed challenge').first()).toBeVisible();
  });

  test('has an empty mistakes deck to begin with', async ({ page }) => {
    await expect(el(page, 'practice-deck-size')).toContainText('Nothing outstanding');
    await expect(el(page, 'start-practice')).toHaveAttribute('aria-disabled', 'true');
  });

  test('shows every category as not started on a clean install', async ({ page }) => {
    await expect(page.getByText('not started').first()).toBeVisible();
  });
});

test.describe('category navigation', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
    await openPractice(page);
  });

  test('opens a category and offers three levels plus an all-levels run', async ({ page }) => {
    await el(page, 'category-card-smoke').click();

    // The name appears on both the still-mounted practice card and this heading.
    await expect(page.getByText('Smoke & Sanity').first()).toBeAttached();
    await expect(el(page, 'level-easy')).toBeVisible();
    await expect(el(page, 'level-medium')).toBeVisible();
    await expect(el(page, 'level-hard')).toBeVisible();
    await expect(el(page, 'level-all')).toBeVisible();
  });

  test('states question count, time, and points per level', async ({ page }) => {
    await el(page, 'category-card-api').click();

    // Easy: 25s and 10 points; hard: 45s and 30 points.
    await expect(el(page, 'level-easy')).toContainText('25s');
    await expect(el(page, 'level-easy')).toContainText('10 pts');
    await expect(el(page, 'level-hard')).toContainText('45s');
    await expect(el(page, 'level-hard')).toContainText('30 pts');
  });

  test('goes back to the category list', async ({ page }) => {
    await el(page, 'category-card-security').click();
    await expect(el(page, 'level-easy')).toBeVisible();

    await el(page, 'category-back').click();
    await expect(el(page, 'start-mixed-quiz')).toBeVisible();
  });
});

test.describe('the profile tab', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
    await openTab(page, 'Profile');
  });

  test('shows the gamification counters from the start', async ({ page }) => {
    await expect(el(page, 'stat-xp-value')).toContainText('0');
    await expect(el(page, 'stat-crowns-value')).toContainText('0');
    await expect(el(page, 'stat-lessons-value')).toContainText('0');
    await expect(el(page, 'stat-hearts-value')).toContainText('5');
  });

  test('lets the daily goal be changed', async ({ page }) => {
    await el(page, 'goal-10').click();
    await expect(page.getByText('0 of 10 XP today')).toBeVisible();

    await openTab(page, 'Learn');
    await expect(el(page, 'daily-goal')).toContainText('0 / 10 XP');
  });
});
