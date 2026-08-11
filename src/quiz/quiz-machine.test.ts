import { POINTS_BY_DIFFICULTY, SECONDS_BY_DIFFICULTY, type Question } from '@/data';
import {
  correctCount,
  createQuizState,
  currentQuestion,
  heartsSpent,
  isPerfect,
  LESSON_CONFIG,
  maxScore,
  missedQuestionIds,
  PRACTICE_CONFIG,
  progressRatio,
  quizReducer,
  TIMED_CONFIG,
  type QuizState,
} from './quiz-machine';

const makeQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 'test-1',
  categoryId: 'smoke',
  difficulty: 'easy',
  prompt: 'Prompt?',
  choices: ['A', 'B', 'C', 'D'],
  answer: 1,
  explanation: 'Because.',
  ...overrides,
});

const twoQuestions: Question[] = [
  makeQuestion({ id: 'q1', answer: 1, difficulty: 'easy' }),
  makeQuestion({ id: 'q2', answer: 3, difficulty: 'hard' }),
];

describe('createQuizState', () => {
  it('starts on the first question with the matching time budget', () => {
    const state = createQuizState(twoQuestions);
    expect(state.index).toBe(0);
    expect(state.score).toBe(0);
    expect(state.status).toBe('active');
    expect(state.revealed).toBe(false);
    expect(state.secondsLeft).toBe(SECONDS_BY_DIFFICULTY.easy);
  });

  it('is immediately finished with no questions', () => {
    const state = createQuizState([]);
    expect(state.status).toBe('finished');
    expect(currentQuestion(state)).toBeUndefined();
  });
});

describe('answering', () => {
  it('awards points for a correct answer and reveals', () => {
    const state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 1 });

    expect(state.revealed).toBe(true);
    expect(state.timedOut).toBe(false);
    expect(state.score).toBe(POINTS_BY_DIFFICULTY.easy);
    expect(state.answers).toHaveLength(1);
    expect(state.answers[0]).toMatchObject({ questionId: 'q1', wasCorrect: true, choice: 1 });
  });

  it('awards nothing for a wrong answer but still records it', () => {
    const state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 0 });

    expect(state.revealed).toBe(true);
    expect(state.score).toBe(0);
    expect(state.answers[0]).toMatchObject({ wasCorrect: false, choice: 0, pointsEarned: 0 });
  });

  it('scores hard questions higher than easy ones', () => {
    let state = createQuizState(twoQuestions);
    state = quizReducer(state, { type: 'answer', choice: 1 }); // easy, correct
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 }); // hard, correct

    expect(state.score).toBe(POINTS_BY_DIFFICULTY.easy + POINTS_BY_DIFFICULTY.hard);
  });

  it('ignores a second answer for the same question', () => {
    let state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 1 });
    const afterFirst = state;
    state = quizReducer(state, { type: 'answer', choice: 0 });

    expect(state).toBe(afterFirst);
    expect(state.answers).toHaveLength(1);
    expect(state.score).toBe(POINTS_BY_DIFFICULTY.easy);
  });
});

describe('timeout', () => {
  it('records a miss with no selected choice', () => {
    const state = quizReducer(createQuizState(twoQuestions), { type: 'timeout' });

    expect(state.revealed).toBe(true);
    expect(state.timedOut).toBe(true);
    expect(state.selected).toBeNull();
    expect(state.score).toBe(0);
    expect(state.answers[0]).toMatchObject({ questionId: 'q1', wasCorrect: false, choice: null });
  });

  it('cannot overwrite an answer that already landed', () => {
    let state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 1 });
    state = quizReducer(state, { type: 'timeout' });

    expect(state.timedOut).toBe(false);
    expect(state.score).toBe(POINTS_BY_DIFFICULTY.easy);
    expect(state.answers).toHaveLength(1);
  });
});

