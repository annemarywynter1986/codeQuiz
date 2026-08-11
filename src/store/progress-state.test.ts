import { ALL_QUESTIONS, LESSONS, MAX_CROWNS, UNITS, XP_PERFECT_BONUS } from '@/data';
import {
  accuracyByCategory,
  accuracyByDifficulty,
  applyLeaderboardEntry,
  applyLessonResult,
  applyPracticeResult,
  applyRun,
  awardXp,
  bestScoreFor,
  crownsFor,
  dailyXp,
  effectiveStreak,
  emptyProgress,
  HEART_REFILL_MS,
  HEARTS_MAX,
  heartsAvailable,
  isGoalMet,
  isLessonUnlocked,
  lessonsCompleted,
  localDayKey,
  MAX_LEADERBOARD_ENTRIES,
  MAX_MISTAKES,
  MAX_RUNS,
  MISTAKE_RETIRE_STRENGTH,
  mistakeQuestionIds,
  mostMissedQuestions,
  msUntilNextHeart,
  nextLesson,
  overallAccuracy,
  parseProgress,
  POINTS_PER_XP,
  quizKey,
  refillHearts,
  setDailyGoal,
  setHearts,
  totalCrowns,
  totalQuestionsAnswered,
  unitProgress,
  XP_PER_PRACTICE,
  type CompletedRun,
  type LessonResult,
  type Progress,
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

  it('defaults the fields the path added', () => {
    const parsed = parseProgress(JSON.stringify({ runs: [] }));
    expect(parsed.xp).toBe(0);
    expect(parsed.xpByDay).toEqual({});
    expect(parsed.lessons).toEqual({});
    expect(parsed.mistakes).toEqual({});
    expect(parsed.hearts).toBe(HEARTS_MAX);
    expect(parsed.dailyGoal).toBeGreaterThan(0);
  });

  it('clamps a stored heart count that is out of range', () => {
    expect(parseProgress(JSON.stringify({ hearts: 99 })).hearts).toBe(HEARTS_MAX);
    expect(parseProgress(JSON.stringify({ hearts: -4 })).hearts).toBe(0);
  });

  it('carries a version 1 streak over as a goal streak', () => {
    const v1 = {
      version: 1,
      runs: [],
      questionStats: { [smokeEasy[0].id]: { seen: 3, correct: 2 } },
      bestScores: { 'smoke:easy': 30 },
      leaderboard: [],
      lastPlayedDay: '2026-03-10',
      currentStreak: 4,
      longestStreak: 6,
    };
    const parsed = parseProgress(JSON.stringify(v1));

    expect(parsed.version).toBe(2);
    expect(parsed.lastGoalDay).toBe('2026-03-10');
    expect(parsed.currentStreak).toBe(4);
    expect(parsed.longestStreak).toBe(6);
    // The history it did have is kept.
    expect(parsed.questionStats[smokeEasy[0].id]).toEqual({ seen: 3, correct: 2 });
    expect(parsed.bestScores['smoke:easy']).toBe(30);
  });

  it('does not invent a goal day for a version 2 payload that has none', () => {
    const parsed = parseProgress(
      JSON.stringify({ ...emptyProgress(), lastPlayedDay: '2026-03-10', lastGoalDay: null })
    );
    expect(parsed.lastGoalDay).toBeNull();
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

  it('converts the score into XP', () => {
    const progress = applyRun(emptyProgress(), makeRun({ score: 60 }));
    expect(progress.xp).toBe(60 / POINTS_PER_XP);
  });

  it('files its misses for practice too', () => {
    const progress = applyRun(emptyProgress(), makeRun());
    expect(mistakeQuestionIds(progress)).toEqual([smokeEasy[2].id]);
  });
});

describe('awardXp and the daily goal', () => {
  it('accumulates XP for the day and lifetime', () => {
    let progress = awardXp(emptyProgress(), 10, day(10));
    progress = awardXp(progress, 5, day(10) + 3_600_000);

    expect(progress.xp).toBe(15);
    expect(dailyXp(progress, day(10))).toBe(15);
    expect(progress.lastPlayedDay).toBe('2026-03-10');
  });

  it('keeps days apart', () => {
    let progress = awardXp(emptyProgress(), 10, day(10));
    progress = awardXp(progress, 40, day(11));

    expect(dailyXp(progress, day(10))).toBe(10);
    expect(dailyXp(progress, day(11))).toBe(40);
    expect(progress.xp).toBe(50);
  });

  it('ignores a negative award rather than draining XP', () => {
    const progress = awardXp(awardXp(emptyProgress(), 10, day(10)), -50, day(10));
    expect(progress.xp).toBe(10);
  });

  it('reports whether the goal is met', () => {
    const goal = emptyProgress().dailyGoal;
    let progress = awardXp(emptyProgress(), goal - 1, day(10));
    expect(isGoalMet(progress, day(10))).toBe(false);

    progress = awardXp(progress, 1, day(10));
    expect(isGoalMet(progress, day(10))).toBe(true);
  });

  it('respects a changed goal', () => {
    const progress = awardXp(setDailyGoal(emptyProgress(), 10), 10, day(10));
    expect(isGoalMet(progress, day(10))).toBe(true);
    expect(progress.currentStreak).toBe(1);
  });
});

describe('streaks', () => {
  /** Enough XP in one go to clear the default goal. */
  const meetGoal = (progress: Progress, at: number) => awardXp(progress, progress.dailyGoal, at);

  it('does not start until the goal is met', () => {
    const progress = awardXp(emptyProgress(), 5, day(10));
    expect(progress.currentStreak).toBe(0);
    expect(progress.lastGoalDay).toBeNull();
  });

  it('starts at one the day the goal is first met', () => {
    const progress = meetGoal(emptyProgress(), day(10));
    expect(progress.currentStreak).toBe(1);
    expect(progress.longestStreak).toBe(1);
    expect(progress.lastGoalDay).toBe('2026-03-10');
  });

  it('does not climb twice for one day, however much XP lands', () => {
    let progress = meetGoal(emptyProgress(), day(10));
    progress = awardXp(progress, 500, day(10) + 3_600_000);
    expect(progress.currentStreak).toBe(1);
  });

  it('increments on consecutive days', () => {
    let progress = meetGoal(emptyProgress(), day(10));
    progress = meetGoal(progress, day(11));
    progress = meetGoal(progress, day(12));

    expect(progress.currentStreak).toBe(3);
    expect(progress.longestStreak).toBe(3);
  });

  it('resets after a missed day but remembers the best', () => {
    let progress = meetGoal(emptyProgress(), day(10));
    progress = meetGoal(progress, day(11));
    expect(progress.currentStreak).toBe(2);

    progress = meetGoal(progress, day(15));
    expect(progress.currentStreak).toBe(1);
    expect(progress.longestStreak).toBe(2);
  });

  it('a day of play that misses the goal does not break the streak', () => {
    let progress = meetGoal(emptyProgress(), day(10));
    progress = awardXp(progress, 1, day(11));
    expect(progress.currentStreak).toBe(1);

    progress = meetGoal(progress, day(11));
    expect(progress.currentStreak).toBe(2);
  });

  it('leaves the streak alone if the clock moves backwards', () => {
    let progress = meetGoal(emptyProgress(), day(12));
    progress = meetGoal(progress, day(11));
    expect(progress.currentStreak).toBe(1);
  });

  it('shows as lapsed once the goal day is older than yesterday', () => {
    const progress = meetGoal(emptyProgress(), day(10));

    expect(effectiveStreak(progress, day(10))).toBe(1);
    expect(effectiveStreak(progress, day(11))).toBe(1);
    expect(effectiveStreak(progress, day(12))).toBe(0);
    // The stored value survives, so nothing is lost if the clock was wrong.
    expect(progress.currentStreak).toBe(1);
  });

  it('is zero before anything has been earned', () => {
    expect(effectiveStreak(emptyProgress(), day(10))).toBe(0);
  });
});

describe('hearts', () => {
  const HOUR = 3_600_000;

  it('starts full', () => {
    expect(heartsAvailable(emptyProgress(), day(10))).toBe(HEARTS_MAX);
    expect(msUntilNextHeart(emptyProgress(), day(10))).toBeNull();
  });

  it('refills one at a time as the clock runs', () => {
    const spent = setHearts(emptyProgress(), 0, day(10));

    expect(heartsAvailable(spent, day(10))).toBe(0);
    expect(heartsAvailable(spent, day(10) + HEART_REFILL_MS - 1)).toBe(0);
    expect(heartsAvailable(spent, day(10) + HEART_REFILL_MS)).toBe(1);
    expect(heartsAvailable(spent, day(10) + 2 * HEART_REFILL_MS)).toBe(2);
  });

  it('never exceeds the maximum however long it waits', () => {
    const spent = setHearts(emptyProgress(), 0, day(10));
    expect(heartsAvailable(spent, day(10) + 100 * HOUR)).toBe(HEARTS_MAX);
  });

  it('counts down to the next heart', () => {
    const spent = setHearts(emptyProgress(), 1, day(10));
    expect(msUntilNextHeart(spent, day(10))).toBe(HEART_REFILL_MS);
    expect(msUntilNextHeart(spent, day(10) + 60_000)).toBe(HEART_REFILL_MS - 60_000);
    expect(msUntilNextHeart(spent, day(10) + HEART_REFILL_MS)).toBe(HEART_REFILL_MS);
  });

  it('stops counting down once full', () => {
    const spent = setHearts(emptyProgress(), 4, day(10));
    expect(msUntilNextHeart(spent, day(10) + HEART_REFILL_MS)).toBeNull();
  });

  it('treats a backwards clock as no time passing', () => {
    const spent = setHearts(emptyProgress(), 2, day(10));
    expect(heartsAvailable(spent, day(9))).toBe(2);
  });

  it('clamps out-of-range writes', () => {
    expect(setHearts(emptyProgress(), 99, day(10)).hearts).toBe(HEARTS_MAX);
    expect(setHearts(emptyProgress(), -3, day(10)).hearts).toBe(0);
  });

  it('refills the whole row on demand', () => {
    const restored = refillHearts(setHearts(emptyProgress(), 0, day(10)), day(10));
    expect(heartsAvailable(restored, day(10))).toBe(HEARTS_MAX);
  });
});

describe('applyLessonResult', () => {
  const firstLesson = LESSONS[0];
  const secondLesson = LESSONS[1];

  const lessonRun = (overrides: Partial<LessonResult> = {}): LessonResult => ({
    lessonId: firstLesson.id,
    xp: firstLesson.xp,
    perfect: false,
    outOfHearts: false,
    heartsLeft: 4,
    answers: [
      { questionId: firstLesson.questionIds[0], wasCorrect: true },
      { questionId: firstLesson.questionIds[1], wasCorrect: false },
    ],
    finishedAt: day(10),
    ...overrides,
  });

  it('awards a crown and the node XP', () => {
    const progress = applyLessonResult(emptyProgress(), lessonRun());

    expect(crownsFor(progress, firstLesson.id)).toBe(1);
    expect(progress.lessons[firstLesson.id].completions).toBe(1);
    expect(progress.xp).toBe(firstLesson.xp);
  });

  it('adds the perfect bonus only for a clean run', () => {
    const messy = applyLessonResult(emptyProgress(), lessonRun());
    const clean = applyLessonResult(emptyProgress(), lessonRun({ perfect: true }));

    expect(clean.xp - messy.xp).toBe(XP_PERFECT_BONUS);
  });

  it('climbs crowns on replay, then stops at the cap', () => {
    let progress = emptyProgress();
    for (let i = 0; i < MAX_CROWNS + 3; i++) {
      progress = applyLessonResult(progress, lessonRun({ finishedAt: day(10) + i }));
    }

    expect(crownsFor(progress, firstLesson.id)).toBe(MAX_CROWNS);
    expect(progress.lessons[firstLesson.id].completions).toBe(MAX_CROWNS + 3);
  });

  it('records answers and files the misses for practice', () => {
    const progress = applyLessonResult(emptyProgress(), lessonRun());

    expect(progress.questionStats[firstLesson.questionIds[0]]).toEqual({ seen: 1, correct: 1 });
    expect(mistakeQuestionIds(progress)).toEqual([firstLesson.questionIds[1]]);
  });

  it('withholds XP and the crown when the hearts run out', () => {
    const progress = applyLessonResult(
      emptyProgress(),
      lessonRun({ outOfHearts: true, heartsLeft: 0 })
    );

    expect(crownsFor(progress, firstLesson.id)).toBe(0);
    expect(progress.xp).toBe(0);
    // The attempt still counts as learning.
    expect(progress.questionStats[firstLesson.questionIds[0]]).toEqual({ seen: 1, correct: 1 });
    expect(mistakeQuestionIds(progress)).toEqual([firstLesson.questionIds[1]]);
    expect(heartsAvailable(progress, day(10))).toBe(0);
  });

  it('banks the hearts the run ended on', () => {
    const progress = applyLessonResult(emptyProgress(), lessonRun({ heartsLeft: 2 }));
    expect(heartsAvailable(progress, day(10))).toBe(2);
  });

  it('leaves hearts untouched on a run that does not use them', () => {
    const spent = setHearts(emptyProgress(), 1, day(10));
    const progress = applyLessonResult(spent, lessonRun({ heartsLeft: null }));
    expect(progress.hearts).toBe(1);
    expect(progress.heartsAt).toBe(spent.heartsAt);
  });

  it('counts a repeated question once per attempt', () => {
    const questionId = firstLesson.questionIds[0];
    const progress = applyLessonResult(
      emptyProgress(),
      lessonRun({
        answers: [
          { questionId, wasCorrect: false },
          { questionId, wasCorrect: true },
        ],
      })
    );

    expect(progress.questionStats[questionId]).toEqual({ seen: 2, correct: 1 });
  });

  it('unlocks the next node and leaves the rest shut', () => {
    expect(isLessonUnlocked(emptyProgress(), firstLesson.id)).toBe(true);
    expect(isLessonUnlocked(emptyProgress(), secondLesson.id)).toBe(false);

    const progress = applyLessonResult(emptyProgress(), lessonRun());
    expect(isLessonUnlocked(progress, secondLesson.id)).toBe(true);
    expect(isLessonUnlocked(progress, LESSONS[2].id)).toBe(false);
  });

  it('does not unlock anything for a failed run', () => {
    const progress = applyLessonResult(
      emptyProgress(),
      lessonRun({ outOfHearts: true, heartsLeft: 0 })
    );
    expect(isLessonUnlocked(progress, secondLesson.id)).toBe(false);
  });

  it('treats an unknown lesson id as locked', () => {
    expect(isLessonUnlocked(emptyProgress(), 'not-a-lesson')).toBe(false);
  });

  it('points nextLesson at the first unfinished node', () => {
    expect(nextLesson(emptyProgress())?.id).toBe(firstLesson.id);

    const progress = applyLessonResult(emptyProgress(), lessonRun());
    expect(nextLesson(progress)?.id).toBe(secondLesson.id);
  });

  it('totals crowns across the path', () => {
    let progress = applyLessonResult(emptyProgress(), lessonRun());
    progress = applyLessonResult(
      progress,
      lessonRun({ lessonId: secondLesson.id, xp: secondLesson.xp, finishedAt: day(11) })
    );

    expect(totalCrowns(progress)).toBe(2);
    expect(lessonsCompleted(progress)).toBe(2);
  });

  it('summarises a unit', () => {
    const unit = UNITS[0];
    expect(unitProgress(emptyProgress(), unit.lessons)).toMatchObject({
      crowns: 0,
      maxCrowns: unit.lessons.length * MAX_CROWNS,
      lessonsComplete: 0,
      isGilded: false,
    });

    let progress = emptyProgress();
    for (const lesson of unit.lessons) {
      for (let i = 0; i < MAX_CROWNS; i++) {
        progress = applyLessonResult(
          progress,
          lessonRun({ lessonId: lesson.id, xp: lesson.xp, finishedAt: day(10) + i })
        );
      }
    }

    expect(unitProgress(progress, unit.lessons)).toMatchObject({
      crowns: unit.lessons.length * MAX_CROWNS,
      lessonsComplete: unit.lessons.length,
      isGilded: true,
    });
  });
});

describe('the mistakes deck', () => {
  const [first, second] = [ALL_QUESTIONS[0].id, ALL_QUESTIONS[1].id];

  const withMistakes = (ids: readonly string[]) =>
    applyLessonResult(emptyProgress(), {
      lessonId: LESSONS[0].id,
      xp: 0,
      perfect: false,
      outOfHearts: false,
      heartsLeft: null,
      answers: ids.map((questionId) => ({ questionId, wasCorrect: false })),
      finishedAt: day(10),
    });

  it('retires a question after enough correct practice answers', () => {
    let progress = withMistakes([first]);

    for (let i = 0; i < MISTAKE_RETIRE_STRENGTH - 1; i++) {
      progress = applyPracticeResult(progress, {
        answers: [{ questionId: first, wasCorrect: true }],
        perfect: true,
        finishedAt: day(11) + i,
      });
      expect(mistakeQuestionIds(progress)).toEqual([first]);
    }

    progress = applyPracticeResult(progress, {
      answers: [{ questionId: first, wasCorrect: true }],
      perfect: true,
      finishedAt: day(12),
    });
    expect(mistakeQuestionIds(progress)).toEqual([]);
  });

  it('sends a question back to zero when it is missed again', () => {
    let progress = withMistakes([first]);
    progress = applyPracticeResult(progress, {
      answers: [{ questionId: first, wasCorrect: true }],
      perfect: true,
      finishedAt: day(11),
    });
    expect(progress.mistakes[first].strength).toBe(1);

    progress = applyPracticeResult(progress, {
      answers: [{ questionId: first, wasCorrect: false }],
      perfect: false,
      finishedAt: day(12),
    });
    expect(progress.mistakes[first].strength).toBe(0);
  });

  it('awards XP for a round', () => {
    const progress = applyPracticeResult(withMistakes([first]), {
      answers: [{ questionId: first, wasCorrect: true }],
      perfect: true,
      finishedAt: day(11),
    });
    expect(progress.xp).toBe(XP_PER_PRACTICE);
  });

  // Practice lands a minute after the hearts were banked, so the clock has not
  // had time to refill any of them on its own.
  const soonAfter = day(10) + 60_000;

  it('hands back a heart for a clean round, but only if one is missing', () => {
    const short = setHearts(withMistakes([first]), 2, day(10));
    const rewarded = applyPracticeResult(short, {
      answers: [{ questionId: first, wasCorrect: true }],
      perfect: true,
      finishedAt: soonAfter,
    });
    expect(heartsAvailable(rewarded, soonAfter)).toBe(3);

    const full = applyPracticeResult(withMistakes([first]), {
      answers: [{ questionId: first, wasCorrect: true }],
      perfect: true,
      finishedAt: soonAfter,
    });
    expect(heartsAvailable(full, soonAfter)).toBe(HEARTS_MAX);
  });

  it('hands back nothing for a round with a miss', () => {
    const short = setHearts(withMistakes([first]), 2, day(10));
    const after = applyPracticeResult(short, {
      answers: [{ questionId: first, wasCorrect: false }],
      perfect: false,
      finishedAt: soonAfter,
    });
    expect(heartsAvailable(after, soonAfter)).toBe(2);
  });

  it('ignores practice answers for questions not in the deck', () => {
    const progress = applyPracticeResult(withMistakes([first]), {
      answers: [{ questionId: second, wasCorrect: true }],
      perfect: true,
      finishedAt: day(11),
    });
    expect(mistakeQuestionIds(progress)).toEqual([first]);
  });

  it('skips question ids that no longer exist', () => {
    const progress = { ...emptyProgress(), mistakes: { 'retired-question': { addedAt: 1, strength: 0 } } };
    expect(mistakeQuestionIds(progress)).toEqual([]);
  });

  it('caps the deck size, keeping the most recent misses', () => {
    const ids = ALL_QUESTIONS.slice(0, MAX_MISTAKES + 5).map((question) => question.id);
    let progress = emptyProgress();
    // One run per question so each lands with its own timestamp.
    ids.forEach((questionId, index) => {
      progress = applyLessonResult(progress, {
        lessonId: LESSONS[0].id,
        xp: 0,
        perfect: false,
        outOfHearts: false,
        heartsLeft: null,
        answers: [{ questionId, wasCorrect: false }],
        finishedAt: day(10) + index,
      });
    });

    const deck = mistakeQuestionIds(progress);
    expect(deck).toHaveLength(MAX_MISTAKES);
    expect(deck).toContain(ids.at(-1));
    expect(deck).not.toContain(ids[0]);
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
