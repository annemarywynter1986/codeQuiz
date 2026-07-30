import type { Question } from '../types';

export const triageQuestions: readonly Question[] = [
  {
    id: 'triage-e1',
    categoryId: 'triage',
    difficulty: 'easy',
    prompt: 'Which element is most essential in a defect report?',
    choices: [
      'Clear steps to reproduce, plus the expected and actual result',
      'The tester’s name and job title',
      'A guess at which line of code is responsible',
      'The exact time the defect was found',
    ],
    answer: 0,
    explanation:
      'Reproduce, expect, observe. Without those three a developer cannot see the problem, and cannot know what "fixed" means. Everything else in the report is supporting detail.',
  },
  {
    id: 'triage-e2',
    categoryId: 'triage',
    difficulty: 'easy',
    prompt: 'What is the difference between severity and priority?',
    choices: [
      'Severity is the technical impact of the defect; priority is how urgently the business wants it fixed',
      'They are the same thing',
      'Severity is set by developers; priority by testers',
      'Severity applies to production only; priority to staging',
    ],
    answer: 0,
    explanation:
      'They vary independently, and that is the useful part. A typo in the company name on the login page is low severity and high priority; a crash in a feature nobody uses yet is the reverse.',
  },
  {
    id: 'triage-e3',
    categoryId: 'triage',
    difficulty: 'easy',
    prompt: 'You have one hour before a release. Which area do you test first?',
    choices: [
      'The sort order of a report column',
      'The login flow for all apps',
      'Icon alignment on the dashboard',
      'The wording of breadcrumb links',
    ],
    answer: 1,
    explanation:
      'Prioritise by consequence of failure. If login is broken nothing else can be reached, so it gates every other feature. The other three are visible but nobody is blocked by them.',
  },
  {
    id: 'triage-m1',
    categoryId: 'triage',
    difficulty: 'medium',
    prompt:
      'A defect only reproduces on one tester’s machine. What is the most useful next step?',
    choices: [
      'Close it as not reproducible',
      'Raise it as critical severity',
      'Identify what is different about that environment — browser version, data, permissions, locale, cached state',
      'Ask that tester to stop reporting it',
    ],
    answer: 2,
    explanation:
      '"Works on my machine" is a clue, not a verdict. The difference itself is the finding — and if one tester can hit it, some segment of your users can too.',
  },
  {
    id: 'triage-m2',
    categoryId: 'triage',
    difficulty: 'medium',
    prompt:
      'A defect report says "the report screen is broken." Why is this inadequate?',
    choices: [
      'It is too short to be taken seriously',
      'It states no steps, no expected result, and no observed behaviour, so nobody can reproduce or verify it',
      'It should have been filed as a feature request',
      'It does not name the developer responsible',
    ],
    answer: 1,
    explanation:
      'Vague reports cost more than they save: they bounce back and forth for days. The time you spend writing precise steps is far less than the time the team loses guessing what you saw.',
  },
  {
    id: 'triage-m3',
    categoryId: 'triage',
    difficulty: 'medium',
    prompt:
      'A defect is closed as "won’t fix" but you believe it will affect many users. What is the appropriate response?',
    choices: [
      'Reopen it repeatedly until someone changes their mind',
      'Accept the decision silently',
      'Present the evidence of user impact to the decision maker, then respect the call once it is made with that information',
      'Escalate directly to the chief executive',
    ],
    answer: 2,
    explanation:
      'A tester’s job is to make the risk visible and understood, not to own the decision. Once the trade-off has been made with accurate information, the business gets to accept that risk.',
  },
  {
    id: 'triage-h1',
    categoryId: 'triage',
    difficulty: 'hard',
    prompt:
      'Twelve defect reports turn out to share one underlying cause. How should this be handled?',
    choices: [
      'Leave all twelve open and independent',
      'Close eleven as duplicates without explanation',
      'Link them to a single root-cause defect, keeping each reported symptom recorded so all twelve can be verified after the fix',
      'Delete the duplicates from the tracker',
    ],
    answer: 2,
    explanation:
      'One fix, one place to track it — but every symptom still needs verifying, because a shared cause does not guarantee a shared fix. Deleting reports destroys the evidence that the fix has to satisfy.',
  },
  {
    id: 'triage-h2',
    categoryId: 'triage',
    difficulty: 'hard',
    prompt:
      'Your team’s defect count is falling every sprint, yet production incidents are rising. What is the most plausible interpretation?',
    choices: [
      'Quality is genuinely improving and the incidents are coincidental',
      'Testing effort or depth has dropped, so defects are escaping to production instead of being found earlier',
      'The defect tracker is misconfigured',
      'Developers are writing better code',
    ],
    answer: 1,
    explanation:
      'Read the two trends together. Fewer found and more escaping points at detection, not quality — and it is why defect counts are a dangerous target: the easiest way to lower them is to look less hard.',
  },
  {
    id: 'triage-h3',
    categoryId: 'triage',
    difficulty: 'hard',
    prompt:
      'Two hours before go-live you find a defect that corrupts data in a rarely-used bulk import. What is the strongest recommendation to bring to the release decision?',
    choices: [
      'Block the release — any data corruption is unacceptable',
      'Ship it, since the feature is rarely used',
      'State the impact, likelihood, and whether the feature can be disabled or the corruption reversed, and recommend shipping with it turned off if that is possible',
      'Say nothing and file it after the release',
    ],
    answer: 2,
    explanation:
      'Data corruption is severe because it can outlive the fix, but "block everything" ignores the cost of delay. Bringing the impact, the likelihood, and a concrete mitigation lets the business make a real decision quickly.',
  },
];
