import type { Question } from '../types';

export const performanceQuestions: readonly Question[] = [
  {
    id: 'performance-e1',
    categoryId: 'performance',
    difficulty: 'easy',
    prompt:
      'You notice the staff list takes 15 seconds to load 1,500 records. What is the most professional response?',
    choices: [
      'Ignore it — performance is not mentioned in the ticket',
      'Raise it immediately as a critical severity defect',
      'Note the observation, check the response time in the network tab, and raise a defect with the evidence',
      'Mention it to a developer in chat and move on',
    ],
    answer: 2,
    explanation:
      'Gather evidence before you file, and file rather than gossip. Knowing whether the 15 seconds is spent in the request or in rendering points the developer straight at the layer that is slow.',
  },
  {
    id: 'performance-e2',
    categoryId: 'performance',
    difficulty: 'easy',
    prompt: 'Performance testing is classified as which kind of testing?',
    choices: ['Non-functional', 'Functional', 'Structural', 'Static'],
    answer: 0,
    explanation:
      'Non-functional testing asks how well the system does its job rather than what it does. Performance, security, accessibility, reliability, and usability all sit in this family.',
  },
  {
    id: 'performance-e3',
    categoryId: 'performance',
    difficulty: 'easy',
    prompt: 'What does load testing measure?',
    choices: [
      'Whether each feature meets its acceptance criteria',
      'How the system behaves under an expected level of concurrent use',
      'Whether the interface is usable with a screen reader',
      'Whether the code contains security vulnerabilities',
    ],
    answer: 1,
    explanation:
      'Load testing targets realistic demand — the Monday morning peak. Pushing deliberately beyond that point to find where it breaks is stress testing, which answers a different question.',
  },
  {
    id: 'performance-m1',
    categoryId: 'performance',
    difficulty: 'medium',
    prompt: 'What is the difference between load testing and stress testing?',
    choices: [
      'Load testing is automated; stress testing is manual',
      'Load testing measures behaviour at expected demand; stress testing pushes past the limit to find the breaking point and how it fails',
      'They are two names for the same activity',
      'Load testing runs in production; stress testing in staging',
    ],
    answer: 1,
    explanation:
      'Load asks "can we cope with Monday?" Stress asks "what happens when we cannot?" The second matters because graceful degradation and honest error messages are very different from silent data loss.',
  },
  {
    id: 'performance-m2',
    categoryId: 'performance',
    difficulty: 'medium',
    prompt:
      'A page is fast with 10 records and unusable with 5,000. Which technique is designed to catch this before release?',
    choices: [
      'Volume testing, using realistic and worst-case data quantities',
      'Smoke testing on a fresh database',
      'Unit testing the rendering function',
      'Accessibility testing',
    ],
    answer: 0,
    explanation:
      'This is the most common performance escape there is, because test environments are almost always small and tidy. Sizing your test data to match real accounts is often all it takes to find it early.',
  },
  {
    id: 'performance-m3',
    categoryId: 'performance',
    difficulty: 'medium',
    prompt:
      'A report gets steadily slower over eight hours of continuous use and recovers after a restart. What is this a symptom of, and which test would find it?',
    choices: [
      'A resource leak, found by soak or endurance testing',
      'A network problem, found by load testing',
      'A logic defect, found by unit testing',
      'A security flaw, found by penetration testing',
    ],
    answer: 0,
    explanation:
      'Gradual degradation that a restart clears is the classic leak signature — memory or connections accumulating. Only a long-running soak test reveals it; a ten-minute load test finishes long before the problem appears.',
  },
  {
    id: 'performance-h1',
    categoryId: 'performance',
    difficulty: 'hard',
    prompt:
      'Average response time is 400 ms, but the 95th percentile is 9 seconds. What should you conclude?',
    choices: [
      'Performance is acceptable, since the average is well within target',
      'The average is hiding a serious problem — one request in twenty is unacceptably slow',
      'The measurement tool is faulty',
      'The 95th percentile is not a meaningful metric',
    ],
    answer: 1,
    explanation:
      'Averages conceal tails, and the tail is what users complain about. One slow request in twenty means most people hit it several times a day. Always ask for percentiles alongside the mean.',
  },
  {
    id: 'performance-h2',
    categoryId: 'performance',
    difficulty: 'hard',
    prompt:
      'Your load test results vary wildly between runs on a shared staging environment. What is the first thing to establish?',
    choices: [
      'A larger number of virtual users',
      'A controlled, isolated environment with a known baseline, so results are comparable between runs',
      'A different load testing tool',
      'A longer test duration',
    ],
    answer: 1,
    explanation:
      'Performance numbers are only meaningful relative to a baseline you trust. On a shared box you are measuring your neighbours as much as your application, and no amount of extra load or duration fixes that.',
  },
  {
    id: 'performance-h3',
    categoryId: 'performance',
    difficulty: 'hard',
    prompt:
      'A list screen issues one database query per row displayed. What is this anti-pattern called?',
    choices: ['The N+1 query problem', 'A deadlock', 'A race condition', 'A memory leak'],
    answer: 0,
    explanation:
      'One query for the list plus one per row: fine at ten rows, catastrophic at a thousand. It is worth recognising by its signature — response time rising in direct proportion to row count — because the fix is usually a single batched query.',
  },
];
