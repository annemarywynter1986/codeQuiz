import { ALL_QUESTIONS } from '@/data';
import {
  accuracyByCategory,
  accuracyByDifficulty,
  applyLeaderboardEntry,
  applyRun,
  bestScoreFor,
  emptyProgress,
  localDayKey,
  MAX_LEADERBOARD_ENTRIES,
  MAX_RUNS,
  mostMissedQuestions,
  overallAccuracy,
  parseProgress,
  quizKey,
  totalQuestionsAnswered,
  type CompletedRun,
} from './progress-state';

const smokeEasy = ALL_QUESTIONS.filter((q) => q.categoryId === 'smoke' && q.difficulty === 'easy');
const apiHard = ALL_QUESTIONS.filter((q) => q.categoryId === 'api' && q.difficulty === 'hard');

/** 2026-03-10T12:00:00 local time. */
const day = (dayOfMonth: number) => new Date(2026, 2, dayOfMonth, 12, 0, 0).getTime();

const makeRun = (overrides: Partial<CompletedRun> = {}): CompletedRun => ({
  categoryId: 'smoke',
  difficulty: 'easy',
  score: 20,
  maxScore: 30,
  answers: [
    { questionId: smokeEasy[0].id, wasCorrect: true },
    { questionId: smokeEasy[1].id, wasCorrect: true },
    { questionId: smokeEasy[2].id, wasCorrect: false },
  ],
  finishedAt: day(10),
  ...overrides,
});

describe('quizKey', () => {
  it('distinguishes category and difficulty combinations', () => {
    expect(quizKey('smoke', 'easy')).toBe('smoke:easy');
    expect(quizKey(null, null)).toBe('mixed:all');
    expect(quizKey('smoke', null)).toBe('smoke:all');
    expect(quizKey(null, 'hard')).toBe('mixed:hard');
  });
});

describe('localDayKey', () => {
  it('formats as zero-padded YYYY-MM-DD', () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(localDayKey(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31');
  });
});

describe('parseProgress', () => {
  it('returns empty progress for null', () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
  });

  it('returns empty progress for malformed JSON', () => {
    expect(parseProgress('{not json')).toEqual(emptyProgress());
  });

  it('returns empty progress for a non-object payload', () => {
    expect(parseProgress('"a string"')).toEqual(emptyProgress());
    expect(parseProgress('null')).toEqual(emptyProgress());
  });

  it('falls back field by field when parts are the wrong type', () => {
    const parsed = parseProgress(
      JSON.stringify({ runs: 'nope', questionStats: 5, currentStreak: 'x', longestStreak: 4 })
    );
    expect(parsed.runs).toEqual([]);
    expect(parsed.questionStats).toEqual({});
    expect(parsed.currentStreak).toBe(0);
    expect(parsed.longestStreak).toBe(4);
  });

  it('round-trips a real payload', () => {
    const progress = applyRun(emptyProgress(), makeRun());
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });
});

