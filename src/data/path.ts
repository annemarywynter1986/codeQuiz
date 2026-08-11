/**
 * The learning path.
 *
 * Four sections, each holding three units. A unit is one testing type, and its
 * questions are split into three short lessons that ramp easy → medium → hard,
 * followed by a review that mixes the whole unit back together.
 *
 * The path is derived from the question bank rather than hand-listed, so adding
 * a question to a category file lengthens that unit's lessons automatically.
 */

import { CATEGORY_BY_ID } from './categories';
import { DIFFICULTIES, type Category, type CategoryId, type Difficulty } from './types';

export type LessonKind = 'lesson' | 'review';

export type Lesson = {
  /** Stable id — the persistence key for crowns. */
  id: string;
  unitId: CategoryId;
  kind: LessonKind;
  /** 1-based position within its unit. */
  position: number;
  title: string;
  /** Everything the lesson may ask. A review pool is its whole unit. */
  questionIds: readonly string[];
  /** How many questions one run presents; a review draws a subset of its pool. */
  length: number;
  xp: number;
};

export type Unit = {
  id: CategoryId;
  category: Category;
  /** 1-based position across the whole path, shown as "Unit 4". */
  position: number;
  lessons: readonly Lesson[];
};

export type Section = {
  id: number;
  title: string;
  blurb: string;
  units: readonly Unit[];
};

/** Crown levels a single lesson can reach. */
export const MAX_CROWNS = 3;

export const XP_PER_LESSON = 10;
export const XP_PER_REVIEW = 20;
/** Bonus for finishing a lesson without losing a heart. */
export const XP_PERFECT_BONUS = 5;

/** Questions a unit review presents, drawn from across the unit. */
export const REVIEW_LENGTH = 5;

const LESSON_TITLES = ['Basics', 'Practice', 'Challenge'] as const;

const SECTION_PLAN = [
  {
    id: 1,
    title: 'Core checks',
    blurb: 'The passes you run on almost every build.',
    unitIds: ['smoke', 'functional', 'regression'],
  },
  {
    id: 2,
    title: 'Under the hood',
    blurb: 'Where the pieces meet, and the contracts between them.',
    unitIds: ['integration', 'api', 'e2e'],
  },
  {
    id: 3,
    title: 'Real users',
    blurb: 'Testing for the people who actually have to use it.',
    unitIds: ['exploratory', 'uat', 'accessibility'],
  },
  {
    id: 4,
    title: 'The hard parts',
    blurb: 'Load, threat models, and deciding what ships.',
    unitIds: ['performance', 'security', 'triage'],
  },
] as const satisfies readonly { id: number; title: string; blurb: string; unitIds: readonly CategoryId[] }[];

/**
 * Question ids grouped by difficulty for one category, in the order the bank
 * declares them. Taking ids rather than questions keeps the path serialisable
 * and lets the store key crowns without holding question objects.
 */
type IdsByDifficulty = Record<Difficulty, readonly string[]>;

const buildUnit = (
  unitId: CategoryId,
  position: number,
  idsByDifficulty: IdsByDifficulty
): Unit => {
  const pool = DIFFICULTIES.flatMap((level) => idsByDifficulty[level]);

  const lessons: Lesson[] = DIFFICULTIES.map((level, index) => ({
    id: `${unitId}-l${index + 1}`,
    unitId,
    kind: 'lesson' as const,
    position: index + 1,
    title: LESSON_TITLES[index],
    questionIds: idsByDifficulty[level],
    length: idsByDifficulty[level].length,
    xp: XP_PER_LESSON,
  }))
    // A category with no questions at some level would otherwise contribute an
    // unfinishable node that blocks everything after it.
    .filter((lesson) => lesson.length > 0);

  if (pool.length > 0) {
    lessons.push({
      id: `${unitId}-review`,
      unitId,
      kind: 'review',
      position: lessons.length + 1,
      title: 'Unit review',
      questionIds: pool,
      length: Math.min(REVIEW_LENGTH, pool.length),
      xp: XP_PER_REVIEW,
    });
  }

  return { id: unitId, category: CATEGORY_BY_ID[unitId], position, lessons };
};

/**
 * Built from the question bank at module load. Kept as a factory taking the
 * grouped ids so the derivation stays testable without stubbing the bank.
 */
export const buildPath = (
  idsFor: (unitId: CategoryId) => IdsByDifficulty
): readonly Section[] => {
  let unitPosition = 0;
  return SECTION_PLAN.map((section) => ({
    id: section.id,
    title: section.title,
    blurb: section.blurb,
    units: section.unitIds.map((unitId) => buildUnit(unitId, ++unitPosition, idsFor(unitId))),
  }));
};
