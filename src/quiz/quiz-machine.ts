import { POINTS_BY_DIFFICULTY, SECONDS_BY_DIFFICULTY, type Question } from '@/data';

export type AnswerRecord = {
  questionId: string;
  /** Index the player chose, or null when the timer expired first. */
  choice: number | null;
  wasCorrect: boolean;
  pointsEarned: number;
};

export type QuizState = {
  questions: readonly Question[];
  /** Index into `questions`. Equals `questions.length` once finished. */
  index: number;
  score: number;
  /** The choice under review, or null while the question is unanswered. */
  selected: number | null;
  /** True once the correct answer and explanation are on screen. */
  revealed: boolean;
  /** True when the reveal was caused by the timer rather than a tap. */
  timedOut: boolean;
  secondsLeft: number;
  answers: AnswerRecord[];
  status: 'active' | 'finished';
};

export type QuizAction =
  | { type: 'answer'; choice: number }
  | { type: 'timeout' }
  | { type: 'tick' }
  | { type: 'next' };

export const createQuizState = (questions: readonly Question[]): QuizState => ({
  questions,
  index: 0,
  score: 0,
  selected: null,
  revealed: false,
  timedOut: false,
  secondsLeft: questions.length > 0 ? SECONDS_BY_DIFFICULTY[questions[0].difficulty] : 0,
  answers: [],
  status: questions.length > 0 ? 'active' : 'finished',
});

export const currentQuestion = (state: QuizState): Question | undefined =>
  state.questions[state.index];

export const maxScore = (state: QuizState) =>
  state.questions.reduce((total, question) => total + POINTS_BY_DIFFICULTY[question.difficulty], 0);

export const correctCount = (state: QuizState) =>
  state.answers.filter((answer) => answer.wasCorrect).length;

const reveal = (state: QuizState, choice: number | null): QuizState => {
  const question = currentQuestion(state);
  // Ignore a second reveal for the same question — a tap racing the timer.
  if (!question || state.revealed) return state;

  const wasCorrect = choice !== null && choice === question.answer;
  const pointsEarned = wasCorrect ? POINTS_BY_DIFFICULTY[question.difficulty] : 0;

  return {
    ...state,
    selected: choice,
    revealed: true,
    timedOut: choice === null,
    score: state.score + pointsEarned,
    answers: [
      ...state.answers,
      { questionId: question.id, choice, wasCorrect, pointsEarned },
    ],
  };
};

export const quizReducer = (state: QuizState, action: QuizAction): QuizState => {
  switch (action.type) {
    case 'answer':
      return reveal(state, action.choice);

    case 'timeout':
      return reveal(state, null);

    case 'tick': {
      if (state.revealed || state.status === 'finished') return state;
      return { ...state, secondsLeft: Math.max(0, state.secondsLeft - 1) };
    }

    case 'next': {
      if (!state.revealed) return state;
      const nextIndex = state.index + 1;
      const nextQuestion = state.questions[nextIndex];

      if (!nextQuestion) {
        return { ...state, index: nextIndex, status: 'finished', selected: null, revealed: false };
      }

      return {
        ...state,
        index: nextIndex,
        selected: null,
        revealed: false,
        timedOut: false,
        secondsLeft: SECONDS_BY_DIFFICULTY[nextQuestion.difficulty],
      };
    }

    default:
      return state;
  }
};
