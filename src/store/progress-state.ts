import {
  CATEGORY_IDS,
  DIFFICULTIES,
  LESSONS,
  LESSON_BY_ID,
  MAX_CROWNS,
  QUESTION_BY_ID,
  XP_PERFECT_BONUS,
  type CategoryId,
  type Difficulty,
  type Lesson,
} from '@/data';

export const PROGRESS_STORAGE_KEY = 'qa-quiz.progress.v1';

/** Runs are kept for the stats screen; older ones are dropped. */
export const MAX_RUNS = 100;
export const MAX_LEADERBOARD_ENTRIES = 20;

/** Lives, and how long one takes to come back. */
export const HEARTS_MAX = 5;
export const HEART_REFILL_MS = 30 * 60 * 1000;

export const DAILY_GOAL_OPTIONS = [10, 20, 30, 50] as const;
export const DEFAULT_DAILY_GOAL = 30;

/** XP for one round of the mistakes deck. */
export const XP_PER_PRACTICE = 5;
/** Points-to-XP rate for the timed challenge. */
export const POINTS_PER_XP = 10;

/**
 * Correct answers in practice needed to retire a question from the mistakes
 * deck. Getting it wrong again sends it back to zero.
 */
export const MISTAKE_RETIRE_STRENGTH = 2;
export const MAX_MISTAKES = 60;

/** A year of daily XP is plenty for any view; the rest is dropped on write. */
export const MAX_XP_DAYS = 370;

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

export type CrownRecord = {
  /** 0–MAX_CROWNS. One per completion, then it stops climbing. */
  crowns: number;
  completions: number;
  lastCompletedAt: number;
};

export type MistakeRecord = {
  addedAt: number;
  /** Correct practice answers so far; at MISTAKE_RETIRE_STRENGTH it leaves. */
  strength: number;
};

export type Progress = {
  version: 2;
  runs: RunRecord[];
  questionStats: Record<string, QuestionStat>;
  /** Keyed by `quizKey`. */
  bestScores: Record<string, number>;
  leaderboard: LeaderboardEntry[];
  /** `YYYY-MM-DD` in the device's local time zone. */
  lastPlayedDay: string | null;
  currentStreak: number;
  longestStreak: number;

  /** Lifetime XP. */
  xp: number;
  /** XP earned per local day, `YYYY-MM-DD` keyed. */
  xpByDay: Record<string, number>;
  dailyGoal: number;
  /** Last local day whose XP reached the goal — what the streak counts. */
  lastGoalDay: string | null;

  /** Crowns per lesson node, keyed by `Lesson.id`. */
  lessons: Record<string, CrownRecord>;

  /** Lives at `heartsAt`; the live count also accrues from the clock. */
  hearts: number;
  heartsAt: number;

  /** Questions to drill, keyed by question id. */
  mistakes: Record<string, MistakeRecord>;
};

