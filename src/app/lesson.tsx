import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  buildLessonQuestions,
  LESSON_BY_ID,
  QUESTION_BY_ID,
  UNIT_BY_ID,
  type Question,
} from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { QuizRunner } from '@/quiz/quiz-runner';
import {
  isPerfect,
  LESSON_CONFIG,
  PRACTICE_CONFIG,
  type QuizState,
} from '@/quiz/quiz-machine';
import { heartsAvailable, mistakeQuestionIds } from '@/store/progress-state';
import { useProgress } from '@/store/progress-provider';
import { StyleSheet, View } from 'react-native';

/** Questions per round of the mistakes deck. */
const PRACTICE_LENGTH = 6;

/**
 * Runs one lesson from the path, or a round of the mistakes deck when
 * `mode=practice`. Both are untimed and re-ask what you miss; only a path
 * lesson costs hearts.
 */
export default function LessonScreen() {
  const params = useLocalSearchParams<{ id?: string; mode?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { progress, recordLesson, recordPractice } = useProgress();

  const isPractice = params.mode === 'practice';
  const lesson = params.id ? LESSON_BY_ID.get(params.id) : undefined;

  // Drawn once per mount so a re-render never reshuffles mid-lesson. Hearts are
  // read at the same moment: the run keeps the count it started with.
  const setup = useMemo(() => {
    if (isPractice) {
      const questions = mistakeQuestionIds(progress)
        .slice(0, PRACTICE_LENGTH)
        .map((id) => QUESTION_BY_ID.get(id))
        .filter((question): question is Question => question !== undefined);
      return { questions, config: PRACTICE_CONFIG, title: 'Practice mistakes', accent: theme.tint };
    }

    if (!lesson) return null;

    const unit = UNIT_BY_ID[lesson.unitId];
    return {
      questions: buildLessonQuestions(lesson),
      config: { ...LESSON_CONFIG, hearts: heartsAvailable(progress, Date.now()) },
      title: `${unit.category.name} · ${lesson.title}`,
      accent: resolveAccent(unit.category.accent),
    };
    // `progress` is read for the opening heart count only; re-reading it as the
    // run proceeds would rebuild the questions mid-lesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPractice, lesson, resolveAccent, theme.tint]);

  const onFinish = useCallback(
    (state: QuizState) => {
      const answers = state.answers.map(({ questionId, wasCorrect }) => ({
        questionId,
        wasCorrect,
      }));
      const finishedAt = Date.now();

      if (isPractice) {
        recordPractice({ answers, perfect: isPerfect(state), finishedAt });
        router.replace('/practice-complete');
        return;
      }

      if (!lesson) return;

      recordLesson({
        lessonId: lesson.id,
        xp: lesson.xp,
        perfect: isPerfect(state),
        outOfHearts: state.status === 'failed',
        heartsLeft: state.heartsLeft,
        answers,
        finishedAt,
      });
      router.replace('/lesson-complete');
    },
    [isPractice, lesson, recordLesson, recordPractice, router]
  );

  const onLeave = useCallback(() => router.back(), [router]);

  if (!setup) return <Missing message="That lesson is no longer part of the path." />;

  if (setup.questions.length === 0) {
    return (
      <Missing
        message={
          isPractice
            ? 'Nothing to practise — you have no outstanding mistakes. Nice.'
            : 'That lesson has no questions yet.'
        }
      />
    );
  }

  if (!isPractice && setup.config.hearts === 0) {
    return <Missing message="You are out of hearts. They come back over time — or earn one back by practising your mistakes." />;
  }

  return (
    <QuizRunner
      questions={setup.questions}
      config={setup.config}
      title={setup.title}
      accent={setup.accent}
      onFinish={onFinish}
      onLeave={onLeave}
      showQuestionLevel={isPractice}
    />
  );
}

/** Shown when a lesson cannot run — a stale id, an empty deck, or no hearts. */
function Missing({ message }: { message: string }) {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Screen scroll={false}>
      <View style={styles.missing}>
        <Icon name="heart.slash.fill" size={40} color={theme.textTertiary} />
        <ThemedText variant="heading" style={styles.missingText}>
          {message}
        </ThemedText>
        <Button label="Back to the path" onPress={() => router.back()} testID="lesson-back" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
  },
  missingText: {
    textAlign: 'center',
  },
});
