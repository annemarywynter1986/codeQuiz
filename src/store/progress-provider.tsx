import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { CategoryId, Difficulty } from '@/data';
import {
  applyLeaderboardEntry,
  applyLessonResult,
  applyPracticeResult,
  applyRun,
  crownsFor,
  effectiveStreak,
  emptyProgress,
  isGoalMet,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  refillHearts,
  setDailyGoal,
  XP_PER_PRACTICE,
  type AnsweredQuestion,
  type CompletedRun,
  type LessonResult,
  type PracticeResult,
  type Progress,
} from './progress-state';

/**
 * What the celebration screen needs to show. Held in memory rather than
 * recomputed, because half of it (the crown you just earned, whether this run
 * is what met today's goal) is only knowable by diffing across the write.
 */
export type LessonOutcome = {
  lessonId: string;
  xpAwarded: number;
  crownsBefore: number;
  crownsAfter: number;
  perfect: boolean;
  outOfHearts: boolean;
  heartsLeft: number | null;
  answers: readonly AnsweredQuestion[];
  finishedAt: number;
  /** True when this run is what carried the day over the goal. */
  metGoal: boolean;
  streak: number;
};

export type PracticeOutcome = {
  xpAwarded: number;
  correct: number;
  total: number;
  perfect: boolean;
  /** Questions that left the deck for good. */
  retired: number;
  finishedAt: number;
};

type ProgressContextValue = {
  progress: Progress;
  /** False until the stored payload has been read, so screens can hold off. */
  isLoaded: boolean;
  /**
   * The timed run just finished, held in memory so the results screen can show
   * a per-question breakdown without threading it through route params.
   */
  lastRun: CompletedRun | null;
  lastLesson: LessonOutcome | null;
  lastPractice: PracticeOutcome | null;
  recordRun: (run: CompletedRun) => void;
  recordLesson: (result: LessonResult) => void;
  recordPractice: (result: PracticeResult) => void;
  saveLeaderboardEntry: (entry: {
    name: string;
    score: number;
    categoryId: CategoryId | null;
    difficulty: Difficulty | null;
    finishedAt: number;
  }) => void;
  chooseDailyGoal: (goal: number) => void;
  /** Debug affordance on the profile screen — hands back a full row of hearts. */
  restoreHearts: () => void;
  resetProgress: () => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [lastRun, setLastRun] = useState<CompletedRun | null>(null);
  const [lastLesson, setLastLesson] = useState<LessonOutcome | null>(null);
  const [lastPractice, setLastPractice] = useState<PracticeOutcome | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  /** Suppresses the write that would otherwise fire for the initial load. */
  const hasHydrated = useRef(false);
  /** Lets a recorder read the pre-write state without nesting the diff in a setter. */
  const latest = useRef(progress);
  latest.current = progress;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PROGRESS_STORAGE_KEY);
        if (!cancelled) setProgress(parseProgress(raw));
      } catch {
        // Unreadable storage is not worth failing the app over — start fresh.
        if (!cancelled) setProgress(emptyProgress());
      } finally {
        if (!cancelled) {
          hasHydrated.current = true;
          setIsLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated.current) return;
    AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress)).catch(() => {
      // A failed write only costs this session's stats; nothing to recover here.
    });
  }, [progress]);

  const recordRun = useCallback((run: CompletedRun) => {
    setLastRun(run);
    setProgress((current) => applyRun(current, run));
  }, []);

  const recordLesson = useCallback((result: LessonResult) => {
    const before = latest.current;
    const after = applyLessonResult(before, result);

    setLastLesson({
      lessonId: result.lessonId,
      xpAwarded: after.xp - before.xp,
      crownsBefore: crownsFor(before, result.lessonId),
      crownsAfter: crownsFor(after, result.lessonId),
      perfect: result.perfect,
      outOfHearts: result.outOfHearts,
      heartsLeft: result.heartsLeft,
      answers: result.answers,
      finishedAt: result.finishedAt,
      metGoal: !isGoalMet(before, result.finishedAt) && isGoalMet(after, result.finishedAt),
      streak: effectiveStreak(after, result.finishedAt),
    });
    setProgress(after);
  }, []);

  const recordPractice = useCallback((result: PracticeResult) => {
    const before = latest.current;
    const after = applyPracticeResult(before, result);
    const deckBefore = Object.keys(before.mistakes).length;
    const deckAfter = Object.keys(after.mistakes).length;

    setLastPractice({
      xpAwarded: XP_PER_PRACTICE,
      correct: result.answers.filter((answer) => answer.wasCorrect).length,
      total: result.answers.length,
      perfect: result.perfect,
      retired: Math.max(0, deckBefore - deckAfter),
      finishedAt: result.finishedAt,
    });
    setProgress(after);
  }, []);

  const saveLeaderboardEntry = useCallback<ProgressContextValue['saveLeaderboardEntry']>(
    (entry) => {
      setProgress((current) => applyLeaderboardEntry(current, entry));
    },
    []
  );

  const chooseDailyGoal = useCallback((goal: number) => {
    setProgress((current) => setDailyGoal(current, goal));
  }, []);

  const restoreHearts = useCallback(() => {
    setProgress((current) => refillHearts(current, Date.now()));
  }, []);

  const resetProgress = useCallback(() => {
    setLastRun(null);
    setLastLesson(null);
    setLastPractice(null);
    setProgress(emptyProgress());
  }, []);

  const value = useMemo(
    () => ({
      progress,
      isLoaded,
      lastRun,
      lastLesson,
      lastPractice,
      recordRun,
      recordLesson,
      recordPractice,
      saveLeaderboardEntry,
      chooseDailyGoal,
      restoreHearts,
      resetProgress,
    }),
    [
      progress,
      isLoaded,
      lastRun,
      lastLesson,
      lastPractice,
      recordRun,
      recordLesson,
      recordPractice,
      saveLeaderboardEntry,
      chooseDailyGoal,
      restoreHearts,
      resetProgress,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside a ProgressProvider');
  return value;
}