describe('tick', () => {
  it('counts down one second at a time', () => {
    let state = createQuizState(twoQuestions);
    state = quizReducer(state, { type: 'tick' });
    expect(state.secondsLeft).toBe(SECONDS_BY_DIFFICULTY.easy - 1);
  });

  it('never goes below zero', () => {
    let state: QuizState = { ...createQuizState(twoQuestions), secondsLeft: 0 };
    state = quizReducer(state, { type: 'tick' });
    expect(state.secondsLeft).toBe(0);
  });

  it('stops counting once the answer is revealed', () => {
    let state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 1 });
    const before = state.secondsLeft;
    state = quizReducer(state, { type: 'tick' });
    expect(state.secondsLeft).toBe(before);
  });
});

describe('advancing', () => {
  it('does nothing until the current answer is revealed', () => {
    const state = createQuizState(twoQuestions);
    expect(quizReducer(state, { type: 'next' })).toBe(state);
  });

  it('resets the per-question state and applies the next time budget', () => {
    let state = quizReducer(createQuizState(twoQuestions), { type: 'answer', choice: 1 });
    state = quizReducer(state, { type: 'next' });

    expect(state.index).toBe(1);
    expect(state.revealed).toBe(false);
    expect(state.selected).toBeNull();
    expect(state.timedOut).toBe(false);
    expect(state.secondsLeft).toBe(SECONDS_BY_DIFFICULTY.hard);
  });

  it('finishes after the last question', () => {
    let state = createQuizState(twoQuestions);
    state = quizReducer(state, { type: 'answer', choice: 1 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });

    expect(state.status).toBe('finished');
    expect(state.answers).toHaveLength(2);
    expect(correctCount(state)).toBe(1);
  });
});

describe('maxScore', () => {
  it('totals the points available across the run', () => {
    const state = createQuizState(twoQuestions);
    expect(maxScore(state)).toBe(POINTS_BY_DIFFICULTY.easy + POINTS_BY_DIFFICULTY.hard);
  });

  it('is never exceeded by the achieved score', () => {
    let state = createQuizState(twoQuestions);
    state = quizReducer(state, { type: 'answer', choice: 1 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 });

    expect(state.score).toBeLessThanOrEqual(maxScore(state));
  });
});

describe('lesson mode', () => {
  const lessonConfig = { ...LESSON_CONFIG, hearts: 2 };
  const start = () => createQuizState(twoQuestions, lessonConfig);

  it('runs without a clock', () => {
    const state = start();
    expect(state.secondsLeft).toBeNull();
    expect(quizReducer(state, { type: 'tick' })).toBe(state);
  });

  it('opens with the hearts it was given', () => {
    expect(start().heartsLeft).toBe(2);
  });

  it('spends a heart on a wrong answer and keeps it on a right one', () => {
    expect(quizReducer(start(), { type: 'answer', choice: 1 }).heartsLeft).toBe(2);
    expect(quizReducer(start(), { type: 'answer', choice: 0 }).heartsLeft).toBe(1);
  });

  it('never spends past zero', () => {
    let state: QuizState = { ...start(), heartsLeft: 0 };
    state = quizReducer(state, { type: 'answer', choice: 0 });
    expect(state.heartsLeft).toBe(0);
  });

  it('fails the run once the hearts are gone', () => {
    let state = createQuizState(twoQuestions, { ...lessonConfig, hearts: 1 });
    state = quizReducer(state, { type: 'answer', choice: 0 });
    expect(state.heartsLeft).toBe(0);
    // Still on the reveal, so the explanation can be read before the run ends.
    expect(state.status).toBe('active');

    state = quizReducer(state, { type: 'next' });
    expect(state.status).toBe('failed');
  });

  it('sends a missed question to the back of the queue', () => {
    let state = start();
    state = quizReducer(state, { type: 'answer', choice: 0 }); // q1 wrong
    state = quizReducer(state, { type: 'next' });

    expect(state.questions.map((question) => question.id)).toEqual(['q1', 'q2', 'q1']);
    expect(state.planned).toHaveLength(2);
    expect(currentQuestion(state)?.id).toBe('q2');
  });

  it('re-asks a question only once, however often it is missed', () => {
    // Hearts to spare, so the run ends by running out of questions rather than
    // by running out of lives.
    let state = createQuizState(twoQuestions, { ...lessonConfig, hearts: 5 });
    state = quizReducer(state, { type: 'answer', choice: 0 }); // q1 wrong
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 }); // q2 right
    state = quizReducer(state, { type: 'next' });

    expect(currentQuestion(state)?.id).toBe('q1');
    state = quizReducer(state, { type: 'answer', choice: 0 }); // q1 wrong again
    state = quizReducer(state, { type: 'next' });

    expect(state.status).toBe('finished');
    expect(state.questions).toHaveLength(3);
  });

  it('marks the second look as a retry and pays nothing for it', () => {
    let state = start();
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 });
    state = quizReducer(state, { type: 'next' });
    const scoreBefore = state.score;
    state = quizReducer(state, { type: 'answer', choice: 1 }); // q1, right this time

    expect(state.answers.at(-1)).toMatchObject({ questionId: 'q1', isRetry: true, pointsEarned: 0 });
    expect(state.score).toBe(scoreBefore);
    expect(state.score).toBeLessThanOrEqual(maxScore(state));
  });

  it('does not re-queue when the config says not to', () => {
    let state = createQuizState(twoQuestions, TIMED_CONFIG);
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });
    expect(state.questions).toHaveLength(2);
  });
});

