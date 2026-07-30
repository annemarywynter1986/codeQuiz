import type { Question } from '../types';

export const e2eQuestions: readonly Question[] = [
  {
    id: 'e2e-e1',
    categoryId: 'e2e',
    difficulty: 'easy',
    prompt:
      'You test this chain: an admin creates an assignment, a staff member sees it and submits interest, a manager books them, and the shift appears on the schedule. What testing type is this?',
    choices: [
      'Functional testing',
      'Integration testing',
      'End-to-end testing',
      'Smoke testing',
    ],
    answer: 2,
    explanation:
      'End-to-end testing follows a complete business journey across every role and system involved. Each step might pass in isolation and the journey still fail — which is exactly what this catches.',
  },
  {
    id: 'e2e-e2',
    categoryId: 'e2e',
    difficulty: 'easy',
    prompt: 'What perspective does an end-to-end test take?',
    choices: [
      'The real user’s, working through a complete task from start to finish',
      'The developer’s, inspecting internal function calls',
      'The database administrator’s, checking table indexes',
      'The security auditor’s, probing for vulnerabilities',
    ],
    answer: 0,
    explanation:
      'E2E tests are written in the language of user goals — "book a shift and get paid for it" — not implementation steps. That is what makes them slow to run and valuable when they fail.',
  },
  {
    id: 'e2e-e3',
    categoryId: 'e2e',
    difficulty: 'easy',
    prompt: 'Compared with unit tests, end-to-end tests are generally:',
    choices: [
      'Faster to run and cheaper to maintain',
      'Slower and more brittle, but closer to real user experience',
      'Identical in cost and speed',
      'Only useful for testing visual styling',
    ],
    answer: 1,
    explanation:
      'This trade-off drives the test pyramid: many cheap unit tests at the base, few expensive E2E tests at the top. You want just enough E2E coverage to prove the critical journeys hold together.',
  },
  {
    id: 'e2e-m1',
    categoryId: 'e2e',
    difficulty: 'medium',
    prompt: 'An end-to-end test fails at step 14 of 20. What is the first thing you should be able to do?',
    choices: [
      'Immediately identify the responsible line of code from the failure message',
      'Determine which step failed and gather evidence — screenshot, logs, and the state at that point',
      'Rerun the test until it passes',
      'Close the test as flaky by default',
    ],
    answer: 1,
    explanation:
      'E2E failures point at a symptom, not a cause. Good tests capture artefacts at the moment of failure so you can localise the problem without re-running a twenty-minute journey to reproduce it.',
  },
  {
    id: 'e2e-m2',
    categoryId: 'e2e',
    difficulty: 'medium',
    prompt: 'Which is the strongest reason to keep the number of end-to-end tests small?',
    choices: [
      'They cannot find real defects',
      'They are difficult to write',
      'Their cost and flakiness scale badly, and cheaper tests can cover the same logic',
      'Stakeholders find them hard to understand',
    ],
    answer: 2,
    explanation:
      'E2E tests are the most expensive way to learn most things. Reserve them for journeys whose value is precisely that they cross every boundary, and push detailed rule-checking down to faster layers.',
  },
  {
    id: 'e2e-m3',
    categoryId: 'e2e',
    difficulty: 'medium',
    prompt:
      'Your E2E suite depends on a specific record existing in the test database, which someone occasionally deletes. What is the right fix?',
    choices: [
      'Ask the team not to touch that record',
      'Have each test create the data it needs and clean up afterwards',
      'Restore the database from backup before every run',
      'Skip the affected tests when the record is missing',
    ],
    answer: 1,
    explanation:
      'A test that depends on data it does not control is not a test, it is a coin flip. Owning your own setup and teardown makes the test independent, repeatable, and safe to run in parallel.',
  },
  {
    id: 'e2e-h1',
    categoryId: 'e2e',
    difficulty: 'hard',
    prompt:
      'An E2E journey passes when run alone but fails when the suite runs in parallel. What is the most likely cause?',
    choices: [
      'Shared state — tests competing for the same user account, record, or resource',
      'The application is too slow under load',
      'The assertions are written incorrectly',
      'The test framework does not support parallel execution',
    ],
    answer: 0,
    explanation:
      'Passing alone and failing together is the signature of a collision. Two tests logging in as the same user, or editing the same record, interfere with each other. Give each run its own isolated data.',
  },
  {
    id: 'e2e-h2',
    categoryId: 'e2e',
    difficulty: 'hard',
    prompt:
      'Which locator strategy makes an E2E test most resilient to UI refactoring?',
    choices: [
      'A deep CSS path such as div > div:nth-child(3) > span',
      'The visible text of the element, matched exactly',
      'A dedicated test id or an accessible role and name',
      'The element’s absolute screen coordinates',
    ],
    answer: 2,
    explanation:
      'Test ids and accessible roles survive layout changes and restyling, because they describe purpose rather than position. Coordinates and deep CSS paths break the moment anyone nests a wrapper div.',
  },
  {
    id: 'e2e-h3',
    categoryId: 'e2e',
    difficulty: 'hard',
    prompt:
      'You have a fifteen-minute window before a release. Which single E2E test gives you the most information?',
    choices: [
      'The complete happy path of the highest-value business workflow',
      'A test that exercises every optional field on every form',
      'The workflow with the most historically reported cosmetic issues',
      'A test of the administrative settings page',
    ],
    answer: 0,
    explanation:
      'With one shot, cover the journey whose failure would hurt most. The core revenue or operational path exercises the widest set of shared systems, so it doubles as a broad health check.',
  },
];
