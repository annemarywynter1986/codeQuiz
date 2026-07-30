import type { Question } from '../types';

export const uatQuestions: readonly Question[] = [
  {
    id: 'uat-e1',
    categoryId: 'uat',
    difficulty: 'easy',
    prompt:
      'The product owner reviews a feature and confirms: "Yes, this is exactly how it should work for our managers in the field." What testing type is this?',
    choices: [
      'Functional testing',
      'User acceptance testing',
      'Smoke testing',
      'End-to-end testing',
    ],
    answer: 1,
    explanation:
      'UAT asks whether the right thing was built, judged by the people who will live with it. It is validation rather than verification, and only the business can give that answer.',
  },
  {
    id: 'uat-e2',
    categoryId: 'uat',
    difficulty: 'easy',
    prompt: 'Who should perform user acceptance testing?',
    choices: [
      'The developers who wrote the feature',
      'Business users or their representative, such as the product owner',
      'The infrastructure team',
      'An automated test suite',
    ],
    answer: 1,
    explanation:
      'The value of UAT comes from the perspective, not the procedure. Someone who does the job daily notices that a required step is missing — something no amount of testing against the written spec will reveal.',
  },
  {
    id: 'uat-e3',
    categoryId: 'uat',
    difficulty: 'easy',
    prompt: 'At what point in the process does UAT normally happen?',
    choices: [
      'Before any code is written',
      'Immediately after unit testing, before integration',
      'After system and integration testing, before the release goes live',
      'Only after the feature has been in production for a month',
    ],
    answer: 2,
    explanation:
      'UAT comes last because it is expensive in business users’ time. Sending them a build that still has functional defects wastes that time and undermines their confidence in the release.',
  },
  {
    id: 'uat-m1',
    categoryId: 'uat',
    difficulty: 'medium',
    prompt: 'What is the difference between verification and validation?',
    choices: [
      'Verification asks "did we build it to specification?"; validation asks "was that the right thing to build?"',
      'They are interchangeable terms',
      'Verification is manual; validation is automated',
      'Verification is done by testers; validation by developers',
    ],
    answer: 0,
    explanation:
      'A feature can pass verification perfectly and still fail validation — built exactly as written, and useless in practice. UAT is the validation step that catches it.',
  },
  {
    id: 'uat-m2',
    categoryId: 'uat',
    difficulty: 'medium',
    prompt:
      'During UAT a business user says "this works as specified, but it will add ten minutes to every shift handover." How should this be recorded?',
    choices: [
      'As a defect against the acceptance criteria',
      'As valid UAT feedback — a usability and process concern for the product owner to prioritise',
      'It should be dismissed, since the feature meets its criteria',
      'As a performance defect',
    ],
    answer: 1,
    explanation:
      'This is exactly what UAT is for. It is not a defect, because the build matches the spec — the spec is what falls short. Routing it as feedback gets it prioritised instead of argued about.',
  },
  {
    id: 'uat-m3',
    categoryId: 'uat',
    difficulty: 'medium',
    prompt: 'What should be true about the data used in UAT?',
    choices: [
      'It should be realistic and representative of the users’ real work',
      'It should always be a copy of production, unmodified',
      'Simple placeholder values such as "test1" are ideal',
      'The dataset should be as small as possible',
    ],
    answer: 0,
    explanation:
      'Users only recognise problems in scenarios they recognise. Realistic volumes and edge cases from their actual work surface issues that "test1" never will — though real customer data must be masked before it leaves production.',
  },
  {
    id: 'uat-h1',
    categoryId: 'uat',
    difficulty: 'hard',
    prompt:
      'UAT is scheduled for two days before go-live and the business finds a fundamental workflow mismatch. What does this reveal about the process?',
    choices: [
      'The business users were not paying attention earlier',
      'UAT was scheduled too late to influence anything — validation feedback needs to arrive while change is still affordable',
      'The developers should have written more unit tests',
      'Nothing — this is the normal purpose of UAT',
    ],
    answer: 1,
    explanation:
      'Late UAT reduces a decision to a dilemma: ship something wrong or slip the date. Getting business eyes on early increments — a prototype, a demo, a slice behind a flag — is what keeps the feedback actionable.',
  },
  {
    id: 'uat-h2',
    categoryId: 'uat',
    difficulty: 'hard',
    prompt:
      'Which is the clearest sign that UAT has become a rubber stamp rather than real validation?',
    choices: [
      'Users sign off within minutes without exercising their own workflows',
      'Users find several defects',
      'UAT takes longer than planned',
      'Users ask questions about how a feature works',
    ],
    answer: 0,
    explanation:
      'Instant, frictionless sign-off means no one truly tested anything. Findings, questions, and overruns are all signals that people are genuinely engaging with the build.',
  },
  {
    id: 'uat-h3',
    categoryId: 'uat',
    difficulty: 'hard',
    prompt: 'How do alpha and beta testing differ?',
    choices: [
      'Alpha uses automated tools; beta is manual',
      'Alpha tests functionality; beta tests performance',
      'Alpha is internal, in a controlled environment; beta is with real users in their own environment',
      'Alpha happens after release; beta before it',
    ],
    answer: 2,
    explanation:
      'Both are acceptance testing at different distances from the lab. Beta trades control for realism, which is how you learn about the devices, networks, and habits you never thought to simulate.',
  },
];
