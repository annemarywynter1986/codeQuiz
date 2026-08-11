import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { StatTile } from '@/components/stat-tile';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { CATEGORIES, DIFFICULTIES, DIFFICULTY_LABELS, LESSONS, TOTAL_CROWNS } from '@/data';
import { useNow } from '@/hooks/use-now';
import { useAccent, useTheme } from '@/hooks/use-theme';
import {
  accuracyByCategory,
  accuracyByDifficulty,
  DAILY_GOAL_OPTIONS,
  dailyXp,
  effectiveStreak,
  heartsAvailable,
  HEARTS_MAX,
  lessonsCompleted,
  mostMissedQuestions,
  msUntilNextHeart,
  overallAccuracy,
  totalCrowns,
} from '@/store/progress-state';
import { useProgress } from '@/store/progress-provider';

export default function StatsScreen() {
  const theme = useTheme();
  const resolveAccent = useAccent();
  const now = useNow();
  const { progress, resetProgress, chooseDailyGoal } = useProgress();
  const [confirmingReset, setConfirmingReset] = useState(false);

  const overall = useMemo(() => overallAccuracy(progress), [progress]);
  const byCategory = useMemo(() => accuracyByCategory(progress), [progress]);
  const byDifficulty = useMemo(() => accuracyByDifficulty(progress), [progress]);
  const missed = useMemo(() => mostMissedQuestions(progress, 5), [progress]);

  const hasHistory = overall.seen > 0;
  const streak = effectiveStreak(progress, now);
  const hearts = heartsAvailable(progress, now);
  const refillMs = msUntilNextHeart(progress, now);
  const today = dailyXp(progress, now);

  return (
    <Screen bottomInset={BottomTabInset}>
      <View style={styles.header}>
        <ThemedText variant="overline" themeColor="textTertiary">
          Your progress
        </ThemedText>
        <ThemedText variant="title">Profile</ThemedText>
      </View>

      <View style={styles.tiles}>
        <StatTile
          label="Total XP"
          value={`${progress.xp}`}
          icon="bolt.fill"
          color={theme.xp}
          detail={`${today} today`}
          testID="stat-xp"
        />
        <StatTile
          label="Day streak"
          value={`${streak}`}
          detail={`Best ${progress.longestStreak}`}
          icon="flame.fill"
          color={theme.streak}
          testID="stat-streak"
        />
        <StatTile
          label="Crowns"
          value={`${totalCrowns(progress)}`}
          detail={`of ${TOTAL_CROWNS}`}
          icon="crown.fill"
          color={theme.xp}
          testID="stat-crowns"
        />
        <StatTile
          label="Lessons cleared"
          value={`${lessonsCompleted(progress)}`}
          detail={`of ${LESSONS.length}`}
          icon="checkmark.seal.fill"
          color={theme.tint}
          testID="stat-lessons"
        />
        <StatTile
          label="Hearts"
          value={`${hearts}`}
          detail={
            refillMs === null
              ? 'full'
              : `+1 in ${Math.max(1, Math.ceil(refillMs / 60_000))} min`
          }
          icon="heart.fill"
          color={theme.heart}
          testID="stat-hearts"
        />
      </View>

      <View style={styles.section}>
        <ThemedText variant="heading">Daily goal</ThemedText>
        <ThemedText variant="caption" themeColor="textTertiary">
          Hit it to keep your streak alive. {today} of {progress.dailyGoal} XP today.
        </ThemedText>
        <View style={styles.goalRow}>
          {DAILY_GOAL_OPTIONS.map((option) => {
            const selected = progress.dailyGoal === option;
            return (
              <Pressable
                key={option}
                onPress={() => chooseDailyGoal(option)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${option} XP a day`}
                testID={`goal-${option}`}
                style={[
                  styles.goalOption,
                  {
                    backgroundColor: selected ? withAlpha(theme.xp, 0.16) : theme.surface,
                    borderColor: selected ? theme.xp : theme.border,
                  },
                ]}>
                <ThemedText
                  variant="captionStrong"
                  color={selected ? theme.xp : theme.textSecondary}>
                  {option} XP
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {hearts < HEARTS_MAX ? (
          <ThemedText variant="caption" themeColor="textTertiary">
            Hearts refill on their own, or clear a round of practice without a miss to earn one
            back.
          </ThemedText>
        ) : null}
      </View>

      {!hasHistory ? (
        <Surface style={[styles.emptyCard, styles.section]} testID="stats-empty">
          <Icon name="chart.bar.fill" size={24} color={theme.textTertiary} />
          <ThemedText variant="bodyStrong">Nothing tracked yet</ThemedText>
          <ThemedText variant="caption" themeColor="textSecondary">
            Finish a lesson and your accuracy, weakest topics, and most-missed questions will show
            up here.
          </ThemedText>
        </Surface>
      ) : (
        <>
          <View style={[styles.tiles, styles.section]}>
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
              label="Timed runs"
              value={`${progress.runs.length}`}
              icon="flag.checkered"
              testID="stat-runs"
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
  goalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  goalOption: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three - 1,
    borderRadius: Radius.pill,
    borderWidth: 1,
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
