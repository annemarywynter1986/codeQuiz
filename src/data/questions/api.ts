import type { Question } from '../types';

export const apiQuestions: readonly Question[] = [
  {
    id: 'api-e1',
    categoryId: 'api',
    difficulty: 'easy',
    prompt:
      'You open the browser Network tab and inspect a response payload directly to confirm it returns the right data, bypassing the interface entirely. What testing type is this?',
    choices: ['Integration testing', 'Performance testing', 'Functional testing', 'API testing'],
    answer: 3,
    explanation:
      'Testing the service layer directly tells you whether a defect lives in the data or in the rendering. It is also faster and more stable than driving the same check through the UI.',
  },
  {
    id: 'api-e2',
    categoryId: 'api',
    difficulty: 'easy',
    prompt: 'Which HTTP status code indicates the request succeeded and returned content?',
    choices: ['200', '301', '404', '500'],
    answer: 0,
    explanation:
      '2xx means success, 3xx a redirect, 4xx a problem with the request, and 5xx a failure on the server. Knowing the family is usually enough to tell whose bug it is.',
  },
  {
    id: 'api-e3',
    categoryId: 'api',
    difficulty: 'easy',
    prompt: 'A request is rejected because the caller is not signed in. Which status code is correct?',
    choices: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
    answer: 1,
    explanation:
      '401 means "I do not know who you are" — authentication is missing or invalid. 403 means "I know who you are and you still may not do this." Mixing them up sends developers hunting in the wrong place.',
  },
  {
    id: 'api-m1',
    categoryId: 'api',
    difficulty: 'medium',
    prompt:
      'The UI shows a staff member’s name as blank. The API response contains "name": null. Where is the defect?',
    choices: [
      'Definitely in the UI — it should handle null gracefully',
      'Definitely in the API — it should never return null',
      'Not yet determined: you need to know whether null is valid for this field before assigning it',
      'In the database schema',
    ],
    answer: 2,
    explanation:
      'The evidence narrows it down but does not settle it. If name is required, the API or the data is wrong; if null is legitimate, the UI needs an empty state. Check the contract, then report against whichever side violates it.',
  },
  {
    id: 'api-m2',
    categoryId: 'api',
    difficulty: 'medium',
    prompt: 'Why is testing an API directly often better than testing the same rule through the UI?',
    choices: [
      'API tests are faster and more stable, and they isolate the failure to the service layer',
      'API tests prove the interface is usable',
      'API tests replace the need for any UI testing',
      'API tests automatically check accessibility',
    ],
    answer: 0,
    explanation:
      'No browser, no rendering, no waiting for animations — and when it fails, you know the problem is not the front end. You still need UI tests, because an API cannot tell you whether a human can actually complete the task.',
  },
  {
    id: 'api-m3',
    categoryId: 'api',
    difficulty: 'medium',
    prompt:
      'A POST endpoint that creates a booking is called twice with an identical payload because the client retried. Two bookings are created. What property is missing?',
    choices: ['Idempotency', 'Pagination', 'Rate limiting', 'Compression'],
    answer: 0,
    explanation:
      'An idempotent write produces the same end state no matter how many times it is delivered, usually via a client-supplied idempotency key. Without it, every network retry risks a duplicate — a classic double-charge defect.',
  },
  {
    id: 'api-h1',
    categoryId: 'api',
    difficulty: 'hard',
    prompt:
      'An endpoint returns 200 OK with the body {"error": "record not found"}. Why is this a defect worth raising?',
    choices: [
      'The response body should be XML rather than JSON',
      'The status code contradicts the payload, so clients and monitoring will treat a failure as a success',
      'It is not a defect — the error message is present, which is sufficient',
      '200 responses are not allowed to contain a body',
    ],
    answer: 1,
    explanation:
      'Callers, caches, retry logic, and dashboards all key off the status code. Reporting failure as 200 means error rates look healthy while users see nothing — the outage that never appears on a graph.',
  },
  {
    id: 'api-h2',
    categoryId: 'api',
    difficulty: 'hard',
    prompt:
      'A GET endpoint returns records belonging to another tenant when you alter the id in the URL. How should this be classified?',
    choices: [
      'A low-severity data formatting issue',
      'A cosmetic defect, since the UI never links to those ids',
      'A critical authorisation defect — broken object-level access control',
      'Expected behaviour for a REST API',
    ],
    answer: 2,
    explanation:
      'This is one of the most commonly exploited API weaknesses. The endpoint authenticates the caller but never checks they are entitled to that specific object. That the UI does not expose the id is no defence at all.',
  },
  {
    id: 'api-h3',
    categoryId: 'api',
    difficulty: 'hard',
    prompt:
      'A provider adds a new optional field to a response. A consumer that validates responses strictly now fails. Who is at fault?',
    choices: [
      'The provider — adding any field is always a breaking change',
      'The consumer — it should tolerate unknown fields, since additive changes are normally backwards compatible',
      'Nobody, the failure is a false alarm and should be ignored',
      'The API gateway',
    ],
    answer: 1,
    explanation:
      'Robustness says be strict in what you send and tolerant in what you accept. Ignoring unrecognised fields lets a provider evolve without a lockstep release. Strict rejection turns every additive change into an outage.',
  },
];
