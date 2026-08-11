import { POINTS_BY_DIFFICULTY, SECONDS_BY_DIFFICULTY, type Question } from '@/data';

/**
 * How a run behaves. Lessons on the path are untimed and cost hearts; the timed
 * challenge is the opposite; practice is gentle on both counts.
 */
export type QuizConfig = {
  /** Per-question countdown. Off for lessons — no clock, no pressure. */
  timed: boolean;
  /** Lives this run starts with, or null when a miss costs nothing. */
  hearts: number | null;
  /** Ask a missed question again later in the same run. */
  requeueMistakes: boolean;
};

export const TIMED_CONFIG: QuizConfig = { timed: true, hearts: null, requeueMistakes: false };

/** `hearts` is replaced with the player's real remaining lives at launch. */
export const LESSON_CONFIG: QuizConfig = { timed: false, hearts: 5, requeueMistakes: true };

/** Practice never costs a heart, so a weak spot is always safe to drill. */
export const PRACTICE_CONFIG: QuizConfig = { timed: false, hearts: null, requeueMistakes: true };

export type AnswerRecord = {
  questionId: string;
  /** Index the player chose, or null when the timer expired first. */
  choice: number | null;
  wasCorrect: boolean;
  pointsEarned: number;
  /** True when this was a second look at a question missed earlier in the run. */
  isRetry: boolean;
};

export type QuizState = {
  config: QuizConfig;
  /**
   * The questions the run set out to ask. Fixed at creation, so the score
   * ceiling and the progress denominator do not move when a miss is re-queued.
   */
  planned: readonly Question[];
  /** The live queue. Grows past `planned` as missed questions come back. */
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
  /** Null on an untimed run. */
  secondsLeft: number | null;
  /** Lives remaining, or null when the run does not use them. */
  heartsLeft: number | null;
  answers: AnswerRecord[];
  /** Ids already sent to the back of the queue once — a miss returns only once. */
  requeued: readonly string[];
  /** Distinct ids answered correctly. Drives the progress bar. */
  cleared: readonly string[];
  status: 'active' | 'finished' | 'failed';
};

export type QuizAction =
  | { type: 'answer'; choice: number }
  | { type: 'timeout' }
  | { type: 'tick' }
  | { type: 'next' };

const secondsFor = (config: QuizConfig, question: Question | undefined) =>
  config.timed && question ? SECONDS_BY_DIFFICULTY[question.difficulty] : null;

export const createQuizState = (
  questions: readonly Question[],
  config: QuizConfig = TIMED_CONFIG
): QuizState => ({
  config,
  planned: questions,
  questions,
  index: 0,
  score: 0,
  selected: null,
  revealed: false,
  timedOut: false,
  secondsLeft: secondsFor(config, questions[0]),
  heartsLeft: config.hearts,
  answers: [],
  requeued: [],
  cleared: [],
  status: questions.length > 0 ? 'active' : 'finished',
});

export const currentQuestion = (state: QuizState): Question | undefined =>
  state.questions[state.index];

export const maxScore = (state: QuizState) =>
  state.planned.reduce((total, question) => total + POINTS_BY_DIFFICULTY[question.difficulty], 0);

export const correctCount = (state: QuizState) =>
  state.answers.filter((answer) => answer.wasCorrect).length;

/** Distinct questions missed at least once, in the order they were first missed. */
export const missedQuestionIds = (state: QuizState): string[] => {
  const missed: string[] = [];
  for (const answer of state.answers) {
    if (!answer.wasCorrect && !missed.includes(answer.questionId)) missed.push(answer.questionId);
  }
  return missed;
};

/** True when every question was answered right on the first look. */
export const isPerfect = (state: QuizState) =>
  state.answers.length > 0 && state.answers.every((answer) => answer.wasCorrect);

/**
 * How far through the run the player is, as 0–1.
 *
 * Counts distinct questions cleared rather than questions seen, so the bar
 * stalls on a miss and only moves once that question has actually been got
 * right — the same feedback Duolingo gives.
 */
export const progressRatio = (state: QuizState) =>
  state.planned.length === 0 ? 0 : state.cleared.length / state.planned.length;

export const heartsSpent = (state: QuizState) =>
  state.config.hearts === null || state.heartsLeft === null
    ? 0
    : state.config.hearts - state.heartsLeft;

const reveal = (state: QuizState, choice: number | null): QuizState => {
  const question = currentQuestion(state);
  // Ignore a second reveal for the same question — a tap racing the timer.
  if (!question || state.revealed) return state;

  const wasCorrect = choice !== null && choice === question.answer;
  const isRetry = state.answers.some((answer) => answer.questionId === question.id);
  // A retry pays nothing: the answer is already on screen from the first look,
  // so scoring it again would let the total exceed the run's ceiling.
  const pointsEarned = wasCorrect && !isRetry ? POINTS_BY_DIFFICULTY[question.difficulty] : 0;

  return {
    ...state,
    selected: choice,
    revealed: true,
    timedOut: choice === null,
    score: state.score + pointsEarned,
    heartsLeft:
      state.heartsLeft === null || wasCorrect ? state.heartsLeft : Math.max(0, state.heartsLeft - 1),
    cleared:
      wasCorrect && !state.cleared.includes(question.id)
        ? [...state.cleared, question.id]
        : state.cleared,
    answers: [
      ...state.answers,
      { questionId: question.id, choice, wasCorrect, pointsEarned, isRetry },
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
      if (state.revealed || state.status !== 'active' || state.secondsLeft === null) return state;
      return { ...state, secondsLeft: Math.max(0, state.secondsLeft - 1) };
    }

    case 'next': {
      if (!state.revealed) return state;

      // Out of lives: the run ends here, whatever is left in the queue.
      if (state.heartsLeft === 0) {
        return { ...state, status: 'failed', selected: null, revealed: false };
      }

      const last = state.answers.at(-1);
      const question = currentQuestion(state);
      const shouldRequeue =
        state.config.requeueMistakes &&
        last !== undefined &&
        !last.wasCorrect &&
        question !== undefined &&
        !state.requeued.includes(question.id);

      const questions = shouldRequeue ? [...state.questions, question] : state.questions;
      const requeued = shouldRequeue ? [...state.requeued, question.id] : state.requeued;

      const nextIndex = state.index + 1;
      const nextQuestion = questions[nextIndex];

      if (!nextQuestion) {
        return {
          ...state,
          questions,
          requeued,
          index: nextIndex,
          status: 'finished',
          selected: null,
          revealed: false,
          secondsLeft: null,
        };
      }

      return {
        ...state,
        questions,
        requeued,
        index: nextIndex,
        selected: null,
        revealed: false,
        timedOut: false,
        secondsLeft: secondsFor(state.config, nextQuestion),
      };
    }

    default:
      return state;
  }
};
