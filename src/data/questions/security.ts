import type { Question } from '../types';

export const securityQuestions: readonly Question[] = [
  {
    id: 'security-e1',
    categoryId: 'security',
    difficulty: 'easy',
    prompt: 'What is the core question security testing tries to answer?',
    choices: [
      'Can someone do something they should not be permitted to do?',
      'How fast does the system respond?',
      'Does each feature match its acceptance criteria?',
      'Is the interface usable on a small screen?',
    ],
    answer: 0,
    explanation:
      'Security testing is adversarial by nature. Instead of confirming the intended path works, you look for unintended paths — which is why it needs a different mindset from functional testing.',
  },
  {
    id: 'security-e2',
    categoryId: 'security',
    difficulty: 'easy',
    prompt: 'What is the difference between authentication and authorisation?',
    choices: [
      'Authentication proves who you are; authorisation determines what you are allowed to do',
      'They are the same thing',
      'Authentication applies to APIs; authorisation to user interfaces',
      'Authorisation happens first, then authentication',
    ],
    answer: 0,
    explanation:
      'Identity first, permissions second. Most access-control defects are authorisation failures: the system knows exactly who you are and still lets you reach something that is not yours.',
  },
  {
    id: 'security-e3',
    categoryId: 'security',
    difficulty: 'easy',
    prompt: 'Why is validating input only in the browser insufficient?',
    choices: [
      'Client-side checks can be bypassed entirely, so the server must validate everything it receives',
      'Browser validation is too slow',
      'Browser validation does not work on mobile devices',
      'It is sufficient if the validation rules are strict enough',
    ],
    answer: 0,
    explanation:
      'Anyone can send a request straight to the endpoint and skip your interface completely. Client-side validation is a convenience for honest users; server-side validation is the only real control.',
  },
  {
    id: 'security-m1',
    categoryId: 'security',
    difficulty: 'medium',
    prompt:
      'Logged in as a standard user, you change an id in the URL and see another user’s record. What is this weakness called?',
    choices: [
      'Cross-site scripting',
      'Broken object-level access control, often called insecure direct object reference',
      'SQL injection',
      'Session fixation',
    ],
    answer: 1,
    explanation:
      'The endpoint checks that you are logged in but never that the object belongs to you. It is one of the most frequently exploited API weaknesses, and one of the easiest for a tester to find deliberately.',
  },
  {
    id: 'security-m2',
    categoryId: 'security',
    difficulty: 'medium',
    prompt:
      'A search box renders whatever you type straight back into the page. You enter a script tag and it executes. What is this?',
    choices: [
      'Cross-site scripting (XSS)',
      'Cross-site request forgery',
      'A buffer overflow',
      'A denial-of-service vulnerability',
    ],
    answer: 0,
    explanation:
      'Untrusted input reaching the page as executable markup lets an attacker run code in another user’s session — stealing tokens or acting as them. The defence is contextual output encoding, not blocking the word "script".',
  },
  {
    id: 'security-m3',
    categoryId: 'security',
    difficulty: 'medium',
    prompt: 'What is the principle of least privilege?',
    choices: [
      'Every user should have administrator access for convenience',
      'Each account should have only the minimum permissions its job requires',
      'Permissions should be reviewed once a year',
      'Only administrators should be able to log in',
    ],
    answer: 1,
    explanation:
      'It limits the blast radius when an account is compromised or misused. Testing it means confirming each role genuinely cannot reach what it should not — role-based access tests are exactly this check.',
  },
  {
    id: 'security-h1',
    categoryId: 'security',
    difficulty: 'hard',
    prompt:
      'A hidden field in the checkout form carries the price, and the server accepts whatever it receives. What is the defect?',
    choices: [
      'The field should be visible to the user',
      'The server trusts client-supplied data for a value it must derive itself — the price can be tampered with',
      'The field name is not descriptive enough',
      'Hidden fields are deprecated',
    ],
    answer: 1,
    explanation:
      'Hidden is not the same as trusted — the value sits in the request, fully editable. Any figure that determines money, permissions, or identity must be recalculated server-side from data the client cannot influence.',
  },
  {
    id: 'security-h2',
    categoryId: 'security',
    difficulty: 'hard',
    prompt:
      'A failed login responds "no account exists with that email" and, for a valid address, "incorrect password." Why is that a problem?',
    choices: [
      'The messages are too long',
      'It leaks which email addresses are registered, enabling account enumeration',
      'It is not a problem — clearer errors are better for users',
      'It slows down the login endpoint',
    ],
    answer: 1,
    explanation:
      'An attacker can now build a confirmed list of your users before trying a single password. A single generic message for both cases removes that signal, at a small and usually acceptable cost to usability.',
  },
  {
    id: 'security-h3',
    categoryId: 'security',
    difficulty: 'hard',
    prompt:
      'You are asked to run a penetration test against a production system you do not own. What must you establish first?',
    choices: [
      'Which tools are fastest',
      'Documented written authorisation defining the scope, timing, and permitted techniques',
      'That you can complete it before the release date',
      'That the system has no firewall',
    ],
    answer: 1,
    explanation:
      'Without written authorisation and an agreed scope, the same activity is simply an attack, whatever your intent. Rules of engagement protect you legally and protect the business from an outage you did not anticipate.',
  },
];
