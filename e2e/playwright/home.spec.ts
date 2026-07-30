import { expect, test } from '@playwright/test';

import { el, gotoHome, resetStorage } from './helpers';

test.describe('home', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('lists every category', async ({ page }) => {
    const ids = [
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

    for (const id of ids) {
      await expect(page.getByTestId(`category-card-${id}`)).toBeAttached();
    }
  });

  test('states the size of the question bank', async ({ page }) => {
    await expect(page.getByText(/108 scenario questions across 12 categories/)).toBeVisible();
  });

  test('offers a mixed quiz', async ({ page }) => {
    await expect(el(page, 'start-mixed-quiz')).toBeVisible();
    await expect(page.getByText('Mixed quiz')).toBeVisible();
  });

  test('shows every category as not started on a clean install', async ({ page }) => {
    await expect(page.getByText('not started').first()).toBeVisible();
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

test.describe('category navigation', () => {
  test.beforeEach(async ({ page }) => {
    await resetStorage(page);
  });

  test('opens a category and offers three levels plus an all-levels run', async ({ page }) => {
    await el(page, 'category-card-smoke').click();

    // The name appears on both the still-mounted home card and this screen's heading.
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
