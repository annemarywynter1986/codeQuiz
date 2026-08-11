import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import {
  buildQuizQuestions,
  CATEGORY_BY_ID,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  type CategoryId,
  type Difficulty,
} from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { maxScore, TIMED_CONFIG, type QuizState } from '@/quiz/quiz-machine';
import { QuizRunner } from '@/quiz/quiz-runner';
import { useProgress } from '@/store/progress-provider';

/** Maps the loose route params onto the typed quiz configuration. */
const parseParams = (category?: string, difficulty?: string) => ({
  categoryId:
    category && category !== 'mixed' && category in CATEGORY_BY_ID
      ? (category as CategoryId)
      : null,
  difficulty:
    difficulty && (DIFFICULTIES as readonly string[]).includes(difficulty)
      ? (difficulty as Difficulty)
      : null,
});

/**
 * The timed challenge and free-play runs: a countdown per question, points by
 * level, and a score that lands on the leaderboard. Hearts stay out of it — the
 * clock is the pressure here.
 */
export default function QuizScreen() {
  const params = useLocalSearchParams<{ category?: string; difficulty?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { recordRun } = useProgress();

  const { categoryId, difficulty } = useMemo(
    () => parseParams(params.category, params.difficulty),
    [params.category, params.difficulty]
  );

  // Built once per mount so a re-render never reshuffles mid-run.
  const questions = useMemo(
    () => buildQuizQuestions(categoryId, difficulty),
    [categoryId, difficulty]
  );

  const category = categoryId ? CATEGORY_BY_ID[categoryId] : null;
  const accent = category ? resolveAccent(category.accent) : theme.tint;

  const onFinish = useCallback(
    (state: QuizState) => {
      recordRun({
        categoryId,
        difficulty,
        score: state.score,
        maxScore: maxScore(state),
        answers: state.answers.map(({ questionId, wasCorrect }) => ({ questionId, wasCorrect })),
        finishedAt: Date.now(),
      });
      router.replace('/results');
    },
    [categoryId, difficulty, recordRun, router]
  );

  const onLeave = useCallback(() => router.back(), [router]);

  return (
    <QuizRunner
      questions={questions}
      config={TIMED_CONFIG}
      title={`${category ? category.name : 'Timed challenge'}${
        difficulty ? ` · ${DIFFICULTY_LABELS[difficulty]}` : ''
      }`}
      accent={accent}
      onFinish={onFinish}
      onLeave={onLeave}
      showScore
      showQuestionLevel={difficulty === null}
    />
  );
}
