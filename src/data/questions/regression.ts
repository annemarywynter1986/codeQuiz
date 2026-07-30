import type { Question } from '../types';

export const regressionQuestions: readonly Question[] = [
  {
    id: 'regression-e1',
    categoryId: 'regression',
    difficulty: 'easy',
    prompt:
      'After a bug fix is deployed, you verify that existing functionality was not broken. What testing type is this?',
    choices: ['Smoke testing', 'Functional testing', 'Regression testing', 'User acceptance testing'],
    answer: 2,
    explanation:
      'Regression testing looks backwards: it protects behaviour that already worked. Every change is an opportunity to break something unrelated, and regression testing is how you find out before your users do.',
  },
  {
    id: 'regression-e2',
    categoryId: 'regression',
    difficulty: 'easy',
    prompt: 'Which question does regression testing answer?',
    choices: [
      'Did this change break something that used to work?',
      'Is the build stable enough to test?',
      'Does the new feature meet its acceptance criteria?',
      'How does the system behave under load?',
    ],
    answer: 0,
    explanation:
      'That single question is the whole point. Note that it says nothing about the new feature — verifying the new work is functional testing, and the two passes serve different purposes.',
  },
  {
    id: 'regression-e3',
    categoryId: 'regression',
    difficulty: 'easy',
    prompt: 'When should regression testing be performed?',
    choices: [
      'Only once, just before the first release',
      'After code changes, before the change reaches users',
      'Only when a customer reports a problem',
      'Only after the product is retired',
    ],
    answer: 1,
    explanation:
      'Regression testing is triggered by change — a feature, a fix, a dependency upgrade, a config edit. Anything that alters the running system re-opens the question of what might have broken.',
  },
  {
    id: 'regression-m1',
    categoryId: 'regression',
    difficulty: 'medium',
    prompt:
      'A defect in the shift display has been fixed. Which areas should you regression test?',
    choices: [
      'Only the exact defect that was fixed',
      'The entire application, every screen',
      'The fixed area plus related features — shift booking, the shift list, and the admin shift view',
      'Nothing — the developer already tested it',
    ],
    answer: 2,
    explanation:
      'Scope regression by impact. Follow the shared code and shared data outward from the fix: what else reads that field, renders that component, or calls that endpoint? That is your blast radius.',
  },
  {
    id: 'regression-m2',
    categoryId: 'regression',
    difficulty: 'medium',
    prompt:
      'Your regression suite takes eight hours to run. The release is in two. What is the soundest approach?',
    choices: [
      'Run the first two hours of tests in alphabetical order',
      'Select by risk — tests around the changed area, the critical business paths, and historically fragile features',
      'Skip regression and rely on the developers’ unit tests',
      'Automatically delay the release by six hours',
    ],
    answer: 1,
    explanation:
      'When you cannot run everything, choose deliberately rather than arbitrarily. Risk-based selection concentrates a limited budget where a defect would cost the most, and you can state clearly what you did not cover.',
  },
  {
    id: 'regression-m3',
    categoryId: 'regression',
    difficulty: 'medium',
    prompt: 'What is the difference between a confirmation test (re-test) and a regression test?',
    choices: [
      'They are the same thing under different names',
      'Confirmation testing is automated; regression testing is manual',
      'A confirmation test proves the specific fix now works; a regression test proves the fix broke nothing else',
      'Confirmation testing is done by developers; regression testing by users',
    ],
    answer: 2,
    explanation:
      'Both run after a fix, and you need both. Confirming the fix without regression testing ships a repaired feature and three new defects; regression testing without confirming the fix never verifies the thing you were asked to fix.',
  },
  {
    id: 'regression-h1',
    categoryId: 'regression',
    difficulty: 'hard',
    prompt:
      'Your regression suite has grown to 4,000 cases. Around 30% have never failed and cover stable, rarely-changed code. What is the sound strategy?',
    choices: [
      'Delete the 30% immediately to speed up the run',
      'Keep running everything on every commit regardless of cost',
      'Tier the suite — a fast critical set on every build, the long tail on a schedule — and review the low-value cases for retirement',
      'Stop maintaining the suite and test manually instead',
    ],
    answer: 2,
    explanation:
      'A suite too slow to run is a suite nobody runs. Tiering keeps fast feedback where change is happening while preserving deeper coverage. "Never failed" is a signal to review a test, not automatic grounds for deletion.',
  },
  {
    id: 'regression-h2',
    categoryId: 'regression',
    difficulty: 'hard',
    prompt:
      'A regression test passes and fails intermittently with no change to the application code. What should you do first?',
    choices: [
      'Add automatic retries so the pipeline stays green',
      'Investigate the flakiness itself — timing, test data, or test ordering — and fix the test',
      'Permanently mark it as expected to fail',
      'Delete the test',
    ],
    answer: 1,
    explanation:
      'A flaky test destroys the value of the whole suite, because every red build becomes "probably just flake." Retries and skip-markers hide the symptom; sometimes the flakiness is even pointing at a genuine race condition in the product.',
  },
  {
    id: 'regression-h3',
    categoryId: 'regression',
    difficulty: 'hard',
    prompt: 'Which change carries the highest regression risk?',
    choices: [
      'New wording on a marketing page',
      'A brand new standalone report screen',
      'A refactor of the shared authentication module used by every app',
      'A colour change in the footer',
    ],
    answer: 2,
    explanation:
      'Regression risk tracks how many things depend on the code you touched. Shared infrastructure sits under everything, so a subtle change there can surface anywhere — and a refactor means lots of edits with no intended behaviour change to guide you.',
  },
];
