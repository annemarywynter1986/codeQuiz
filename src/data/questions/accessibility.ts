import type { Question } from '../types';

export const accessibilityQuestions: readonly Question[] = [
  {
    id: 'accessibility-e1',
    categoryId: 'accessibility',
    difficulty: 'easy',
    prompt: 'What does accessibility testing verify?',
    choices: [
      'That the product can be used by people with disabilities, including those using assistive technology',
      'That the product loads quickly on slow connections',
      'That the product works in every browser',
      'That the product is available in multiple languages',
    ],
    answer: 0,
    explanation:
      'Accessibility is about who can use the product at all. It overlaps with compatibility and localisation in places, but its subject is human capability, not devices or languages.',
  },
  {
    id: 'accessibility-e2',
    categoryId: 'accessibility',
    difficulty: 'easy',
    prompt: 'What does WCAG stand for?',
    choices: [
      'Web Content Accessibility Guidelines',
      'Web Compliance and Government Standards',
      'Working Committee on Assistive Guidance',
      'World Certification for Accessible Graphics',
    ],
    answer: 0,
    explanation:
      'WCAG is the reference most legal and contractual requirements point at. AA is the level usually mandated, and knowing that lets you turn "make it accessible" into specific, checkable criteria.',
  },
  {
    id: 'accessibility-e3',
    categoryId: 'accessibility',
    difficulty: 'easy',
    prompt: 'Why does every meaningful image need alternative text?',
    choices: [
      'To improve page load speed',
      'So screen reader users receive the information the image conveys',
      'To satisfy the design team',
      'To reduce the image file size',
    ],
    answer: 1,
    explanation:
      'Alt text carries the image’s meaning to anyone who cannot see it. Purely decorative images are the exception — they should have empty alt text so a screen reader skips them rather than announcing noise.',
  },
  {
    id: 'accessibility-m1',
    categoryId: 'accessibility',
    difficulty: 'medium',
    prompt: 'What is the minimum WCAG AA contrast ratio for normal-size body text?',
    choices: ['2:1', '3:1', '4.5:1', '10:1'],
    answer: 2,
    explanation:
      '4.5:1 for body text, relaxing to 3:1 for large text and user interface components. Light grey placeholder text on white is the most common way teams fail this without noticing.',
  },
  {
    id: 'accessibility-m2',
    categoryId: 'accessibility',
    difficulty: 'medium',
    prompt:
      'A form can be completed with a mouse but the keyboard cannot reach the submit button. How serious is this?',
    choices: [
      'Minor — most users have a mouse',
      'A blocking defect: keyboard-only and screen reader users cannot complete the task at all',
      'Cosmetic, since the button is visible',
      'Not a defect if the form works on touchscreens',
    ],
    answer: 1,
    explanation:
      'Keyboard operability is a floor, not a nicety — screen readers, switch devices, and voice control all drive the interface through it. If the primary action cannot be reached, the feature is unusable for those people.',
  },
  {
    id: 'accessibility-m3',
    categoryId: 'accessibility',
    difficulty: 'medium',
    prompt:
      'An error message is shown only by turning the field border red. Which principle does this violate?',
    choices: [
      'Colour must never be used in an interface',
      'Colour alone must not be the only means of conveying information',
      'Errors must always appear in a modal dialog',
      'Error text must be at least 16 pixels',
    ],
    answer: 1,
    explanation:
      'Around one in twelve men has a colour vision deficiency, and a screen reader conveys no colour at all. Pair the colour with text, an icon, or a programmatic error state so the meaning survives without it.',
  },
  {
    id: 'accessibility-h1',
    categoryId: 'accessibility',
    difficulty: 'hard',
    prompt:
      'An automated accessibility scanner reports zero violations. What can you conclude?',
    choices: [
      'The product is fully accessible and no further testing is needed',
      'Only that the machine-checkable rules pass — automated tools catch roughly a third of real issues',
      'The scanner is misconfigured',
      'The product meets WCAG AAA',
    ],
    answer: 1,
    explanation:
      'A scanner can tell you an image has alt text; it cannot tell you the alt text says "image123". Meaningful labels, logical focus order, and sensible reading order all need a human, ideally with a screen reader.',
  },
  {
    id: 'accessibility-h2',
    categoryId: 'accessibility',
    difficulty: 'hard',
    prompt:
      'A custom dropdown is built from div elements with click handlers. Which set of problems should you expect?',
    choices: [
      'It will render incorrectly in dark mode',
      'It cannot be focused or operated by keyboard and is announced as meaningless to a screen reader, because it has no role, state, or keyboard behaviour',
      'It will be slower than a native select element',
      'It will fail contrast requirements automatically',
    ],
    answer: 1,
    explanation:
      'A div has no semantics. Re-creating a native control means supplying the role, the expanded and selected states, arrow-key navigation, and focus management by hand — which is why native elements are almost always the better choice.',
  },
  {
    id: 'accessibility-h3',
    categoryId: 'accessibility',
    difficulty: 'hard',
    prompt:
      'A modal dialog opens but focus stays on the page behind it and Tab moves through the hidden content. What is missing?',
    choices: [
      'A focus trap — focus should move into the dialog, stay within it, and return to the trigger on close',
      'A larger z-index',
      'A close animation',
      'An ARIA live region',
    ],
    answer: 0,
    explanation:
      'For a sighted mouse user this is invisible; for a keyboard or screen reader user the dialog is unusable, because they are tabbing through content they cannot see. Focus management is the single most-missed part of custom dialogs.',
  },
];
