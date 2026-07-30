import { CATEGORY_IDS, DIFFICULTIES, QUESTION_BY_ID, type CategoryId, type Difficulty } from '@/data';

export const PROGRESS_STORAGE_KEY = 'qa-quiz.progress.v1';

/** Runs are kept for the stats screen; older ones are dropped. */
export const MAX_RUNS = 100;
export const MAX_LEADERBOARD_ENTRIES = 20;

export type QuestionStat = {
  /** Times this question has been presented and answered (or timed out). */
  seen: number;
  correct: number;
};

export type RunRecord = {
  /** `${categoryId ?? 'mixed'}:${difficulty ?? 'all'}` plus a timestamp. */
  id: string;
  categoryId: CategoryId | null;
  difficulty: Difficulty | null;
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  /** Epoch milliseconds. */
  finishedAt: number;
};

export type LeaderboardEntry = {
  id: string;
  name: string;
  score: number;
  categoryId: CategoryId | null;
  difficulty: Difficulty | null;
  finishedAt: number;
};

export type Progress = {
  version: 1;
  runs: RunRecord[];
  questionStats: Record<string, QuestionStat>;
  /** Keyed by `quizKey`. */
  bestScores: Record<string, number>;
  leaderboard: LeaderboardEntry[];
  /** `YYYY-MM-DD` in the device's local time zone. */
  lastPlayedDay: string | null;
  currentStreak: number;
  longestStreak: number;
};

export const emptyProgress = (): Progress => ({
  version: 1,
  runs: [],
  questionStats: {},
  bestScores: {},
  leaderboard: [],
  lastPlayedDay: null,
  currentStreak: 0,
  longestStreak: 0,
});

export const quizKey = (categoryId: CategoryId | null, difficulty: Difficulty | null) =>
  `${categoryId ?? 'mixed'}:${difficulty ?? 'all'}`;

export const localDayKey = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const daysBetweenDayKeys = (from: string, to: string) => {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  // Compare at UTC noon so daylight-saving shifts cannot move the boundary.
  const fromMs = Date.UTC(fy, fm - 1, fd, 12);
  const toMs = Date.UTC(ty, tm - 1, td, 12);
  return Math.round((toMs - fromMs) / 86_400_000);
};

/**
 * Guards against a corrupt or partially-written payload: anything unexpected
 * falls back to the empty value for that field rather than throwing.
 */
export const parseProgress = (raw: string | null): Progress => {
  if (!raw) return emptyProgress();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }

  if (typeof parsed !== 'object' || parsed === null) return emptyProgress();
  const candidate = parsed as Partial<Progress>;
  const base = emptyProgress();

  return {
    version: 1,
    runs: Array.isArray(candidate.runs) ? candidate.runs.slice(0, MAX_RUNS) : base.runs,
    questionStats:
      typeof candidate.questionStats === 'object' && candidate.questionStats !== null
        ? candidate.questionStats
        : base.questionStats,
    bestScores:
      typeof candidate.bestScores === 'object' && candidate.bestScores !== null
        ? candidate.bestScores
        : base.bestScores,
    leaderboard: Array.isArray(candidate.leaderboard)
      ? candidate.leaderboard.slice(0, MAX_LEADERBOARD_ENTRIES)
      : base.leaderboard,
    lastPlayedDay:
      typeof candidate.lastPlayedDay === 'string' ? candidate.lastPlayedDay : base.lastPlayedDay,
    currentStreak: typeof candidate.currentStreak === 'number' ? candidate.currentStreak : 0,
    longestStreak: typeof candidate.longestStreak === 'number' ? candidate.longestStreak : 0,
  };
};

export type CompletedRun = {
  categoryId: CategoryId | null;
  difficulty: Difficulty | null;
  score: number;
  maxScore: number;
  /** One entry per question presented, in order. */
  answers: readonly { questionId: string; wasCorrect: boolean }[];
  finishedAt: number;
};

