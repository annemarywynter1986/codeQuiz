import type { Question } from '../types';

export const integrationQuestions: readonly Question[] = [
  {
    id: 'integration-e1',
    categoryId: 'integration',
    difficulty: 'easy',
    prompt:
      'The Clients tab and the Orders tab display different credential data for the same person. What kind of defect is this?',
    choices: ['A functional defect', 'An integration defect', 'A performance defect', 'A cosmetic UI defect'],
    answer: 1,
    explanation:
      'Each screen works on its own, but together they disagree. Two views of one truth diverging points at the seam between them — a shared source, a stale cache, or two services with different ideas of the same record.',
  },
  {
    id: 'integration-e2',
    categoryId: 'integration',
    difficulty: 'easy',
    prompt: 'Integration testing focuses on:',
    choices: [
      'The interfaces and data flow between components or systems',
      'A single function in isolation',
      'The visual layout of each screen',
      'How the system behaves at maximum load',
    ],
    answer: 0,
    explanation:
      'Unit tests prove each part works alone; integration tests prove the parts agree when they talk. The interesting failures are in the handover — formats, nulls, ordering, and timing.',
  },
  {
    id: 'integration-e3',
    categoryId: 'integration',
    difficulty: 'easy',
    prompt: 'Which of these is an integration test?',
    choices: [
      'Checking that a date-formatting function returns the right string',
      'Measuring how long the dashboard takes to paint',
      'Verifying that the booking service correctly writes a shift to the scheduling service',
      'Confirming the submit button is the right shade of blue',
    ],
    answer: 2,
    explanation:
      'Two components, one handover, real data crossing the boundary. The first option is a unit test, and the other two are performance and UI checks.',
  },
  {
    id: 'integration-m1',
    categoryId: 'integration',
    difficulty: 'medium',
    prompt: 'In integration testing, what is a stub used for?',
    choices: [
      'To generate large volumes of load',
      'To stand in for a component that is not ready yet, so the layer above it can be tested',
      'To record how long each call takes',
      'To scan the code for security flaws',
    ],
    answer: 1,
    explanation:
      'A stub returns canned responses so testing does not have to wait for the real component. It also lets you force awkward cases — a timeout, an empty list, a malformed payload — that the real dependency rarely produces on demand.',
  },
  {
    id: 'integration-m2',
    categoryId: 'integration',
    difficulty: 'medium',
    prompt:
      'Service A sends dates as MM/DD/YYYY. Service B parses them as DD/MM/YYYY. The value 03/04/2026 passes through with no error at all. Why is this especially dangerous?',
    choices: [
      'It will crash the system on the next deployment',
      'It only affects dates in leap years',
      'Nothing fails loudly — the data is silently wrong, and only surfaces later as incorrect results',
      'It doubles the response time of every request',
    ],
    answer: 2,
    explanation:
      'March 4th quietly becomes April 3rd. Any date where both parts are 12 or under parses "successfully", so there is no exception and no alert — just wrong answers downstream, often discovered weeks later in a report.',
  },
  {
    id: 'integration-m3',
    categoryId: 'integration',
    difficulty: 'medium',
    prompt: 'In a system built from many services, where do defects tend to concentrate?',
    choices: [
      'At the boundaries between services, where assumptions differ',
      'Evenly distributed across all code',
      'In the user interface layer only',
      'In the database schema only',
    ],
    answer: 0,
    explanation:
      'Inside a service, one team holds a consistent mental model. At the boundary, two models meet — about nulls, units, time zones, retries, and who owns validation. That mismatch is where the bugs live.',
  },
  {
    id: 'integration-h1',
    categoryId: 'integration',
    difficulty: 'hard',
    prompt: 'What does consumer-driven contract testing primarily prevent?',
    choices: [
      'Slow response times under load',
      'A provider shipping a change that breaks a consumer, caught without running a full end-to-end suite',
      'SQL injection in the provider’s database layer',
      'Inaccessible colour contrast in the consumer’s UI',
    ],
    answer: 1,
    explanation:
      'Each consumer publishes what it actually relies on, and the provider verifies those expectations in its own pipeline. You get integration confidence at unit-test speed, without standing up every service at once.',
  },
  {
    id: 'integration-h2',
    categoryId: 'integration',
    difficulty: 'hard',
    prompt:
      'A third-party payment provider offers no sandbox and rate-limits your requests. What is the best integration testing approach?',
    choices: [
      'Skip integration testing for payments entirely',
      'Point your automated tests at the production payment endpoint',
      'Test against a mock that encodes the documented contract, plus a small set of real calls in a controlled environment',
      'Test only the checkout UI and assume the provider works',
    ],
    answer: 2,
    explanation:
      'Mocks give you fast, repeatable coverage of the contract including its error paths. A handful of real calls then guards against the mock drifting from reality — the failure mode mocks alone cannot catch.',
  },
  {
    id: 'integration-h3',
    categoryId: 'integration',
    difficulty: 'hard',
    prompt:
      'Your nightly integration run fails about 40% of the time, each night at a different service. What is the most likely root cause to check first?',
    choices: [
      'Shared mutable test data and leftover environment state between runs',
      'A defect in the application’s business logic',
      'Insufficient CPU on the build agents',
      'An out-of-date version of the test framework',
    ],
    answer: 0,
    explanation:
      'Failures that move around are usually environmental, not logical. Tests that share a database and depend on each other’s leftovers fail wherever the ordering happens to bite that night. Fix isolation before hunting product bugs.',
  },
];