describe('applyRun', () => {
  it('records the run and its per-question stats', () => {
    const progress = applyRun(emptyProgress(), makeRun());

    expect(progress.runs).toHaveLength(1);
    expect(progress.runs[0]).toMatchObject({ score: 20, correct: 2, total: 3 });
    expect(progress.questionStats[smokeEasy[0].id]).toEqual({ seen: 1, correct: 1 });
    expect(progress.questionStats[smokeEasy[2].id]).toEqual({ seen: 1, correct: 0 });
  });

  it('accumulates stats across repeated runs', () => {
    let progress = applyRun(emptyProgress(), makeRun());
    progress = applyRun(progress, makeRun({ finishedAt: day(11) }));

    expect(progress.questionStats[smokeEasy[0].id]).toEqual({ seen: 2, correct: 2 });
    expect(progress.questionStats[smokeEasy[2].id]).toEqual({ seen: 2, correct: 0 });
    expect(totalQuestionsAnswered(progress)).toBe(6);
  });

  it('keeps the best score per category and difficulty', () => {
    let progress = applyRun(emptyProgress(), makeRun({ score: 20 }));
    progress = applyRun(progress, makeRun({ score: 10, finishedAt: day(11) }));
    expect(bestScoreFor(progress, 'smoke', 'easy')).toBe(20);

    progress = applyRun(progress, makeRun({ score: 30, finishedAt: day(12) }));
    expect(bestScoreFor(progress, 'smoke', 'easy')).toBe(30);
  });

  it('tracks best scores independently per level', () => {
    let progress = applyRun(emptyProgress(), makeRun({ score: 20, difficulty: 'easy' }));
    progress = applyRun(
      progress,
      makeRun({ score: 90, difficulty: 'hard', finishedAt: day(10) })
    );

    expect(bestScoreFor(progress, 'smoke', 'easy')).toBe(20);
    expect(bestScoreFor(progress, 'smoke', 'hard')).toBe(90);
    expect(bestScoreFor(progress, 'smoke', 'medium')).toBe(0);
  });

  it('caps stored runs', () => {
    let progress = emptyProgress();
    for (let i = 0; i < MAX_RUNS + 10; i++) {
      progress = applyRun(progress, makeRun({ finishedAt: day(10) + i }));
    }
    expect(progress.runs).toHaveLength(MAX_RUNS);
  });

  it('puts the newest run first', () => {
    let progress = applyRun(emptyProgress(), makeRun({ score: 1, finishedAt: day(10) }));
    progress = applyRun(progress, makeRun({ score: 2, finishedAt: day(11) }));
    expect(progress.runs[0].score).toBe(2);
  });
});

describe('streaks', () => {
  it('starts at one on the first run', () => {
    const progress = applyRun(emptyProgress(), makeRun({ finishedAt: day(10) }));
    expect(progress.currentStreak).toBe(1);
    expect(progress.longestStreak).toBe(1);
    expect(progress.lastPlayedDay).toBe('2026-03-10');
  });

  it('does not double-count two runs on the same day', () => {
    let progress = applyRun(emptyProgress(), makeRun({ finishedAt: day(10) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(10) + 3_600_000 }));
    expect(progress.currentStreak).toBe(1);
  });

  it('increments on consecutive days', () => {
    let progress = applyRun(emptyProgress(), makeRun({ finishedAt: day(10) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(11) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(12) }));
    expect(progress.currentStreak).toBe(3);
    expect(progress.longestStreak).toBe(3);
  });

  it('resets after a missed day but remembers the best', () => {
    let progress = applyRun(emptyProgress(), makeRun({ finishedAt: day(10) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(11) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(11) }));
    expect(progress.currentStreak).toBe(2);

    progress = applyRun(progress, makeRun({ finishedAt: day(15) }));
    expect(progress.currentStreak).toBe(1);
    expect(progress.longestStreak).toBe(2);
  });

  it('leaves the streak alone if the clock moves backwards', () => {
    let progress = applyRun(emptyProgress(), makeRun({ finishedAt: day(12) }));
    progress = applyRun(progress, makeRun({ finishedAt: day(11) }));
    expect(progress.currentStreak).toBe(1);
  });
});

describe('accuracy selectors', () => {
  it('reports null accuracy before anything is answered', () => {
    const progress = emptyProgress();
    expect(overallAccuracy(progress)).toEqual({ seen: 0, correct: 0, ratio: null });
    expect(accuracyByCategory(progress).smoke.ratio).toBeNull();
    expect(accuracyByDifficulty(progress).easy.ratio).toBeNull();
  });

  it('computes overall accuracy', () => {
    const progress = applyRun(emptyProgress(), makeRun());
    expect(overallAccuracy(progress)).toEqual({ seen: 3, correct: 2, ratio: 2 / 3 });
  });

  it('attributes accuracy to the right category', () => {
    let progress = applyRun(emptyProgress(), makeRun());
    progress = applyRun(
      progress,
      makeRun({
        categoryId: 'api',
        difficulty: 'hard',
        answers: [{ questionId: apiHard[0].id, wasCorrect: false }],
        finishedAt: day(10),
      })
    );

    const byCategory = accuracyByCategory(progress);
    expect(byCategory.smoke).toEqual({ seen: 3, correct: 2, ratio: 2 / 3 });
    expect(byCategory.api).toEqual({ seen: 1, correct: 0, ratio: 0 });
    expect(byCategory.security.ratio).toBeNull();
  });

  it('attributes accuracy to the right difficulty', () => {
    let progress = applyRun(emptyProgress(), makeRun());
    progress = applyRun(
      progress,
      makeRun({
        categoryId: 'api',
        difficulty: 'hard',
        answers: [{ questionId: apiHard[0].id, wasCorrect: true }],
        finishedAt: day(10),
      })
    );

    const byDifficulty = accuracyByDifficulty(progress);
    expect(byDifficulty.easy).toEqual({ seen: 3, correct: 2, ratio: 2 / 3 });
    expect(byDifficulty.hard).toEqual({ seen: 1, correct: 1, ratio: 1 });
    expect(byDifficulty.medium.ratio).toBeNull();
  });

  it('ignores stats for question ids that no longer exist', () => {
    const progress = {
      ...emptyProgress(),
      questionStats: { 'retired-question': { seen: 4, correct: 1 } },
    };
    // Overall counts raw stats, but per-category lookup must not crash or miscount.
    expect(accuracyByCategory(progress).smoke.ratio).toBeNull();
    expect(mostMissedQuestions(progress)).toEqual([]);
  });
});

