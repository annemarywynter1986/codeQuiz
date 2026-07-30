import { POINTS_BY_DIFFICULTY, SECONDS_BY_DIFFICULTY, type Question } from '@/data';
import {
  correctCount,
  createQuizState,
  currentQuestion,
  maxScore,
  quizReducer,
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
