import { StyleSheet, View } from 'react-native';

import { Surface } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { CATEGORY_BY_ID, DIFFICULTY_LABELS } from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';

const MEDAL_COLORS = ['#D4A017', '#9DA3AA', '#B87333'];

const formatDate = (epochMs: number) =>
  new Date(epochMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export default function LeaderboardScreen() {
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { progress } = useProgress();

  const entries = progress.leaderboard;

  return (
    <Screen bottomInset={BottomTabInset}>
      <View style={styles.header}>
        <ThemedText variant="overline" themeColor="textTertiary">
          Saved on this device
        </ThemedText>
        <ThemedText variant="title">Scores</ThemedText>
      </View>

      {entries.length === 0 ? (
        <Surface style={styles.emptyCard} testID="leaderboard-empty">
          <Icon name="trophy.fill" size={24} color={theme.textTertiary} />
          <ThemedText variant="bodyStrong">No scores yet</ThemedText>
          <ThemedText variant="caption" themeColor="textSecondary" style={styles.centered}>
            Finish a quiz and save your score to start a leaderboard.
          </ThemedText>
        </Surface>
      ) : (
        <Surface style={styles.list} testID="leaderboard-list">
          {entries.map((entry, index) => {
            const category = entry.categoryId ? CATEGORY_BY_ID[entry.categoryId] : null;
            const accent = category ? resolveAccent(category.accent) : theme.tint;
            const medal = MEDAL_COLORS[index];

            return (
              <View
                key={entry.id}
                testID={`leaderboard-row-${index}`}
                style={[
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: theme.border,
                  },
                ]}>
                <View
                  style={[
                    styles.rank,
                    { backgroundColor: withAlpha(medal ?? theme.textSecondary, 0.16) },
                  ]}>
                  <ThemedText variant="captionStrong" color={medal ?? theme.textSecondary}>
                    {index + 1}
                  </ThemedText>
                </View>

                <View style={styles.details}>
                  <ThemedText
                    variant="bodyStrong"
                    numberOfLines={1}
                    testID={`leaderboard-name-${index}`}>
                    {entry.name}
                  </ThemedText>
                  <ThemedText variant="caption" themeColor="textTertiary">
                    {category ? category.name : 'Mixed quiz'}
                    {entry.difficulty ? ` · ${DIFFICULTY_LABELS[entry.difficulty]}` : ''} ·{' '}
                    {formatDate(entry.finishedAt)}
                  </ThemedText>
                </View>

                <ThemedText
                  variant="bodyStrong"
                  color={accent}
                  style={styles.score}
                  testID={`leaderboard-score-${index}`}>
                  {entry.score}
                </ThemedText>
              </View>
            );
          })}
        </Surface>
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
  centered: {
    textAlign: 'center',
  },
  list: {
    padding: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  rank: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    gap: 1,
  },
  score: {
    fontVariant: ['tabular-nums'],
  },
});
