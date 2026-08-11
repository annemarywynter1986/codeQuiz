/**
 * Appium / XCUITest specs, run against the app as a real iOS binary in the
 * simulator. These cover what the Playwright web suite cannot: the native tab
 * bar and the app actually launching and persisting on iOS.
 *
 * Prerequisites:
 *   1. A simulator build — either `npm run ios:build:sim`, or an EAS
 *      `--profile simulator` artefact pointed at via APP_PATH.
 *   2. An Appium server on port 4723 (`npm run appium`).
 * Then: npm run test:ios
 *
 * Navigation tests each reset to the learning path so a failure cannot cascade.
 * The persistence tests deliberately share one completed run — replaying the
 * quiz for each would add minutes for no extra coverage — so they run in order
 * against state established in their `beforeAll`.
 */

import { BUNDLE_ID } from './config';
import {
  advance,
  answerCurrentQuestion,
  goHome,
  goPractice,
  isTestIdDisplayed,
  launchApp,
  numberOfTestId,
  openTab,
  playEasyLevel,
  playNextLesson,
  tapMaybeOffscreen,
  tapTestId,
  textOfTestId,
  typeIntoTestId,
  waitForTestId,
  type App,
} from './driver';

jest.setTimeout(600_000);

describe('QA Testing Quiz on iOS', () => {
  let app: App;

  beforeAll(async () => {
    app = await launchApp();
    await waitForTestId(app, 'continue-lesson', 90_000);
  });

  afterAll(async () => {
    if (app) await app.deleteSession();
  });

  describe('launch and navigation', () => {
    beforeEach(async () => {
      await goHome(app);
    });

    it('launches to the learning path', async () => {
      expect(await isTestIdDisplayed(app, 'continue-lesson')).toBe(true);
      expect(await isTestIdDisplayed(app, 'chip-hearts')).toBe(true);
    });

    it('renders a unit for every category on the path', async () => {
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
        expect(await app.$(`~unit-${id}`).isExisting()).toBe(true);
      }
    });

    it('renders a card for every category on the practice tab', async () => {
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

      await goPractice(app);
      for (const id of ids) {
        expect(await app.$(`~category-card-${id}`).isExisting()).toBe(true);
      }
    });

    it('switches between the native tabs', async () => {
      await openTab(app, 'Profile');
      expect(await isTestIdDisplayed(app, 'stat-xp')).toBe(true);

      await openTab(app, 'Scores');
      expect(await isTestIdDisplayed(app, 'leaderboard-empty')).toBe(true);

      await openTab(app, 'Practice');
      expect(await isTestIdDisplayed(app, 'start-mixed-quiz')).toBe(true);

      await openTab(app, 'Learn');
      expect(await isTestIdDisplayed(app, 'continue-lesson')).toBe(true);
    });

    it('opens a category and offers three levels plus all-levels', async () => {
      await goPractice(app);
      await tapTestId(app, 'category-card-smoke');

      for (const level of ['level-easy', 'level-medium', 'level-hard', 'level-all']) {
        expect(await isTestIdDisplayed(app, level)).toBe(true);
      }
    });
  });

  describe('playing a lesson on the path', () => {
    beforeEach(async () => {
      await goHome(app);
      await tapTestId(app, 'continue-lesson');
      await waitForTestId(app, 'quiz-question');
    });

    it('runs untimed, showing hearts instead of a clock', async () => {
      expect(await isTestIdDisplayed(app, 'quiz-hearts')).toBe(true);
      expect(await isTestIdDisplayed(app, 'quiz-timer')).toBe(false);
      expect(await numberOfTestId(app, 'quiz-hearts-value')).toBe(5);
    });

    it('reveals an explanation once answered', async () => {
      await answerCurrentQuestion(app, 0);
      const explanation = await textOfTestId(app, 'quiz-explanation');
      expect(explanation.length).toBeGreaterThan(20);
    });

    it('spends a heart on a wrong answer', async () => {
      // Choice D is wrong throughout the first lesson.
      await answerCurrentQuestion(app, 3);
      expect(await numberOfTestId(app, 'quiz-hearts-value')).toBe(4);
    });
  });

  describe('finishing a lesson', () => {
    it('awards XP and a crown, and unlocks the next node', async () => {
      expect(await playNextLesson(app, 0)).toBe('complete');
      expect(await isTestIdDisplayed(app, 'lesson-complete')).toBe(true);
      expect(await numberOfTestId(app, 'lesson-xp-value')).toBeGreaterThan(0);

      await goHome(app);
      await openTab(app, 'Profile');
      await waitForTestId(app, 'stat-crowns');
      expect(await numberOfTestId(app, 'stat-crowns-value')).toBeGreaterThanOrEqual(1);
    });
  });

  describe('playing a timed quiz', () => {
    beforeEach(async () => {
      await goPractice(app);
      await tapTestId(app, 'category-card-smoke');
      await tapTestId(app, 'level-easy');
      await waitForTestId(app, 'quiz-question');
    });

    it('starts on the first of three questions with no score', async () => {
      expect(await textOfTestId(app, 'quiz-progress-text')).toContain('Question 1 of 3');
      expect(await numberOfTestId(app, 'quiz-score')).toBe(0);
    });

    it('advances to the next question', async () => {
      await answerCurrentQuestion(app, 0);
      await advance(app);
      expect(await textOfTestId(app, 'quiz-progress-text')).toContain('Question 2 of 3');
    });

    it('counts the timer down', async () => {
      const initial = await numberOfTestId(app, 'quiz-timer');
      expect(initial).toBeLessThanOrEqual(25);

      await app.pause(3000);
      expect(await numberOfTestId(app, 'quiz-timer')).toBeLessThan(initial);
    });

    it('reaches the results screen with a score within range', async () => {
      for (let i = 0; i < 3; i++) {
        await answerCurrentQuestion(app, 0);
        await advance(app);
      }

      await waitForTestId(app, 'results-score', 30_000);
      const scored = await numberOfTestId(app, 'results-score');
      expect(scored).toBeLessThanOrEqual(30);
      expect(scored % 10).toBe(0);
    });
  });

  describe('persistence', () => {
    // One completed run, shared by the tests below in order.
    beforeAll(async () => {
      await playEasyLevel(app, 'smoke', 0);

      // Dismissing the keyboard presses Done, which the name field treats as
      // submit — so the score is often already saved and the button gone.
      await typeIntoTestId(app, 'results-name-input', 'Anne');
      if (await isTestIdDisplayed(app, 'results-save')) {
        await tapTestId(app, 'results-save');
      }

      // The form is replaced by a confirmation once the score is stored.
      await app.waitUntil(async () => !(await isTestIdDisplayed(app, 'results-save')), {
        timeout: 15_000,
        timeoutMsg: 'Score was never saved — the save form is still showing',
      });

      await goHome(app);
    });

    it('puts the saved score on the leaderboard', async () => {
      await openTab(app, 'Scores');
      await waitForTestId(app, 'leaderboard-name-0');
      expect(await textOfTestId(app, 'leaderboard-name-0')).toContain('Anne');
    });

    it('records the run in progress stats', async () => {
      await openTab(app, 'Profile');
      await waitForTestId(app, 'stat-answers');

      // Several runs may have accumulated from the quiz tests above, so assert
      // the direction rather than an exact count.
      expect(await numberOfTestId(app, 'stat-answers')).toBeGreaterThanOrEqual(3);
      expect(await numberOfTestId(app, 'stat-runs')).toBeGreaterThanOrEqual(1);
    });

    it('keeps progress across an app restart', async () => {
      await openTab(app, 'Profile');
      await waitForTestId(app, 'stat-answers');
      const before = await numberOfTestId(app, 'stat-answers');

      // Give the AsyncStorage write time to flush before killing the process.
      await app.pause(1500);
      await app.execute('mobile: terminateApp', { bundleId: BUNDLE_ID });
      await app.execute('mobile: launchApp', { bundleId: BUNDLE_ID });

      await waitForTestId(app, 'continue-lesson', 90_000);
      await openTab(app, 'Profile');
      await waitForTestId(app, 'stat-answers', 60_000);

      expect(await numberOfTestId(app, 'stat-answers')).toBe(before);
    });

    it('clears everything on reset', async () => {
      await openTab(app, 'Profile');
      // Reset sits below the per-category and most-missed lists, so it is
      // mounted but off-screen until scrolled to.
      await tapMaybeOffscreen(app, 'stats-reset');
      await tapMaybeOffscreen(app, 'stats-reset-confirm');

      await waitForTestId(app, 'stats-empty', 30_000);
      expect(await isTestIdDisplayed(app, 'stats-empty')).toBe(true);
    });
  });
});
