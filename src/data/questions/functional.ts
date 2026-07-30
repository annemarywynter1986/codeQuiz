import type { Question } from '../types';

export const functionalQuestions: readonly Question[] = [
  {
    id: 'functional-e1',
    categoryId: 'functional',
    difficulty: 'easy',
    prompt:
      'You test a specific feature against the acceptance criteria written on its ticket. What testing type is this?',
    choices: ['Smoke testing', 'Exploratory testing', 'Functional testing', 'End-to-end testing'],
    answer: 2,
    explanation:
      'Functional testing checks specified behaviour: for each stated rule, does the system actually do that? The acceptance criteria are your oracle — the thing you compare reality against.',
  },
  {
    id: 'functional-e2',
    categoryId: 'functional',
    difficulty: 'easy',
    prompt: 'Functional testing is primarily concerned with:',
    choices: [
      'What the system does, compared against specified behaviour',
      'How quickly the system responds',
      'How the code is structured internally',
      'How many concurrent users the system supports',
    ],
    answer: 0,
    explanation:
      'Functional means behaviour. Speed, load capacity, and maintainability are all real concerns, but they are non-functional qualities and are tested with different techniques.',
  },
  {
    id: 'functional-e3',
    categoryId: 'functional',
    difficulty: 'easy',
    prompt: 'Which of these is a functional requirement?',
    choices: [
      'The dashboard loads in under two seconds',
      'A manager can approve a submitted timesheet',
      'The system supports 10,000 concurrent users',
      'All text meets WCAG AA contrast ratios',
    ],
    answer: 1,
    explanation:
      'A functional requirement describes an action the system must let someone perform. The other three constrain how well it must do things — performance, scalability, and accessibility.',
  },
  {
    id: 'functional-m1',
    categoryId: 'functional',
    difficulty: 'medium',
    prompt:
      'The acceptance criteria say "the user sees an error if the email is invalid." You enter "a@b" and no error appears. What is the best action?',
    choices: [
      'Pass it — the value contains an @ symbol',
      'Fail it as a critical severity defect',
      'Correct the validation rule in the code yourself',
      'Raise it as a defect and ask the product owner to define the validation rule precisely',
    ],
    answer: 3,
    explanation:
      '"Invalid" was never defined, so the criteria are ambiguous rather than obviously violated. Report the observed behaviour and get the rule pinned down — an ambiguous requirement is itself a defect worth reporting.',
  },
  {
    id: 'functional-m2',
    categoryId: 'functional',
    difficulty: 'medium',
    prompt: 'Functional testing is normally described as which kind of testing?',
    choices: [
      'White box — designed by reading the implementation',
      'Black box — designed from specified behaviour, without relying on the implementation',
      'Grey box — requires database credentials',
      'Static — no code is executed',
    ],
    answer: 1,
    explanation:
      'You derive the cases from what the system is supposed to do, so the tests stay valid even if the code is rewritten. Knowing the internals can help you choose cases, but it must not be what defines them.',
  },
  {
    id: 'functional-m3',
    categoryId: 'functional',
    difficulty: 'medium',
    prompt:
      'A field accepts whole numbers from 1 to 100. Which set of values applies boundary value analysis best?',
    choices: ['1, 50, 100', '0, 1, 2, 99, 100, 101', '1, 100', '0, 50, 101'],
    answer: 1,
    explanation:
      'Off-by-one errors live at the edges. Testing just inside, exactly on, and just outside each boundary catches the classic mistakes of using > instead of >=. A middle value adds little once the edges are covered.',
  },
  {
    id: 'functional-h1',
    categoryId: 'functional',
    difficulty: 'hard',
    prompt:
      'A feature is driven by three independent boolean conditions. How many test cases give full decision-table coverage of every combination?',
    choices: ['3', '6', '8', '9'],
    answer: 2,
    explanation:
      'Each boolean doubles the combinations, so three of them give 2³ = 8 rows. Combinations grow fast — at six booleans you are already at 64, which is when techniques like pairwise testing start to earn their keep.',
  },
  {
    id: 'functional-h2',
    categoryId: 'functional',
    difficulty: 'hard',
    prompt:
      'The acceptance criteria are silent about what happens when two managers approve the same record at the same moment. What is the professional move?',
    choices: [
      'Assume last write wins and pass the ticket',
      'Skip it — untested behaviour is out of scope',
      'Test the current behaviour, document it, and raise the specification gap with the product owner before release',
      'Log it as a critical defect for undefined behaviour',
    ],
    answer: 2,
    explanation:
      'You cannot call a gap a defect until someone decides what correct looks like. But you can find out what the system does today, write it down, and force the decision while it is still cheap to change.',
  },
  {
    id: 'functional-h3',
    categoryId: 'functional',
    difficulty: 'hard',
    prompt:
      'Every one of your functional tests passes, yet users report the feature is unusable in practice. What is the most likely explanation?',
    choices: [
      'The tests verify the specified rules, but the specification itself does not match what users need',
      'The tests were run on the wrong build',
      'Functional testing cannot detect defects of any kind',
      'The users are mistaken about how the feature works',
    ],
    answer: 0,
    explanation:
      'This is the difference between verification and validation. Verification asks "did we build it to spec?" Validation asks "was the spec the right thing to build?" Passing tests can only ever answer the first question.',
  },
];
