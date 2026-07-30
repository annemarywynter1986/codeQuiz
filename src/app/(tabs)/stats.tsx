import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { StatTile } from '@/components/stat-tile';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { CATEGORIES, DIFFICULTIES, DIFFICULTY_LABELS } from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import {
  accuracyByCategory,
  accuracyByDifficulty,
  mostMissedQuestions,
  overallAccuracy,
} from '@/store/progress-state';
import { useProgress } from '@/store/progress-provider';

export default function StatsScreen() {
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { progress, resetProgress } = useProgress();
  const [confirmingReset, setConfirmingReset] = useState(false);

  const overall = useMemo(() => overallAccuracy(progress), [progress]);
  const byCategory = useMemo(() => accuracyByCategory(progress), [progress]);
  const byDifficulty = useMemo(() => accuracyByDifficulty(progress), [progress]);
  const missed = useMemo(() => mostMissedQuestions(progress, 5), [progress]);

  const hasHistory = overall.seen > 0;

  return (
    <Screen bottomInset={BottomTabInset}>
      <View style={styles.header}>
        <ThemedText variant="overline" themeColor="textTertiary">
          Your progress
        </ThemedText>
        <ThemedText variant="title">Progress</ThemedText>
      </View>

      {!hasHistory ? (
        <Surface style={styles.emptyCard} testID="stats-empty">
          <Icon name="chart.bar.fill" size={24} color={theme.textTertiary} />
          <ThemedText variant="bodyStrong">Nothing tracked yet</ThemedText>
          <ThemedText variant="caption" themeColor="textSecondary">
            Finish a quiz and your accuracy, streak, and weakest topics will show up here.
          </ThemedText>
        </Surface>
      ) : (
        <>
          <View style={styles.tiles}>
            <StatTile
              label="Overall accuracy"
              value={`${Math.round((overall.ratio ?? 0) * 100)}%`}
              icon="percent"
              testID="stat-accuracy"
            />
            <StatTile
              label="Answers given"
              value={`${overall.seen}`}
              icon="checklist"
              testID="stat-answers"
            />
            <StatTile
              label="Quizzes done"
              value={`${progress.runs.length}`}
              icon="flag.checkered"
              testID="stat-runs"
            />
            <StatTile
              label="Day streak"
              value={`${progress.currentStreak}`}
              detail={`Best ${progress.longestStreak}`}
              icon="flame.fill"
              color={theme.warning}
              testID="stat-streak"
            />
          </View>

          <View style={styles.section}>
            <ThemedText variant="heading">By level</ThemedText>
            <Surface style={styles.levelCard}>
              {DIFFICULTIES.map((difficulty, index) => {
                const accuracy = byDifficulty[difficulty];
                return (
                  <View
                    key={difficulty}
                    style={[
                      styles.levelRow,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                    ]}>
                    <View style={styles.levelLabel}>
                      <ThemedText variant="bodyStrong">{DIFFICULTY_LABELS[difficulty]}</ThemedText>
                      <ThemedText variant="caption" themeColor="textTertiary">
                        {accuracy.seen === 0
                          ? 'Not attempted'
                          : `${accuracy.correct}/${accuracy.seen} correct`}
                      </ThemedText>
                    </View>
                    <View style={styles.levelBar}>
                      <ProgressBar
                        value={accuracy.ratio ?? 0}
                        height={6}
                        animate={false}
                        label={`${DIFFICULTY_LABELS[difficulty]} accuracy`}
                      />
                    </View>
                    <ThemedText variant="captionStrong" style={styles.levelPercent}>
                      {accuracy.ratio === null ? '—' : `${Math.round(accuracy.ratio * 100)}%`}
                    </ThemedText>
                  </View>
                );
              })}
            </Surface>
          </View>

          <View style={styles.section}>
            <ThemedText variant="heading">By category</ThemedText>
            <Surface style={styles.levelCard}>
              {CATEGORIES.map((category, index) => {
                const accuracy = byCategory[category.id];
                const accent = resolveAccent(category.accent);
                return (
                  <View
                    key={category.id}
                    style={[
                      styles.levelRow,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                    ]}>
                    <View style={[styles.categoryIcon, { backgroundColor: withAlpha(accent, 0.14) }]}>
                      <Icon name={category.symbol} size={13} color={accent} />
                    </View>
                    <View style={styles.levelLabel}>
                      <ThemedText variant="captionStrong">{category.name}</ThemedText>
                    </View>
                    <View style={styles.levelBar}>
                      <ProgressBar
                        value={accuracy.ratio ?? 0}
                        color={accent}
                        height={6}
                        animate={false}
                        label={`${category.name} accuracy`}
                      />
                    </View>
                    <ThemedText variant="captionStrong" style={styles.levelPercent}>
                      {accuracy.ratio === null ? '—' : `${Math.round(accuracy.ratio * 100)}%`}
                    </ThemedText>
                  </View>
                );
              })}
            </Surface>
          </View>

          {missed.length > 0 ? (
            <View style={styles.section} testID="stats-most-missed">
              <ThemedText variant="heading">Most missed</ThemedText>
              <ThemedText variant="caption" themeColor="textTertiary">
                The questions costing you the most points
              </ThemedText>
              {missed.map((entry) => (
                <Surface key={entry.question!.id} style={styles.missCard}>
                  <ThemedText variant="captionStrong" themeColor="textSecondary">
                    {entry.question!.prompt}
                  </ThemedText>
                  <View style={styles.missMeta}>
                    <Icon name="xmark.circle.fill" size={13} color={theme.danger} />
                    <ThemedText variant="caption" themeColor="textTertiary">
                      Missed {entry.wrong} of {entry.seen}
                    </ThemedText>
                  </View>
                  <ThemedText variant="caption" themeColor="textSecondary">
                    {entry.question!.explanation}
                  </ThemedText>
                </Surface>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            {confirmingReset ? (
              <Surface style={styles.resetCard}>
                <ThemedText variant="bodyStrong">Reset all progress?</ThemedText>
                <ThemedText variant="caption" themeColor="textSecondary">
                  This clears your accuracy history, streak, and saved scores on this device. It
                  cannot be undone.
                </ThemedText>
                <View style={styles.resetActions}>
                  <Button
                    label="Yes, reset everything"
                    color={theme.danger}
                    onPress={() => {
                      resetProgress();
                      setConfirmingReset(false);
                    }}
                    testID="stats-reset-confirm"
                  />
                  <Button
                    label="Cancel"
                    variant="secondary"
                    onPress={() => setConfirmingReset(false)}
                    testID="stats-reset-cancel"
                  />
                </View>
              </Surface>
            ) : (
              <Button
                label="Reset progress"
                variant="ghost"
                icon="trash.fill"
                color={theme.danger}
                onPress={() => setConfirmingReset(true)}
                testID="stats-reset"
              />
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.one,
    marginBottom: Spacing.five,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.six,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  section: {
    marginTop: Spacing.six,
    gap: Spacing.three,
  },
  levelCard: {
    padding: 0,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  categoryIcon: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelLabel: {
    flex: 1,
    gap: 1,
  },
  levelBar: {
    width: 70,
  },
  levelPercent: {
    width: 40,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  missCard: {
    gap: Spacing.two,
  },
  missMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  resetCard: {
    gap: Spacing.two,
  },
  resetActions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
