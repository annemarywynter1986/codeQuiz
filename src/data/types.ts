import type { SFSymbol } from 'sf-symbols-typescript';

import type { DualColor } from '@/constants/theme';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const CATEGORY_IDS = [
  'smoke',
  'functional',
  'regression',
  'integration',
  'e2e',
  'api',
  'exploratory',
  'uat',
  'performance',
  'accessibility',
  'security',
  'triage',
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export type Category = {
  id: CategoryId;
  /** Short label used on cards and chips. */
  name: string;
  /** One-line description shown under the name on the home list. */
  blurb: string;
  symbol: SFSymbol;
  accent: DualColor;
};

export type Question = {
  /** Stable id — used as the persistence key for per-question stats. */
  id: string;
  categoryId: CategoryId;
  difficulty: Difficulty;
  prompt: string;
  choices: readonly [string, string, string, string];
  /** Zero-based index into `choices`. */
  answer: 0 | 1 | 2 | 3;
  /** Shown after answering, whether the answer was right or wrong. */
  explanation: string;
};

/** Points awarded for a correct answer, by difficulty. */
export const POINTS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 30,
};

/** Seconds allowed per question, by difficulty. */
export const SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 25,
  medium: 35,
  hard: 45,
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};
