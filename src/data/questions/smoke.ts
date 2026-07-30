import type { Question } from '../types';

export const smokeQuestions: readonly Question[] = [
  {
    id: 'smoke-e1',
    categoryId: 'smoke',
    difficulty: 'easy',
    prompt:
      'A new build lands on staging. You open every app and check that each one loads and its core screens work, before doing any detailed testing. What testing type is this?',
    choices: ['Regression testing', 'Smoke testing', 'Functional testing', 'User acceptance testing'],
    answer: 1,
    explanation:
      'Smoke testing is a wide, shallow pass whose only job is to answer one question: is this build stable enough to be worth testing properly? The name comes from hardware — power it on and see whether smoke comes out.',
  },
  {
    id: 'smoke-e2',
    categoryId: 'smoke',
    difficulty: 'easy',
    prompt: 'What is the main purpose of a smoke test?',
    choices: [
      'Prove that every requirement in the specification is met',
      'Measure response times under peak load',
      'Decide whether the build is stable enough for further testing',
      'Get formal sign-off from the product owner',
    ],
    answer: 2,
    explanation:
      'A smoke test is a gate, not a verdict on quality. It protects your time: if the build cannot even start, there is no point spending a day on detailed test execution.',
  },
  {
    id: 'smoke-e3',
    categoryId: 'smoke',
    difficulty: 'easy',
    prompt: 'How deep should a smoke suite go?',
    choices: [
      'Wide and shallow — a handful of critical paths, no edge cases',
      'Narrow and deep — one feature tested exhaustively',
      'Every field validation on every form',
      'Only the lines of code changed in this build',
    ],
    answer: 0,
    explanation:
      'Breadth beats depth here. You want one quick touch on each critical area so that a broken build is caught immediately. Edge cases belong in the functional and regression passes that follow.',
  },
  {
    id: 'smoke-m1',
    categoryId: 'smoke',
    difficulty: 'medium',
    prompt: 'You have just deployed a hotfix to production. What do you run first?',
    choices: [
      'The full regression suite',
      'A smoke test across all apps',
      'An end-to-end test of the affected workflow',
      'UAT with the product owner',
    ],
    answer: 1,
    explanation:
      'First confirm you have not taken production down — that is a smoke test, and it takes minutes. Verifying the fix itself and regression testing around it come next, once you know the system is up.',
  },
  {
    id: 'smoke-m2',
    categoryId: 'smoke',
    difficulty: 'medium',
    prompt: 'What is the difference between a smoke test and a sanity test?',
    choices: [
      'They are two names for exactly the same activity',
      'Smoke tests are automated; sanity tests are always manual',
      'Smoke is a broad check that the build is stable; sanity is a narrow check that one specific fix or area now works',
      'Smoke runs before a release; sanity runs only after a release',
    ],
    answer: 2,
    explanation:
      'Smoke goes wide across the whole build. Sanity goes narrow after a targeted change — "the rounding bug is fixed and the invoice screen still adds up." Neither is defined by tooling or timing.',
  },
  {
    id: 'smoke-m3',
    categoryId: 'smoke',
    difficulty: 'medium',
    prompt:
      'Your smoke test fails at the login screen for one of five apps. What is the right call?',
    choices: [
      'Log a low-priority bug and start the full regression pass anyway',
      'Retest three more times before telling anyone',
      'Report the build as blocked for that app and hold detailed testing on it',
      'Deep-link past login and test the rest of the app',
    ],
    answer: 2,
    explanation:
      'A failed smoke test is a stop signal. Detailed testing behind a broken front door produces results nobody can trust, and every later failure becomes ambiguous. Report it fast so the fix starts immediately.',
  },
  {
    id: 'smoke-h1',
    categoryId: 'smoke',
    difficulty: 'hard',
    prompt:
      'Your smoke suite was green all week, yet a critical checkout defect reached production. What does that most likely tell you?',
    choices: [
      'The suite has a coverage gap — the broken path was never in it',
      'The smoke tests are flaky and should be rewritten',
      'Smoke testing is the wrong technique and unit tests should replace it',
      'The suite finished too quickly to be meaningful',
    ],
    answer: 0,
    explanation:
      'A green suite only ever means "the things I check still work." An escape on a critical path is a coverage question, not a reliability one. The fix is to add that path to the suite and ask what else is missing.',
  },
  {
    id: 'smoke-h2',
    categoryId: 'smoke',
    difficulty: 'hard',
    prompt:
      'You are building an automated smoke suite that must finish in under five minutes. What belongs in it?',
    choices: [
      'Every field validation on the registration form',
      'A 200-step end-to-end workflow covering the full order lifecycle',
      'Log in, load the main dashboard, and create the single most important record',
      'All API endpoints exercised with boundary values',
    ],
    answer: 2,
    explanation:
      'With a five-minute budget you buy breadth, not detail. Authentication, the primary screen, and one write operation prove the app, its database, and its main dependencies are all alive.',
  },
  {
    id: 'smoke-h3',
    categoryId: 'smoke',
    difficulty: 'hard',
    prompt:
      'Your CI pipeline runs smoke tests as a build verification stage. What should happen when that stage fails?',
    choices: [
      'The pipeline continues and the failure is recorded as a warning',
      'The stage retries until it passes, then the build is promoted',
      'The build is promoted but flagged for manual review',
      'The pipeline stops and the build is not promoted — nothing downstream runs',
    ],
    answer: 3,
    explanation:
      'A gate that does not block is not a gate. Retrying until green is worse than useless: it trains everyone to ignore the signal and lets genuinely broken builds through.',
  },
];
