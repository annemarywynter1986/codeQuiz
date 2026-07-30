import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { ChoiceRow, type ChoiceState } from '@/components/choice-row';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  buildQuizQuestions,
  CATEGORY_BY_ID,
  DIFFICULTY_LABELS,
  DIFFICULTIES,
  POINTS_BY_DIFFICULTY,
  type CategoryId,
  type Difficulty,
} from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import {
  correctCount,
  createQuizState,
  currentQuestion,
  maxScore,
  quizReducer,
} from '@/quiz/quiz-machine';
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

const tapFeedback = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(style).catch(() => {});
};

const resultFeedback = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(type).catch(() => {});
};

export default function QuizScreen() {
  const params = useLocalSearchParams<{ category?: string; difficulty?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const insets = useSafeAreaInsets();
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

  const [state, dispatch] = useReducer(quizReducer, questions, createQuizState);
  const scrollRef = useRef<ScrollView>(null);
  /** Guards against recording the same run twice if effects re-fire. */
  const hasRecorded = useRef(false);

  const category = categoryId ? CATEGORY_BY_ID[categoryId] : null;
  const accent = category ? resolveAccent(category.accent) : theme.tint;
  const question = currentQuestion(state);
  const total = state.questions.length;

  // Countdown: one interval per question, cleared as soon as the answer shows.
  useEffect(() => {
    if (state.revealed || state.status === 'finished') return;
    const interval = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(interval);
  }, [state.revealed, state.status, state.index]);

  useEffect(() => {
    if (state.secondsLeft === 0 && !state.revealed && state.status === 'active') {
      dispatch({ type: 'timeout' });
      resultFeedback(Haptics.NotificationFeedbackType.Warning);
    }
  }, [state.secondsLeft, state.revealed, state.status]);

  // Hand the finished run to the store, then swap to the results screen.
  useEffect(() => {
    if (state.status !== 'finished' || hasRecorded.current) return;
    hasRecorded.current = true;

    recordRun({
      categoryId,
      difficulty,
      score: state.score,
      maxScore: maxScore(state),
      answers: state.answers.map(({ questionId, wasCorrect }) => ({ questionId, wasCorrect })),
      finishedAt: Date.now(),
    });
    router.replace('/results');
  }, [state, categoryId, difficulty, recordRun, router]);

  const onAnswer = useCallback(
    (choice: number) => {
      if (state.revealed || !question) return;
      const wasCorrect = choice === question.answer;
      resultFeedback(
        wasCorrect
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Error
      );
      dispatch({ type: 'answer', choice });
    },
    [question, state.revealed]
  );

  const onNext = useCallback(() => {
    tapFeedback(Haptics.ImpactFeedbackStyle.Light);
    dispatch({ type: 'next' });
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  if (!question) {
    // Only reachable in the instant between the last answer and the redirect.
    return <View style={[styles.root, { backgroundColor: theme.background }]} />;
  }

  const stateFor = (choiceIndex: number): ChoiceState => {
    if (!state.revealed) return 'idle';
    if (choiceIndex === question.answer) return 'correct';
    if (choiceIndex === state.selected) return 'incorrect';
    return 'muted';
  };

  const isUrgent = !state.revealed && state.secondsLeft <= 5;
  const isLast = state.index === total - 1;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.headerColumn}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              testID="quiz-close"
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Leave quiz">
              <Icon name="xmark" size={16} color={theme.textSecondary} />
            </Pressable>

            <ThemedText variant="captionStrong" themeColor="textSecondary">
              {category ? category.name : 'Mixed quiz'}
              {difficulty ? ` · ${DIFFICULTY_LABELS[difficulty]}` : ''}
            </ThemedText>

            <View
              style={[
                styles.timer,
                {
                  backgroundColor: withAlpha(isUrgent ? theme.danger : theme.textSecondary, 0.12),
                },
              ]}>
              <Icon
                name="timer"
                size={12}
                color={isUrgent ? theme.danger : theme.textSecondary}
              />
              <ThemedText
                variant="captionStrong"
                color={isUrgent ? theme.danger : theme.textSecondary}
                style={styles.timerText}
                testID="quiz-timer">
                {state.secondsLeft}s
              </ThemedText>
            </View>
          </View>

          <ProgressBar
            value={total === 0 ? 0 : (state.index + (state.revealed ? 1 : 0)) / total}
            color={accent}
            height={5}
            label="Quiz progress"
          />

          <View style={styles.headerRow}>
            <ThemedText variant="caption" themeColor="textTertiary" testID="quiz-progress-text">
              Question {state.index + 1} of {total}
            </ThemedText>
            <ThemedText variant="caption" themeColor="textTertiary" testID="quiz-score">
              {state.score} pts
            </ThemedText>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.six }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Animated.View key={question.id} entering={FadeIn.duration(220)}>
            <ThemedText variant="heading" style={styles.prompt} testID="quiz-question">
              {question.prompt}
            </ThemedText>

            {!difficulty ? (
              <ThemedText variant="caption" themeColor="textTertiary" style={styles.promptMeta}>
                {DIFFICULTY_LABELS[question.difficulty]} ·{' '}
                {POINTS_BY_DIFFICULTY[question.difficulty]} pts
              </ThemedText>
            ) : null}

            <View style={styles.choices}>
              {question.choices.map((choice, index) => (
                <ChoiceRow
                  key={index}
                  index={index}
                  label={choice}
                  state={stateFor(index)}
                  disabled={state.revealed}
                  onPress={() => onAnswer(index)}
                />
              ))}
            </View>
          </Animated.View>

          {state.revealed ? (
            <Animated.View entering={FadeInDown.duration(260).springify()}>
              <Surface
                style={[
                  styles.explanation,
                  {
                    borderColor: withAlpha(
                      state.answers.at(-1)?.wasCorrect ? theme.success : theme.warning,
                      0.4
                    ),
                  },
                ]}
                testID="quiz-explanation">
                <View style={styles.explanationHeader}>
                  <Icon
                    name={
                      state.answers.at(-1)?.wasCorrect
                        ? 'checkmark.circle.fill'
                        : 'lightbulb.fill'
                    }
                    size={16}
                    color={state.answers.at(-1)?.wasCorrect ? theme.success : theme.warning}
                  />
                  <ThemedText
                    variant="captionStrong"
                    color={state.answers.at(-1)?.wasCorrect ? theme.success : theme.warning}>
                    {state.answers.at(-1)?.wasCorrect
                      ? `Correct · +${state.answers.at(-1)?.pointsEarned} pts`
                      : state.timedOut
                        ? 'Time ran out'
                        : 'Not quite'}
                  </ThemedText>
                </View>

                <ThemedText variant="body" themeColor="textSecondary" style={styles.explanationBody}>
                  {question.explanation}
                </ThemedText>
              </Surface>
            </Animated.View>
          ) : null}
        </View>
      </ScrollView>

      {state.revealed ? (
        <Animated.View
          entering={FadeInDown.duration(200)}
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + Spacing.four,
              backgroundColor: theme.background,
              borderTopColor: theme.border,
            },
          ]}>
          <View style={styles.column}>
            <Button
              label={isLast ? 'See results' : 'Next question'}
              icon="arrow.right"
              color={accent}
              onPress={onNext}
              testID="quiz-next"
            />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    alignItems: 'center',
  },
  headerColumn: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
    minWidth: 54,
    justifyContent: 'center',
  },
  timerText: {
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  prompt: {
    marginBottom: Spacing.two,
  },
  promptMeta: {
    marginBottom: Spacing.two,
  },
  choices: {
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  explanation: {
    marginTop: Spacing.four,
    borderWidth: 1,
    gap: Spacing.two,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  explanationBody: {
    marginTop: Spacing.one,
  },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
});