export const emptyProgress = (): Progress => ({
  version: 2,
  runs: [],
  questionStats: {},
  bestScores: {},
  leaderboard: [],
  lastPlayedDay: null,
  currentStreak: 0,
  longestStreak: 0,
  xp: 0,
  xpByDay: {},
  dailyGoal: DEFAULT_DAILY_GOAL,
  lastGoalDay: null,
  lessons: {},
  hearts: HEARTS_MAX,
  heartsAt: 0,
  mistakes: {},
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

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

const asRecord = <T>(value: unknown, fallback: Record<string, T>): Record<string, T> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, T>)
    : fallback;

const asNumber = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Keeps only the most recent days, so a long-lived install stays small. */
const pruneDays = (xpByDay: Record<string, number>) => {
  const keys = Object.keys(xpByDay);
  if (keys.length <= MAX_XP_DAYS) return xpByDay;
  const kept = keys.sort().slice(-MAX_XP_DAYS);
  return Object.fromEntries(kept.map((key) => [key, xpByDay[key]]));
};

/**
 * Guards against a corrupt or partially-written payload: anything unexpected
 * falls back to the empty value for that field rather than throwing.
 *
 * A version 1 payload (before the path, XP and hearts existed) is migrated
 * rather than discarded — its answer history and leaderboard are still good.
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

  const goalDay =
    typeof candidate.lastGoalDay === 'string'
      ? candidate.lastGoalDay
      : // v1 counted days played rather than goals met, and had no goal day at
        // all. Carrying its last played day over keeps an existing streak alive
        // across the upgrade. A v2 payload with no goal day genuinely has none.
        candidate.version !== 2 && typeof candidate.lastPlayedDay === 'string'
        ? candidate.lastPlayedDay
        : base.lastGoalDay;

  return {
    version: 2,
    runs: Array.isArray(candidate.runs) ? candidate.runs.slice(0, MAX_RUNS) : base.runs,
    questionStats: asRecord(candidate.questionStats, base.questionStats),
    bestScores: asRecord(candidate.bestScores, base.bestScores),
    leaderboard: Array.isArray(candidate.leaderboard)
      ? candidate.leaderboard.slice(0, MAX_LEADERBOARD_ENTRIES)
      : base.leaderboard,
    lastPlayedDay:
      typeof candidate.lastPlayedDay === 'string' ? candidate.lastPlayedDay : base.lastPlayedDay,
    currentStreak: asNumber(candidate.currentStreak, 0),
    longestStreak: asNumber(candidate.longestStreak, 0),
    xp: asNumber(candidate.xp, 0),
    xpByDay: pruneDays(asRecord(candidate.xpByDay, base.xpByDay)),
    dailyGoal: asNumber(candidate.dailyGoal, DEFAULT_DAILY_GOAL),
    lastGoalDay: goalDay,
    lessons: asRecord(candidate.lessons, base.lessons),
    hearts: Math.min(HEARTS_MAX, Math.max(0, asNumber(candidate.hearts, HEARTS_MAX))),
    heartsAt: asNumber(candidate.heartsAt, 0),
    mistakes: asRecord(candidate.mistakes, base.mistakes),
  };
};

// ---------------------------------------------------------------------------
// Hearts
// ---------------------------------------------------------------------------

/** Lives right now: what was banked, plus whatever the clock has given back. */
export const heartsAvailable = (progress: Progress, now: number) => {
  if (progress.hearts >= HEARTS_MAX) return HEARTS_MAX;
  const elapsed = Math.max(0, now - progress.heartsAt);
  return Math.min(HEARTS_MAX, progress.hearts + Math.floor(elapsed / HEART_REFILL_MS));
};

/** Milliseconds until one more heart lands, or null when already full. */
export const msUntilNextHeart = (progress: Progress, now: number) => {
  if (heartsAvailable(progress, now) >= HEARTS_MAX) return null;
  const elapsed = Math.max(0, now - progress.heartsAt);
  return HEART_REFILL_MS - (elapsed % HEART_REFILL_MS);
};

/** Banks an exact heart count and restarts the refill clock from `at`. */
export const setHearts = (progress: Progress, hearts: number, at: number): Progress => ({
  ...progress,
  hearts: Math.min(HEARTS_MAX, Math.max(0, hearts)),
  heartsAt: at,
});

export const refillHearts = (progress: Progress, at: number) =>
  setHearts(progress, HEARTS_MAX, at);

// ---------------------------------------------------------------------------
// XP, the daily goal, and the streak
// ---------------------------------------------------------------------------

export const dailyXp = (progress: Progress, now: number) =>
  progress.xpByDay[localDayKey(new Date(now))] ?? 0;

export const isGoalMet = (progress: Progress, now: number) =>
  dailyXp(progress, now) >= progress.dailyGoal;

/**
 * The streak as the player should see it. A stored streak is only live if the
 * goal was met today or yesterday; older than that and it has lapsed.
 */
export const effectiveStreak = (progress: Progress, now: number) => {
  if (progress.lastGoalDay === null) return 0;
  const gap = daysBetweenDayKeys(progress.lastGoalDay, localDayKey(new Date(now)));
  return gap >= 0 && gap <= 1 ? progress.currentStreak : 0;
};

/**
 * Adds XP for a day and advances the streak if this is the moment the day's
 * goal is reached. Crossing the goal a second time on the same day does
 * nothing, so a long session cannot inflate the streak.
 */
export const awardXp = (progress: Progress, amount: number, at: number): Progress => {
  const day = localDayKey(new Date(at));
  const before = progress.xpByDay[day] ?? 0;
  const after = before + Math.max(0, amount);

  let { currentStreak, longestStreak, lastGoalDay } = progress;

  if (before < progress.dailyGoal && after >= progress.dailyGoal) {
    if (lastGoalDay === null) {
      currentStreak = 1;
    } else {
      const gap = daysBetweenDayKeys(lastGoalDay, day);
      if (gap === 1) currentStreak += 1;
      else if (gap > 1) currentStreak = 1;
      // gap <= 0 means the same day or a clock that moved backwards: hold.
      else currentStreak = Math.max(currentStreak, 1);
    }
    lastGoalDay = day;
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  return {
    ...progress,
    xp: progress.xp + Math.max(0, amount),
    xpByDay: pruneDays({ ...progress.xpByDay, [day]: after }),
    lastPlayedDay: day,
    currentStreak,
    longestStreak,
    lastGoalDay,
  };
};

export const setDailyGoal = (progress: Progress, dailyGoal: number): Progress => ({
  ...progress,
  dailyGoal: Math.max(1, Math.round(dailyGoal)),
});

// ---------------------------------------------------------------------------
// Answer history
// ---------------------------------------------------------------------------

export type AnsweredQuestion = { questionId: string; wasCorrect: boolean };

const foldAnswers = (
  questionStats: Record<string, QuestionStat>,
  answers: readonly AnsweredQuestion[]
) => {
  const next = { ...questionStats };
  for (const answer of answers) {
    const existing = next[answer.questionId] ?? { seen: 0, correct: 0 };
    next[answer.questionId] = {
      seen: existing.seen + 1,
      correct: existing.correct + (answer.wasCorrect ? 1 : 0),
    };
  }
  return next;
};

/** Distinct ids missed at least once, in the order they were first missed. */
const missedIds = (answers: readonly AnsweredQuestion[]) => {
  const missed: string[] = [];
  for (const answer of answers) {
    if (!answer.wasCorrect && !missed.includes(answer.questionId)) missed.push(answer.questionId);
  }
  return missed;
};

/** Adds misses to the deck, dropping the oldest once it is full. */
const addMistakes = (
  mistakes: Record<string, MistakeRecord>,
  ids: readonly string[],
  at: number
) => {
  const next = { ...mistakes };
  for (const id of ids) next[id] = { addedAt: at, strength: 0 };

  const keys = Object.keys(next);
  if (keys.length <= MAX_MISTAKES) return next;

  const kept = keys
    .sort((a, b) => next[b].addedAt - next[a].addedAt)
    .slice(0, MAX_MISTAKES);
  return Object.fromEntries(kept.map((key) => [key, next[key]]));
};

// ---------------------------------------------------------------------------
// Lessons on the path
// ---------------------------------------------------------------------------

export type LessonResult = {
  lessonId: string;
  /** Base XP for the node; the perfect bonus is added here. */
  xp: number;
  /** No wrong answers at all. */
  perfect: boolean;
  /** True when the run ended because the hearts ran out. */
  outOfHearts: boolean;
  /** Lives left when the run ended, or null if the run did not use them. */
  heartsLeft: number | null;
  /** One entry per attempt, in order — retries included. */
  answers: readonly AnsweredQuestion[];
  finishedAt: number;
};

/**
 * Folds a finished lesson into stored progress.
 *
 * A failed run still teaches: the answers count towards the stats and the
 * misses join the practice deck. Only XP and the crown are withheld.
 */
export const applyLessonResult = (progress: Progress, result: LessonResult): Progress => {
  const existing = progress.lessons[result.lessonId];
  const completed = !result.outOfHearts;

  const withHearts =
    result.heartsLeft === null ? progress : setHearts(progress, result.heartsLeft, result.finishedAt);

  const base: Progress = {
    ...withHearts,
    questionStats: foldAnswers(progress.questionStats, result.answers),
    mistakes: addMistakes(progress.mistakes, missedIds(result.answers), result.finishedAt),
    lessons: completed
      ? {
          ...progress.lessons,
          [result.lessonId]: {
            crowns: Math.min(MAX_CROWNS, (existing?.crowns ?? 0) + 1),
            completions: (existing?.completions ?? 0) + 1,
            lastCompletedAt: result.finishedAt,
          },
        }
      : progress.lessons,
  };

  if (!completed) return base;

  return awardXp(base, result.xp + (result.perfect ? XP_PERFECT_BONUS : 0), result.finishedAt);
};

export const crownsFor = (progress: Progress, lessonId: string) =>
  progress.lessons[lessonId]?.crowns ?? 0;

export const isLessonComplete = (progress: Progress, lessonId: string) =>
  crownsFor(progress, lessonId) > 0;

/**
 * A node opens once the one before it has been cleared at least once. The first
 * node on the path is always open.
 */
export const isLessonUnlocked = (progress: Progress, lessonId: string) => {
  const index = LESSONS.findIndex((lesson) => lesson.id === lessonId);
  if (index < 0) return false;
  if (index === 0) return true;
  return isLessonComplete(progress, LESSONS[index - 1].id);
};

/** The furthest-open node the player has not finished — where "Continue" goes. */
export const nextLesson = (progress: Progress): Lesson | null =>
  LESSONS.find((lesson) => !isLessonComplete(progress, lesson.id)) ?? null;

export const totalCrowns = (progress: Progress) =>
  Object.values(progress.lessons).reduce((total, record) => total + record.crowns, 0);

export type UnitProgress = {
  crowns: number;
  maxCrowns: number;
  lessonsComplete: number;
  lessonCount: number;
  /** Every lesson in the unit is at full crowns. */
  isGilded: boolean;
};

export const unitProgress = (progress: Progress, lessons: readonly Lesson[]): UnitProgress => {
  const crowns = lessons.reduce((total, lesson) => total + crownsFor(progress, lesson.id), 0);
  const lessonsComplete = lessons.filter((lesson) => isLessonComplete(progress, lesson.id)).length;
  const maxCrowns = lessons.length * MAX_CROWNS;
  return {
    crowns,
    maxCrowns,
    lessonsComplete,
    lessonCount: lessons.length,
    isGilded: lessons.length > 0 && crowns === maxCrowns,
  };
};

// ---------------------------------------------------------------------------
// The mistakes deck
// ---------------------------------------------------------------------------

/** Weakest first, so a drill opens with what is least secure. */
export const mistakeQuestionIds = (progress: Progress) =>
  Object.entries(progress.mistakes)
    .filter(([questionId]) => QUESTION_BY_ID.has(questionId))
    .sort(([, a], [, b]) => a.strength - b.strength || a.addedAt - b.addedAt)
    .map(([questionId]) => questionId);

export type PracticeResult = {
  answers: readonly AnsweredQuestion[];
  /** No wrong answers — earns a heart back. */
  perfect: boolean;
  finishedAt: number;
};

/**
 * Folds a practice round in. A question leaves the deck once it has been
 * answered correctly `MISTAKE_RETIRE_STRENGTH` times; missing it again resets
 * that count. A clean round also hands back one heart.
 */
export const applyPracticeResult = (progress: Progress, result: PracticeResult): Progress => {
  const mistakes = { ...progress.mistakes };

  for (const answer of result.answers) {
    const record = mistakes[answer.questionId];
    if (!record) continue;

    if (!answer.wasCorrect) {
      mistakes[answer.questionId] = { ...record, strength: 0 };
      continue;
    }

    const strength = record.strength + 1;
    if (strength >= MISTAKE_RETIRE_STRENGTH) delete mistakes[answer.questionId];
    else mistakes[answer.questionId] = { ...record, strength };
  }

  const rewarded =
    result.perfect && progress.hearts < HEARTS_MAX
      ? setHearts(
          progress,
          heartsAvailable(progress, result.finishedAt) + 1,
          result.finishedAt
        )
      : progress;

  return awardXp(
    {
      ...rewarded,
      questionStats: foldAnswers(progress.questionStats, result.answers),
      mistakes,
    },
    XP_PER_PRACTICE,
    result.finishedAt
  );
};

// ---------------------------------------------------------------------------
// The timed challenge
// ---------------------------------------------------------------------------

export type CompletedRun = {
  categoryId: CategoryId | null;
  difficulty: Difficulty | null;
  score: number;
  maxScore: number;
  /** One entry per question presented, in order. */
  answers: readonly AnsweredQuestion[];
  finishedAt: number;
};

/** Folds a finished timed run into the stored progress. Pure — safe to unit test. */
export const applyRun = (progress: Progress, run: CompletedRun): Progress => {
  const key = quizKey(run.categoryId, run.difficulty);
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

  return awardXp(
    {
      ...progress,
      runs: [record, ...progress.runs].slice(0, MAX_RUNS),
      questionStats: foldAnswers(progress.questionStats, run.answers),
      mistakes: addMistakes(progress.mistakes, missedIds(run.answers), run.finishedAt),
      bestScores: {
        ...progress.bestScores,
        [key]: Math.max(progress.bestScores[key] ?? 0, run.score),
      },
    },
    Math.round(run.score / POINTS_PER_XP),
    run.finishedAt
  );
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

/** Lessons cleared across the whole path, for the profile screen. */
export const lessonsCompleted = (progress: Progress) =>
  LESSONS.filter((lesson) => isLessonComplete(progress, lesson.id)).length;

export const lessonById = (lessonId: string) => LESSON_BY_ID.get(lessonId);