describe('progressRatio', () => {
  it('starts at zero and only moves for a question actually cleared', () => {
    let state = createQuizState(twoQuestions, { ...LESSON_CONFIG, hearts: 5 });
    expect(progressRatio(state)).toBe(0);

    state = quizReducer(state, { type: 'answer', choice: 0 }); // wrong
    expect(progressRatio(state)).toBe(0);

    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 }); // right
    expect(progressRatio(state)).toBe(0.5);
  });

  it('counts a cleared question once, even on a second look', () => {
    let state = createQuizState([twoQuestions[0]], { ...LESSON_CONFIG, hearts: 5 });
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 1 });
    expect(progressRatio(state)).toBe(1);

    expect(state.cleared).toEqual(['q1']);
  });

  it('is zero rather than NaN for an empty run', () => {
    expect(progressRatio(createQuizState([]))).toBe(0);
  });
});

describe('run summaries', () => {
  it('lists the distinct questions missed', () => {
    let state = createQuizState(twoQuestions, { ...LESSON_CONFIG, hearts: 5 });
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 0 }); // q2 wrong too
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 0 }); // q1 again, wrong

    expect(missedQuestionIds(state)).toEqual(['q1', 'q2']);
  });

  it('calls a clean run perfect', () => {
    let state = createQuizState(twoQuestions, PRACTICE_CONFIG);
    state = quizReducer(state, { type: 'answer', choice: 1 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 });
    expect(isPerfect(state)).toBe(true);
  });

  it('does not call a run with a miss perfect, even once corrected', () => {
    let state = createQuizState(twoQuestions, PRACTICE_CONFIG);
    state = quizReducer(state, { type: 'answer', choice: 0 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 3 });
    state = quizReducer(state, { type: 'next' });
    state = quizReducer(state, { type: 'answer', choice: 1 });
    expect(isPerfect(state)).toBe(false);
  });

  it('does not call an untouched run perfect', () => {
    expect(isPerfect(createQuizState(twoQuestions))).toBe(false);
  });

  it('reports hearts spent, and nothing for a run without them', () => {
    let state = createQuizState(twoQuestions, { ...LESSON_CONFIG, hearts: 3 });
    state = quizReducer(state, { type: 'answer', choice: 0 });
    expect(heartsSpent(state)).toBe(1);

    expect(heartsSpent(createQuizState(twoQuestions, PRACTICE_CONFIG))).toBe(0);
  });
});
