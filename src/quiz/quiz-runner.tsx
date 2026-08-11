import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { ChoiceRow, type ChoiceState } from '@/components/choice-row';
import { Icon } from '@/components/icon';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { DIFFICULTY_LABELS, POINTS_BY_DIFFICULTY, type Question } from '@/data';
import { useTheme } from '@/hooks/use-theme';
import {
  createQuizState,
  currentQuestion,
  progressRatio,
  quizReducer,
  type QuizConfig,
  type QuizState,
} from './quiz-machine';

const tapFeedback = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(style).catch(() => {});
};

const resultFeedback = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(type).catch(() => {});
};

type QuizRunnerProps = {
  questions: readonly Question[];
  config: QuizConfig;
  /** Shown in the header — a lesson name, or the challenge's category. */
  title: string;
  accent: string;
  /** Fires exactly once, when the run reaches `finished` or `failed`. */
  onFinish: (state: QuizState) => void;
  onLeave: () => void;
  /** Timed runs show a running score; lessons deliberately do not. */
  showScore?: boolean;
  /** Shown under the prompt on runs that mix levels together. */
  showQuestionLevel?: boolean;
};

/**
 * The question-answering surface, shared by lessons, practice, and the timed
 * challenge. Everything mode-specific comes from `config`: the countdown, the
 * hearts row, and whether a miss comes back later in the run.
 */
