import {
  ALL_QUESTIONS,
  buildQuizQuestions,
  CATEGORIES,
  CATEGORY_IDS,
  countFor,
  DIFFICULTIES,
  maxScoreFor,
  MIXED_QUIZ_LENGTH,
  POINTS_BY_DIFFICULTY,
  questionsFor,
  shuffle,
} from './index';

describe('question bank integrity', () => {
  it('gives every question a unique id', () => {
    const ids = ALL_QUESTIONS.map((question) => question.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every question exactly four choices', () => {
    for (const question of ALL_QUESTIONS) {
      expect(question.choices).toHaveLength(4);
    }
  });

  it('keeps every answer index in range', () => {
    for (const question of ALL_QUESTIONS) {
      expect(question.answer).toBeGreaterThanOrEqual(0);
      expect(question.answer).toBeLessThan(question.choices.length);
    }
  });

  it('never repeats a choice within a question', () => {
    for (const question of ALL_QUESTIONS) {
      expect(new Set(question.choices).size).toBe(question.choices.length);
    }
  });

  it('gives every question a non-trivial explanation', () => {
    for (const question of ALL_QUESTIONS) {
      expect(question.explanation.length).toBeGreaterThan(40);
    }
  });

  it('declares a category that exists', () => {
    for (const question of ALL_QUESTIONS) {
      expect(CATEGORY_IDS).toContain(question.categoryId);
    }
  });

  it('files every question under the category whose file it lives in', () => {
    // Guards against a copy-paste leaving the wrong categoryId on a question.
    for (const question of ALL_QUESTIONS) {
      expect(question.id.startsWith(question.categoryId)).toBe(true);
    }
  });

  it('covers all three difficulties in every category', () => {
    for (const category of CATEGORIES) {
      for (const difficulty of DIFFICULTIES) {
        expect(countFor(category.id, difficulty)).toBeGreaterThan(0);
      }
    }
  });

  it('has enough questions for a full mixed quiz at every tier', () => {
    const perTier = Math.floor(MIXED_QUIZ_LENGTH / DIFFICULTIES.length);
    for (const difficulty of DIFFICULTIES) {
      const available = ALL_QUESTIONS.filter((q) => q.difficulty === difficulty).length;
      expect(available).toBeGreaterThanOrEqual(perTier);
    }
  });
});

describe('shuffle', () => {
  it('preserves the original array', () => {
    const source = [1, 2, 3, 4, 5];
    shuffle(source);
    expect(source).toEqual([1, 2, 3, 4, 5]);
  });

  it('preserves every element', () => {
    const source = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffle(source).sort((a, b) => a - b)).toEqual(source);
  });

  it('handles empty and single-element input', () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(['only'])).toEqual(['only']);
  });
});

describe('buildQuizQuestions', () => {
  it('returns exactly the questions for a category and difficulty', () => {
    const built = buildQuizQuestions('smoke', 'easy');
    expect(built).toHaveLength(countFor('smoke', 'easy'));
    for (const question of built) {
      expect(question.categoryId).toBe('smoke');
      expect(question.difficulty).toBe('easy');
    }
  });

  it('ramps easy to hard when a category is chosen with no difficulty', () => {
    const built = buildQuizQuestions('regression', null);
    expect(built).toHaveLength(countFor('regression'));

    const order = built.map((question) => DIFFICULTIES.indexOf(question.difficulty));
    const sorted = [...order].sort((a, b) => a - b);
    expect(order).toEqual(sorted);
  });

  it('draws from many categories for the mixed quiz', () => {
    const built = buildQuizQuestions(null, null);
    expect(built.length).toBeGreaterThan(0);
    expect(built.length).toBeLessThanOrEqual(MIXED_QUIZ_LENGTH);
    expect(new Set(built.map((question) => question.categoryId)).size).toBeGreaterThan(1);
  });

  it('caps a difficulty-only quiz at the mixed length', () => {
    const built = buildQuizQuestions(null, 'hard');
    expect(built).toHaveLength(MIXED_QUIZ_LENGTH);
    for (const question of built) {
      expect(question.difficulty).toBe('hard');
    }
  });

  it('never repeats a question within one run', () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const built = buildQuizQuestions(null, null);
      const ids = built.map((question) => question.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('maxScoreFor', () => {
  it('sums the per-difficulty point values', () => {
    const questions = questionsFor('api', 'hard');
    expect(maxScoreFor(questions)).toBe(questions.length * POINTS_BY_DIFFICULTY.hard);
  });

  it('is zero for an empty run', () => {
    expect(maxScoreFor([])).toBe(0);
  });
});