/** Folds a finished run into the stored progress. Pure — safe to unit test. */
export const applyRun = (progress: Progress, run: CompletedRun): Progress => {
  const questionStats = { ...progress.questionStats };
  for (const answer of run.answers) {
    const existing = questionStats[answer.questionId] ?? { seen: 0, correct: 0 };
    questionStats[answer.questionId] = {
      seen: existing.seen + 1,
      correct: existing.correct + (answer.wasCorrect ? 1 : 0),
    };
  }

  const key = quizKey(run.categoryId, run.difficulty);
  const bestScores = {
    ...progress.bestScores,
    [key]: Math.max(progress.bestScores[key] ?? 0, run.score),
  };

  const record: RunRecord = {
    id: `${key}:${run.finishedAt}`,
    categoryId: run.categoryId,
    difficulty: run.difficulty,
    score: run.score,
    maxScore: run.maxScore,
    correct: run.answers.filter((answer) => answer.wasCorrect).length,
    total: run.answers.length,
    finishedAt: run.finishedAt,
  };

  const today = localDayKey(new Date(run.finishedAt));
  let { currentStreak, longestStreak } = progress;
  if (progress.lastPlayedDay === null) {
    currentStreak = 1;
  } else {
    const gap = daysBetweenDayKeys(progress.lastPlayedDay, today);
    if (gap === 0) {
      currentStreak = Math.max(currentStreak, 1);
    } else if (gap === 1) {
      currentStreak += 1;
    } else if (gap > 1) {
      currentStreak = 1;
    }
    // A negative gap means the device clock moved backwards; leave the streak be.
  }
  longestStreak = Math.max(longestStreak, currentStreak);

  return {
    ...progress,
    runs: [record, ...progress.runs].slice(0, MAX_RUNS),
    questionStats,
    bestScores,
    lastPlayedDay: today,
    currentStreak,
    longestStreak,
  };
};

export const applyLeaderboardEntry = (
  progress: Progress,
  entry: Omit<LeaderboardEntry, 'id'>
): Progress => {
  const next: LeaderboardEntry = { ...entry, id: `${entry.finishedAt}:${entry.name}` };
  const leaderboard = [...progress.leaderboard, next]
    .sort((a, b) => b.score - a.score || a.finishedAt - b.finishedAt)
    .slice(0, MAX_LEADERBOARD_ENTRIES);
  return { ...progress, leaderboard };
};

// ---------------------------------------------------------------------------
// Derived views
// ---------------------------------------------------------------------------

export type Accuracy = { seen: number; correct: number; ratio: number | null };

const accuracyOf = (seen: number, correct: number): Accuracy => ({
  seen,
  correct,
  ratio: seen === 0 ? null : correct / seen,
});

export const overallAccuracy = (progress: Progress): Accuracy => {
  let seen = 0;
  let correct = 0;
  for (const stat of Object.values(progress.questionStats)) {
    seen += stat.seen;
    correct += stat.correct;
  }
  return accuracyOf(seen, correct);
};

const accuracyWhere = (progress: Progress, predicate: (questionId: string) => boolean) => {
  let seen = 0;
  let correct = 0;
  for (const [questionId, stat] of Object.entries(progress.questionStats)) {
    if (!predicate(questionId)) continue;
    seen += stat.seen;
    correct += stat.correct;
  }
  return accuracyOf(seen, correct);
};

export const accuracyByCategory = (progress: Progress): Record<CategoryId, Accuracy> =>
  Object.fromEntries(
    CATEGORY_IDS.map((categoryId) => [
      categoryId,
      accuracyWhere(progress, (id) => QUESTION_BY_ID.get(id)?.categoryId === categoryId),
    ])
  ) as Record<CategoryId, Accuracy>;

export const accuracyByDifficulty = (progress: Progress): Record<Difficulty, Accuracy> =>
  Object.fromEntries(
    DIFFICULTIES.map((difficulty) => [
      difficulty,
      accuracyWhere(progress, (id) => QUESTION_BY_ID.get(id)?.difficulty === difficulty),
    ])
  ) as Record<Difficulty, Accuracy>;

/** Questions answered at least twice with the worst hit rate. */
export const mostMissedQuestions = (progress: Progress, limit = 5) =>
  Object.entries(progress.questionStats)
    .map(([questionId, stat]) => ({
      question: QUESTION_BY_ID.get(questionId),
      wrong: stat.seen - stat.correct,
      ...stat,
    }))
    .filter((entry) => entry.question !== undefined && entry.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || a.correct / a.seen - b.correct / b.seen)
    .slice(0, limit);

export const totalQuestionsAnswered = (progress: Progress) => overallAccuracy(progress).seen;

export const bestScoreFor = (
  progress: Progress,
  categoryId: CategoryId | null,
  difficulty: Difficulty | null
) => progress.bestScores[quizKey(categoryId, difficulty)] ?? 0;
