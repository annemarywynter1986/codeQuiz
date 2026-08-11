import {
  ALL_QUESTIONS,
  buildLessonQuestions,
  CATEGORY_IDS,
  DIFFICULTIES,
  LESSON_BY_ID,
  LESSONS,
  lessonPosition,
  MAX_CROWNS,
  REVIEW_LENGTH,
  SECTIONS,
  TOTAL_CROWNS,
  UNIT_BY_ID,
  UNITS,
  XP_PER_LESSON,
  XP_PER_REVIEW,
} from '.';

describe('the path structure', () => {
  it('covers every category exactly once', () => {
    expect(UNITS.map((unit) => unit.id).sort()).toEqual([...CATEGORY_IDS].sort());
  });

  it('numbers units consecutively across sections', () => {
    expect(UNITS.map((unit) => unit.position)).toEqual(
      UNITS.map((_, index) => index + 1)
    );
  });

  it('gives every unit one lesson per level plus a review', () => {
    for (const unit of UNITS) {
      expect(unit.lessons).toHaveLength(DIFFICULTIES.length + 1);
      expect(unit.lessons.at(-1)!.kind).toBe('review');
      expect(unit.lessons.slice(0, -1).every((lesson) => lesson.kind === 'lesson')).toBe(true);
    }
  });

  it('ramps a unit easy to hard across its lessons', () => {
    for (const unit of UNITS) {
      const levels = unit.lessons
        .filter((lesson) => lesson.kind === 'lesson')
        .map((lesson) => lesson.questionIds.map((id) => byId(id).difficulty));

      // Each lesson draws from a single level, in the canonical order.
      levels.forEach((lessonLevels, index) => {
        expect(new Set(lessonLevels)).toEqual(new Set([DIFFICULTIES[index]]));
      });
    }
  });

  it('gives a unit review the whole unit to draw from', () => {
    for (const unit of UNITS) {
      const review = unit.lessons.at(-1)!;
      const unitQuestions = ALL_QUESTIONS.filter((question) => question.categoryId === unit.id);

      expect(review.questionIds).toHaveLength(unitQuestions.length);
      expect(review.length).toBe(Math.min(REVIEW_LENGTH, unitQuestions.length));
    }
  });

  it('gives every lesson a unique id and a reverse lookup', () => {
    const ids = LESSONS.map((lesson) => lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const lesson of LESSONS) expect(LESSON_BY_ID.get(lesson.id)).toBe(lesson);
  });

  it('never leaves an empty lesson on the path', () => {
    for (const lesson of LESSONS) {
      expect(lesson.questionIds.length).toBeGreaterThan(0);
      expect(lesson.length).toBeGreaterThan(0);
    }
  });

  it('uses only real question ids', () => {
    for (const lesson of LESSONS) {
      for (const id of lesson.questionIds) expect(byId(id)).toBeDefined();
    }
  });

  it('keeps every question in a lesson to its own unit', () => {
    for (const lesson of LESSONS) {
      for (const id of lesson.questionIds) expect(byId(id).categoryId).toBe(lesson.unitId);
    }
  });

  it('reaches every question in the bank', () => {
    const reachable = new Set(LESSONS.flatMap((lesson) => lesson.questionIds));
    expect(reachable.size).toBe(ALL_QUESTIONS.length);
  });

  it('pays more for a review than for a plain lesson', () => {
    for (const lesson of LESSONS) {
      expect(lesson.xp).toBe(lesson.kind === 'review' ? XP_PER_REVIEW : XP_PER_LESSON);
    }
    expect(XP_PER_REVIEW).toBeGreaterThan(XP_PER_LESSON);
  });

  it('orders the flat lesson list to match the sections', () => {
    const fromSections = SECTIONS.flatMap((section) =>
      section.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id))
    );
    expect(LESSONS.map((lesson) => lesson.id)).toEqual(fromSections);
  });

  it('locates a lesson by id and rejects one that does not exist', () => {
    expect(lessonPosition(LESSONS[0].id)).toBe(0);
    expect(lessonPosition(LESSONS.at(-1)!.id)).toBe(LESSONS.length - 1);
    expect(lessonPosition('nope')).toBe(-1);
  });

  it('totals the crowns on offer', () => {
    expect(TOTAL_CROWNS).toBe(LESSONS.length * MAX_CROWNS);
  });

  it('indexes units by id', () => {
    for (const unit of UNITS) expect(UNIT_BY_ID[unit.id]).toBe(unit);
  });
});

describe('buildLessonQuestions', () => {
  it('asks a plain lesson its whole pool', () => {
    const lesson = UNITS[0].lessons[0];
    const drawn = buildLessonQuestions(lesson);

    expect(drawn).toHaveLength(lesson.length);
    expect(drawn.map((question) => question.id).sort()).toEqual([...lesson.questionIds].sort());
  });

  it('samples a review down to its length', () => {
    const review = UNITS[0].lessons.at(-1)!;
    const drawn = buildLessonQuestions(review);

    expect(drawn).toHaveLength(review.length);
    expect(new Set(drawn.map((question) => question.id)).size).toBe(review.length);
    for (const question of drawn) expect(review.questionIds).toContain(question.id);
  });

  it('ramps a review from easy to hard', () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const drawn = buildLessonQuestions(UNITS[0].lessons.at(-1)!);
      const ranks = drawn.map((question) => DIFFICULTIES.indexOf(question.difficulty));
      expect([...ranks]).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it('draws a fresh order each time', () => {
    const lesson = UNITS[0].lessons.at(-1)!;
    const orders = new Set(
      Array.from({ length: 30 }, () =>
        buildLessonQuestions(lesson)
          .map((question) => question.id)
          .join(',')
      )
    );
    // A 5-from-9 draw has plenty of distinct outcomes; one would mean no shuffle.
    expect(orders.size).toBeGreaterThan(1);
  });
});

const byId = (id: string) => ALL_QUESTIONS.find((question) => question.id === id)!;
