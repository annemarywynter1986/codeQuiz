import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_BY_ID, DIFFICULTY_LABELS, QUESTION_BY_ID } from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';

/** Feedback bands for the final accuracy, best band first. */
const BANDS = [
  { min: 0.9, title: 'Outstanding', note: 'You could teach this material.' },
  { min: 0.75, title: 'Strong', note: 'Solid grasp — tighten up the misses below.' },
  { min: 0.5, title: 'Getting there', note: 'The explanations below are where the value is.' },
  { min: 0, title: 'Worth another run', note: 'Read each explanation, then try the level again.' },
] as const;

export default function ResultsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { lastRun, saveLeaderboardEntry } = useProgress();
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);

  const category = lastRun?.categoryId ? CATEGORY_BY_ID[lastRun.categoryId] : null;
  const accent = category ? resolveAccent(category.accent) : theme.tint;

  const summary = useMemo(() => {
    if (!lastRun) return null;
    const correct = lastRun.answers.filter((answer) => answer.wasCorrect).length;
    const total = lastRun.answers.length;
    const ratio = total === 0 ? 0 : correct / total;
    const band = BANDS.find((candidate) => ratio >= candidate.min) ?? BANDS[BANDS.length - 1];
    return { correct, total, ratio, band };
  }, [lastRun]);

  if (!lastRun || !summary) {
    return (
      <Screen scroll={false}>
        <View style={styles.empty}>
          <ThemedText variant="heading">No recent quiz</ThemedText>
          <ThemedText variant="body" themeColor="textSecondary">
            Finish a quiz to see your results here.
          </ThemedText>
          <Button label="Back to categories" onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  const missed = lastRun.answers
    .filter((answer) => !answer.wasCorrect)
    .map((answer) => QUESTION_BY_ID.get(answer.questionId))
    .filter((question): question is NonNullable<typeof question> => question !== undefined);

  const onSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    saveLeaderboardEntry({
      name: trimmed,
      score: lastRun.score,
      categoryId: lastRun.categoryId,
      difficulty: lastRun.difficulty,
      finishedAt: lastRun.finishedAt,
    });
    setSaved(true);
  };

  return (
    <Screen>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: withAlpha(accent, 0.14) }]}>
          <Icon
            name={summary.ratio >= 0.75 ? 'trophy.fill' : 'checkmark.seal.fill'}
            size={30}
            color={accent}
          />
        </View>

        <ThemedText variant="overline" themeColor="textTertiary">
          {category ? category.name : 'Mixed quiz'}
          {lastRun.difficulty ? ` · ${DIFFICULTY_LABELS[lastRun.difficulty]}` : ''}
        </ThemedText>

        {/* Score and maximum are siblings rather than nested, so each reads as
            its own value to assistive tech and to the test suite. */}
        <View style={styles.scoreRow}>
          <ThemedText variant="display" testID="results-score">
            {lastRun.score}
          </ThemedText>
          <ThemedText variant="heading" themeColor="textTertiary" testID="results-max-score">
            / {lastRun.maxScore} pts
          </ThemedText>
        </View>

        <ThemedText variant="body" themeColor="textSecondary" testID="results-accuracy">
          {summary.correct} of {summary.total} correct · {Math.round(summary.ratio * 100)}%
        </ThemedText>

        <View style={styles.heroBar}>
          <ProgressBar value={summary.ratio} color={accent} height={8} label="Final accuracy" />
        </View>

        <ThemedText variant="bodyStrong" style={styles.bandTitle}>
          {summary.band.title}
        </ThemedText>
        <ThemedText variant="caption" themeColor="textSecondary" style={styles.centered}>
          {summary.band.note}
        </ThemedText>
      </Animated.View>

      <Surface style={styles.saveCard}>
        <ThemedText variant="bodyStrong">
          {saved ? 'Score saved' : 'Save this score'}
        </ThemedText>
        {saved ? (
          <ThemedText variant="caption" themeColor="textSecondary">
            Added to your leaderboard on this device.
          </ThemedText>
        ) : (
          <>
            <ThemedText variant="caption" themeColor="textSecondary">
              Add a name to keep it on your local leaderboard.
            </ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor={theme.textTertiary}
              maxLength={24}
              returnKeyType="done"
              onSubmitEditing={onSave}
              testID="results-name-input"
              accessibilityLabel="Your name"
              style={[
                styles.input,
                { backgroundColor: theme.well, color: theme.text, borderColor: theme.border },
              ]}
            />
            <Button
              label="Save score"
              onPress={onSave}
              disabled={name.trim().length === 0}
              color={accent}
              testID="results-save"
            />
          </>
        )}
      </Surface>

      {/* Actions come before the review list: on a phone a run with several
          misses pushes them off the bottom of a long scroll otherwise. */}
      <View style={styles.actions}>
        <Button
          label="Try again"
          icon="arrow.clockwise"
          color={accent}
          onPress={() =>
            router.replace(
              `/quiz?category=${lastRun.categoryId ?? 'mixed'}&difficulty=${lastRun.difficulty ?? 'all'}`
            )
          }
          testID="results-retry"
        />
        <Button
          label="Back to categories"
          variant="secondary"
          onPress={() => router.replace('/')}
          testID="results-home"
        />
      </View>

      {missed.length > 0 ? (
        <View style={styles.review}>
          <ThemedText variant="heading">Review your misses</ThemedText>
          <ThemedText variant="caption" themeColor="textTertiary">
            {missed.length} to revisit
          </ThemedText>

          {missed.map((question) => (
            <Surface key={question.id} style={styles.missCard} testID={`miss-${question.id}`}>
              <ThemedText variant="captionStrong" themeColor="textSecondary">
                {question.prompt}
              </ThemedText>
              <View style={styles.answerRow}>
                <Icon name="checkmark.circle.fill" size={15} color={theme.success} />
                <ThemedText variant="captionStrong" color={theme.success} style={styles.answerText}>
                  {question.choices[question.answer]}
                </ThemedText>
              </View>
              <ThemedText variant="caption" themeColor="textSecondary">
                {question.explanation}
              </ThemedText>
            </Surface>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  heroBar: {
    width: '100%',
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },
  bandTitle: {
    marginTop: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
  saveCard: {
    gap: Spacing.two,
  },
  input: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
  },
  review: {
    marginTop: Spacing.six,
    gap: Spacing.three,
  },
  missCard: {
    gap: Spacing.two,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  answerText: {
    flex: 1,
  },
  actions: {
    marginTop: Spacing.six,
    gap: Spacing.two,
  },
});
