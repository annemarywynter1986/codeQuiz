import type { Question } from '../types';

export const exploratoryQuestions: readonly Question[] = [
  {
    id: 'exploratory-e1',
    categoryId: 'exploratory',
    difficulty: 'easy',
    prompt:
      'You go off-script, keep asking "what if?", and find a defect the acceptance criteria never covered. What testing type is this?',
    choices: ['Functional testing', 'Regression testing', 'User acceptance testing', 'Exploratory testing'],
    answer: 3,
    explanation:
      'Exploratory testing runs design, execution, and learning at the same time: what you find in one moment shapes what you try next. It is the main way you find defects nobody thought to specify.',
  },
  {
    id: 'exploratory-e2',
    categoryId: 'exploratory',
    difficulty: 'easy',
    prompt: 'Exploratory testing is best described as:',
    choices: [
      'Simultaneous learning, test design, and test execution',
      'Following a detailed script exactly as written',
      'Clicking around at random with no purpose',
      'Running the automated suite a second time',
    ],
    answer: 0,
    explanation:
      'The distinction that matters: exploratory testing is unscripted but not unskilled. It is directed by a tester’s judgement and product knowledge, which is precisely why it finds what scripts miss.',
  },
  {
    id: 'exploratory-e3',
    categoryId: 'exploratory',
    difficulty: 'easy',
    prompt: 'Why should you take notes during an exploratory session?',
    choices: [
      'To record what you covered and how to reproduce anything you found',
      'Because notes are required for the automated suite to run',
      'To prove how many hours were spent',
      'Notes are unnecessary in exploratory testing',
    ],
    answer: 0,
    explanation:
      'An unreproducible defect is nearly worthless to a developer, and untracked coverage cannot be reported. Notes turn a session from a personal experience into a result the team can act on.',
  },
  {
    id: 'exploratory-m1',
    categoryId: 'exploratory',
    difficulty: 'medium',
    prompt: 'What is a test charter in a session-based exploratory approach?',
    choices: [
      'A step-by-step script listing every click to perform',
      'A short mission statement giving the session a focus and a time box',
      'The formal sign-off document from the product owner',
      'The list of defects found in the previous release',
    ],
    answer: 1,
    explanation:
      'A charter such as "explore shift cancellation near the booking cut-off, 60 minutes, looking for data integrity problems" gives direction without prescribing steps — enough structure to be accountable, enough freedom to follow a hunch.',
  },
  {
    id: 'exploratory-m2',
    categoryId: 'exploratory',
    difficulty: 'medium',
    prompt: 'When is exploratory testing most valuable?',
    choices: [
      'When the requirements are perfectly complete and unambiguous',
      'Only after every scripted test has been automated',
      'When the feature is new or poorly specified, or the risk is not yet understood',
      'Only in the final hour before release',
    ],
    answer: 2,
    explanation:
      'Its comparative advantage is uncertainty. Where nobody yet knows how the feature can fail, a scripted test can only confirm the assumptions you already had; exploration is how you discover new ones.',
  },
  {
    id: 'exploratory-m3',
    categoryId: 'exploratory',
    difficulty: 'medium',
    prompt:
      'Halfway through a charter on report filtering, you notice the export button produces a corrupted file. What is the best response?',
    choices: [
      'Ignore it — it is outside the charter',
      'Abandon the charter and spend the rest of the day on exports',
      'Note it, capture enough to reproduce it, finish the charter, then follow up on exports',
      'Fix the export code yourself',
    ],
    answer: 2,
    explanation:
      'Charters are guardrails, not blinkers. Capture the find so it is not lost, but protect the coverage you committed to — then raise the new area as its own charter rather than letting the session drift.',
  },
  {
    id: 'exploratory-h1',
    categoryId: 'exploratory',
    difficulty: 'hard',
    prompt:
      'Your team automated everything in the regression suite and stopped doing exploratory sessions. What is the predictable consequence?',
    choices: [
      'Defect escapes fall to zero',
      'New classes of defect go undetected, because automation only re-checks what someone already thought of',
      'The automated tests gradually become slower',
      'Nothing changes — automation fully replaces exploration',
    ],
    answer: 1,
    explanation:
      'Automation is regression protection: it defends known expectations very cheaply. It never invents a new question. Without exploration, the only novel defects you find are the ones your users find for you.',
  },
  {
    id: 'exploratory-h2',
    categoryId: 'exploratory',
    difficulty: 'hard',
    prompt:
      'Which heuristic is most likely to expose defects in a form that appears to work correctly?',
    choices: [
      'Enter the expected values a second time',
      'Attack the boundaries and the interruptions — empty input, maximum length, special characters, double submit, back button, lost connection',
      'Reload the page repeatedly',
      'Change the browser zoom level',
    ],
    answer: 1,
    explanation:
      'Happy paths get built and demoed, so they usually work. Defects cluster where the developer stopped imagining: the edges of the input space and the moments where the user does something out of order.',
  },
  {
    id: 'exploratory-h3',
    categoryId: 'exploratory',
    difficulty: 'hard',
    prompt:
      'A manager asks you to prove exploratory testing is worth the time. What is the most credible evidence?',
    choices: [
      'The number of hours spent exploring',
      'The count of test cases written afterwards',
      'Session records showing areas covered, risks examined, and the defects found that scripted tests would not have caught',
      'A statement that exploratory testing is an industry best practice',
    ],
    answer: 2,
    explanation:
      'Argue with your own data. Session-based test management exists to make exploration reportable: what was covered, what risk it addressed, what it found. Hours and case counts measure activity, not value.',
  },
];