describe('mostMissedQuestions', () => {
  it('is empty when everything was answered correctly', () => {
    const progress = applyRun(
      emptyProgress(),
      makeRun({ answers: [{ questionId: smokeEasy[0].id, wasCorrect: true }] })
    );
    expect(mostMissedQuestions(progress)).toEqual([]);
  });

  it('ranks by number of times missed', () => {
    let progress = emptyProgress();
    // smokeEasy[2] missed three times, smokeEasy[1] missed once.
    for (let i = 0; i < 3; i++) {
      progress = applyRun(
        progress,
        makeRun({
          answers: [{ questionId: smokeEasy[2].id, wasCorrect: false }],
          finishedAt: day(10 + i),
        })
      );
    }
    progress = applyRun(
      progress,
      makeRun({
        answers: [{ questionId: smokeEasy[1].id, wasCorrect: false }],
        finishedAt: day(13),
      })
    );

    const missed = mostMissedQuestions(progress);
    expect(missed[0].question!.id).toBe(smokeEasy[2].id);
    expect(missed[0].wrong).toBe(3);
    expect(missed[1].question!.id).toBe(smokeEasy[1].id);
  });

  it('respects the limit', () => {
    let progress = emptyProgress();
    for (const question of ALL_QUESTIONS.slice(0, 10)) {
      progress = applyRun(
        progress,
        makeRun({ answers: [{ questionId: question.id, wasCorrect: false }] })
      );
    }
    expect(mostMissedQuestions(progress, 3)).toHaveLength(3);
  });
});

describe('applyLeaderboardEntry', () => {
  const entry = (score: number, name = 'Anne', finishedAt = day(10)) => ({
    name,
    score,
    categoryId: 'smoke' as const,
    difficulty: 'easy' as const,
    finishedAt,
  });

  it('sorts highest score first', () => {
    let progress = applyLeaderboardEntry(emptyProgress(), entry(10, 'Low'));
    progress = applyLeaderboardEntry(progress, entry(90, 'High'));
    progress = applyLeaderboardEntry(progress, entry(50, 'Mid'));

    expect(progress.leaderboard.map((e) => e.name)).toEqual(['High', 'Mid', 'Low']);
  });

  it('breaks ties by who got there first', () => {
    let progress = applyLeaderboardEntry(emptyProgress(), entry(50, 'Second', day(11)));
    progress = applyLeaderboardEntry(progress, entry(50, 'First', day(10)));

    expect(progress.leaderboard.map((e) => e.name)).toEqual(['First', 'Second']);
  });

  it('caps the leaderboard length', () => {
    let progress = emptyProgress();
    for (let i = 0; i < MAX_LEADERBOARD_ENTRIES + 5; i++) {
      progress = applyLeaderboardEntry(progress, entry(i, `Player ${i}`, day(10) + i));
    }
    expect(progress.leaderboard).toHaveLength(MAX_LEADERBOARD_ENTRIES);
    // The lowest scores are the ones dropped.
    expect(progress.leaderboard.at(-1)!.score).toBeGreaterThan(0);
  });
});
