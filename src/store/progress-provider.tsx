import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { CategoryId, Difficulty } from '@/data';
import {
  applyLeaderboardEntry,
  applyRun,
  emptyProgress,
  parseProgress,
  PROGRESS_STORAGE_KEY,
  type CompletedRun,
  type Progress,
} from './progress-state';

type ProgressContextValue = {
  progress: Progress;
  /** False until the stored payload has been read, so screens can hold off. */
  isLoaded: boolean;
  /**
   * The run just finished, held in memory so the results screen can show a
   * per-question breakdown without threading it through route params.
   */
  lastRun: CompletedRun | null;
  recordRun: (run: CompletedRun) => void;
  saveLeaderboardEntry: (entry: {
    name: string;
    score: number;
    categoryId: CategoryId | null;
    difficulty: Difficulty | null;
    finishedAt: number;
  }) => void;
  resetProgress: () => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [lastRun, setLastRun] = useState<CompletedRun | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  /** Suppresses the write that would otherwise fire for the initial load. */
  const hasHydrated = useRef(false);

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

  const saveLeaderboardEntry = useCallback<ProgressContextValue['saveLeaderboardEntry']>(
    (entry) => {
      setProgress((current) => applyLeaderboardEntry(current, entry));
    },
    []
  );

  const resetProgress = useCallback(() => {
    setLastRun(null);
    setProgress(emptyProgress());
  }, []);

  const value = useMemo(
    () => ({ progress, isLoaded, lastRun, recordRun, saveLeaderboardEntry, resetProgress }),
    [progress, isLoaded, lastRun, recordRun, saveLeaderboardEntry, resetProgress]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside a ProgressProvider');
  return value;
}