export function QuizRunner({
  questions,
  config,
  title,
  accent,
  onFinish,
  onLeave,
  showScore = false,
  showQuestionLevel = false,
}: QuizRunnerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [state, dispatch] = useReducer(
    quizReducer,
    { questions, config },
    ({ questions: initial, config: initialConfig }) => createQuizState(initial, initialConfig)
  );

  const scrollRef = useRef<ScrollView>(null);
  /** Guards against handing the same run over twice if effects re-fire. */
  const hasFinished = useRef(false);

  const question = currentQuestion(state);
  const last = state.answers.at(-1);
  const isTimed = state.secondsLeft !== null;

  // Countdown: one interval per question, cleared as soon as the answer shows.
  // `secondsLeft` is deliberately not a dependency — the interval that writes it
  // must survive its own ticks.
  useEffect(() => {
    if (state.revealed || state.status !== 'active' || !isTimed) return;
    const interval = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(interval);
  }, [state.revealed, state.status, state.index, isTimed]);

  useEffect(() => {
    if (state.secondsLeft === 0 && !state.revealed && state.status === 'active') {
      dispatch({ type: 'timeout' });
      resultFeedback(Haptics.NotificationFeedbackType.Warning);
    }
  }, [state.secondsLeft, state.revealed, state.status]);

  useEffect(() => {
    if (state.status === 'active' || hasFinished.current) return;
    hasFinished.current = true;
    onFinish(state);
  }, [state, onFinish]);

  const onAnswer = useCallback(
    (choice: number) => {
      if (state.revealed || !question) return;
      resultFeedback(
        choice === question.answer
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

  const isUrgent =
    !state.revealed && state.secondsLeft !== null && state.secondsLeft <= URGENT_SECONDS;
  /** A re-queued miss can make the queue outlast the plan, so count what is left. */
  const isLast = state.index === state.questions.length - 1;
  const wasCorrect = last?.wasCorrect ?? false;
  const verdictColor = wasCorrect ? theme.success : theme.warning;

  /**
   * True when this question has been asked earlier in the run. The current
   * answer is already in `answers` once revealed, so that one does not count.
   */
  const priorAttempts =
    state.answers.filter((answer) => answer.questionId === question.id).length -
    (state.revealed ? 1 : 0);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.headerColumn}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={onLeave}
              testID="quiz-close"
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Leave quiz">
              <Icon name="xmark" size={16} color={theme.textSecondary} />
            </Pressable>

            <ThemedText variant="captionStrong" themeColor="textSecondary" numberOfLines={1}>
              {title}
            </ThemedText>

            {state.secondsLeft !== null ? (
              <View
                style={[
                  styles.timer,
                  {
                    backgroundColor: withAlpha(isUrgent ? theme.danger : theme.textSecondary, 0.12),
                  },
                ]}>
                <Icon name="timer" size={12} color={isUrgent ? theme.danger : theme.textSecondary} />
                <ThemedText
                  variant="captionStrong"
                  color={isUrgent ? theme.danger : theme.textSecondary}
                  style={styles.tabular}
                  testID="quiz-timer">
                  {state.secondsLeft}s
                </ThemedText>
              </View>
            ) : state.heartsLeft !== null ? (
              <View
                style={styles.hearts}
                testID="quiz-hearts"
                accessible
                accessibilityLabel={`${state.heartsLeft} hearts left`}>
                <Icon name="heart.fill" size={14} color={theme.heart} />
                {/* The count carries its own testID: on iOS a container view
                    exposes no text of its own, so automation has to read the
                    Text node directly. */}
                <ThemedText
                  variant="captionStrong"
                  color={theme.heart}
                  style={styles.tabular}
                  testID="quiz-hearts-value">
                  {state.heartsLeft}
                </ThemedText>
              </View>
            ) : (
              // Holds the close button's counterweight so the title stays centred.
              <View style={styles.timerSpacer} />
            )}
          </View>

          <ProgressBar
            value={progressRatio(state)}
            color={accent}
            height={12}
            label="Lesson progress"
          />

          <View style={styles.headerRow}>
            <ThemedText variant="caption" themeColor="textTertiary" testID="quiz-progress-text">
              Question {state.index + 1} of {state.questions.length}
            </ThemedText>
            {showScore ? (
              <ThemedText variant="caption" themeColor="textTertiary" testID="quiz-score">
                {state.score} pts
              </ThemedText>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Animated.View key={`${question.id}-${state.index}`} entering={FadeIn.duration(220)}>
            {priorAttempts > 0 ? (
              <View style={styles.secondLook}>
                <Icon name="arrow.counterclockwise" size={12} color={theme.warning} />
                <ThemedText variant="overline" color={theme.warning}>
                  Second look
                </ThemedText>
              </View>
            ) : null}

            <ThemedText variant="heading" style={styles.prompt} testID="quiz-question">
              {question.prompt}
            </ThemedText>

            {showQuestionLevel ? (
              <ThemedText variant="caption" themeColor="textTertiary" style={styles.promptMeta}>
                {DIFFICULTY_LABELS[question.difficulty]}
                {showScore ? ` · ${POINTS_BY_DIFFICULTY[question.difficulty]} pts` : ''}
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
                style={[styles.explanation, { borderColor: withAlpha(verdictColor, 0.4) }]}
                testID="quiz-explanation">
                <View style={styles.explanationHeader}>
                  <Icon
                    name={wasCorrect ? 'checkmark.circle.fill' : 'lightbulb.fill'}
                    size={16}
                    color={verdictColor}
                  />
                  <ThemedText variant="captionStrong" color={verdictColor}>
                    {wasCorrect
                      ? showScore
                        ? `Correct · +${last?.pointsEarned} pts`
                        : 'Correct'
                      : state.timedOut
                        ? 'Time ran out'
                        : 'Not quite'}
                  </ThemedText>
                </View>

                <ThemedText
                  variant="body"
                  themeColor="textSecondary"
                  style={styles.explanationBody}>
                  {question.explanation}
                </ThemedText>

                {!wasCorrect && config.requeueMistakes && !last?.isRetry ? (
                  <ThemedText variant="caption" themeColor="textTertiary">
                    You will see this one again before the end.
                  </ThemedText>
                ) : null}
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
              label={
                state.heartsLeft === 0
                  ? 'Out of hearts'
                  : isLast
                    ? showScore
                      ? 'See results'
                      : 'Finish'
                    : 'Continue'
              }
              icon="arrow.right"
              color={wasCorrect ? accent : theme.warning}
              onPress={onNext}
              testID="quiz-next"
            />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Seconds at which the clock turns red. */
const URGENT_SECONDS = 5;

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
  timerSpacer: {
    width: 16,
  },
  hearts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minWidth: 40,
    justifyContent: 'flex-end',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  secondLook: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 1,
    marginBottom: Spacing.two,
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
