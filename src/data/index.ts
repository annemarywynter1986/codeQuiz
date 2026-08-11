import { CATEGORIES, CATEGORY_BY_ID, getCategory } from './categories';
import {
  buildPath,
  MAX_CROWNS,
  REVIEW_LENGTH,
  XP_PER_LESSON,
  XP_PER_REVIEW,
  XP_PERFECT_BONUS,
  type Lesson,
  type LessonKind,
  type Section,
  type Unit,
} from './path';
import { accessibilityQuestions } from './questions/accessibility';
import { apiQuestions } from './questions/api';
import { e2eQuestions } from './questions/e2e';
import { exploratoryQuestions } from './questions/exploratory';
import { functionalQuestions } from './questions/functional';
import { integrationQuestions } from './questions/integration';
import { performanceQuestions } from './questions/performance';
import { regressionQuestions } from './questions/regression';
import { securityQuestions } from './questions/security';
import { smokeQuestions } from './questions/smoke';
import { triageQuestions } from './questions/triage';
import { uatQuestions } from './questions/uat';
import {
  CATEGORY_IDS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  POINTS_BY_DIFFICULTY,
  SECONDS_BY_DIFFICULTY,
  type Category,
  type CategoryId,
  type Difficulty,
  type Question,
} from './types';

export {
  CATEGORIES,
  CATEGORY_BY_ID,
  CATEGORY_IDS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  MAX_CROWNS,
  POINTS_BY_DIFFICULTY,
  REVIEW_LENGTH,
  SECONDS_BY_DIFFICULTY,
  XP_PER_LESSON,
  XP_PER_REVIEW,
  XP_PERFECT_BONUS,
  getCategory,
};
export type { Category, CategoryId, Difficulty, Lesson, LessonKind, Question, Section, Unit };

export const ALL_QUESTIONS: readonly Question[] = [
  ...smokeQuestions,
  ...functionalQuestions,
  ...regressionQuestions,
  ...integrationQuestions,
  ...e2eQuestions,
  ...apiQuestions,
  ...exploratoryQuestions,
  ...uatQuestions,
  ...performanceQuestions,
  ...accessibilityQuestions,
  ...securityQuestions,
  ...triageQuestions,
];

export const QUESTION_BY_ID = new Map(ALL_QUESTIONS.map((question) => [question.id, question]));

/** The mixed quiz draws from every category, so it needs a longer run. */
export const MIXED_QUIZ_LENGTH = 12;

export const questionsFor = (categoryId: CategoryId, difficulty: Difficulty) =>
  ALL_QUESTIONS.filter(
    (question) => question.categoryId === categoryId && question.difficulty === difficulty
  );

export const countFor = (categoryId: CategoryId, difficulty?: Difficulty) =>
  ALL_QUESTIONS.filter(
    (question) =>
      question.categoryId === categoryId &&
      (difficulty === undefined || question.difficulty === difficulty)
  ).length;

/** Fisher–Yates, on a copy. */
export const shuffle = <T>(items: readonly T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/**
 * Build the question list for a run. A `categoryId` of `null` means the mixed
 * quiz, which spreads across categories and ramps easy → medium → hard so the
 * run gets harder as it goes.
 */
export const buildQuizQuestions = (
  categoryId: CategoryId | null,
  difficulty: Difficulty | null
): Question[] => {
  if (categoryId && difficulty) {
    return shuffle(questionsFor(categoryId, difficulty));
  }

  if (categoryId) {
    return DIFFICULTIES.flatMap((level) => shuffle(questionsFor(categoryId, level)));
  }

  if (difficulty) {
    const pool = shuffle(ALL_QUESTIONS.filter((question) => question.difficulty === difficulty));
    return pool.slice(0, MIXED_QUIZ_LENGTH);
  }

  // Mixed quiz: an even ramp across the three difficulty tiers.
  const perTier = Math.floor(MIXED_QUIZ_LENGTH / DIFFICULTIES.length);
  return DIFFICULTIES.flatMap((level) =>
    shuffle(ALL_QUESTIONS.filter((question) => question.difficulty === level)).slice(0, perTier)
  );
};

export const maxScoreFor = (questions: readonly Question[]) =>
  questions.reduce((total, question) => total + POINTS_BY_DIFFICULTY[question.difficulty], 0);

// ---------------------------------------------------------------------------
// The learning path
// ---------------------------------------------------------------------------

/** Question ids for one category, grouped by level, in bank order. */
const idsByDifficultyFor = (categoryId: CategoryId) => {
  const grouped = {} as Record<Difficulty, readonly string[]>;
  for (const difficulty of DIFFICULTIES) {
    grouped[difficulty] = questionsFor(categoryId, difficulty).map((question) => question.id);
  }
  return grouped;
};

export const SECTIONS = buildPath(idsByDifficultyFor);

/** Every unit in path order, so "Unit 7" means the same thing everywhere. */
export const UNITS: readonly Unit[] = SECTIONS.flatMap((section) => section.units);

/** Every lesson node in path order — the sequence unlocking walks. */
export const LESSONS: readonly Lesson[] = UNITS.flatMap((unit) => unit.lessons);

export const LESSON_BY_ID = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));

export const UNIT_BY_ID = Object.fromEntries(UNITS.map((unit) => [unit.id, unit])) as Record<
  CategoryId,
  Unit
>;

export const SECTION_OF_UNIT = Object.fromEntries(
  SECTIONS.flatMap((section) => section.units.map((unit) => [unit.id, section]))
) as Record<CategoryId, Section>;

/** Position of a lesson in the path, or -1 for an id that no longer exists. */
export const lessonPosition = (lessonId: string) =>
  LESSONS.findIndex((lesson) => lesson.id === lessonId);

/** Every crown the path has to give. */
export const TOTAL_CROWNS = LESSONS.length * MAX_CROWNS;

/**
 * Draws one run for a lesson. Plain lessons ask their whole (single-level) pool
 * in a random order; a review samples across the unit and ramps easy → hard so
 * it opens gently.
 */
export const buildLessonQuestions = (lesson: Lesson): Question[] => {
  const pool = lesson.questionIds
    .map((id) => QUESTION_BY_ID.get(id))
    .filter((question): question is Question => question !== undefined);

  if (lesson.kind === 'lesson') return shuffle(pool);

  const drawn = shuffle(pool).slice(0, lesson.length);
  return drawn.sort(
    (a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty)
  );
};
