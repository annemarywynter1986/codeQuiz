import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Button } from '@/components/button';
import { PressableCard } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  CATEGORY_BY_ID,
  countFor,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  POINTS_BY_DIFFICULTY,
  SECONDS_BY_DIFFICULTY,
  type CategoryId,
  type Difficulty,
} from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { bestScoreFor } from '@/store/progress-state';
import { useProgress } from '@/store/progress-provider';

const LEVEL_ICON: Record<Difficulty, SFSymbol> = {
  easy: 'star.fill',
  medium: 'flame.fill',
  hard: 'bolt.fill',
};

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { progress } = useProgress();

  const category = useMemo(() => CATEGORY_BY_ID[id as CategoryId], [id]);

  if (!category) {
    return (
      <Screen scroll={false}>
        <View style={styles.missing}>
          <ThemedText variant="heading">Category not found</ThemedText>
          <Button label="Back" variant="secondary" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const accent = resolveAccent(category.accent);
  const total = countFor(category.id);

  return (
    <Screen>
      <Pressable
        onPress={() => router.back()}
        style={styles.back}
        testID="category-back"
        accessibilityRole="button"
        accessibilityLabel="Back">
        <Icon name="chevron.left" size={15} color={theme.tint} />
        <ThemedText variant="captionStrong" color={theme.tint}>
          Categories
        </ThemedText>
      </Pressable>

      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: withAlpha(accent, 0.14) }]}>
          <Icon name={category.symbol} size={28} color={accent} />
        </View>
        <ThemedText variant="title">{category.name}</ThemedText>
        <ThemedText variant="body" themeColor="textSecondary">
          {category.blurb}
        </ThemedText>
      </View>

      <View style={styles.levels}>
        <ThemedText variant="overline" themeColor="textTertiary">
          Choose a level
        </ThemedText>

        {DIFFICULTIES.map((difficulty) => {
          const count = countFor(category.id, difficulty);
          const best = bestScoreFor(progress, category.id, difficulty);
          const maxPossible = count * POINTS_BY_DIFFICULTY[difficulty];

          return (
            <PressableCard
              key={difficulty}
              testID={`level-${difficulty}`}
              onPress={() =>
                router.push(`/quiz?category=${category.id}&difficulty=${difficulty}`)
              }
              accessibilityLabel={`${DIFFICULTY_LABELS[difficulty]} level`}
              accessibilityHint={`${count} questions, ${SECONDS_BY_DIFFICULTY[difficulty]} seconds each.`}>
              <View style={styles.levelRow}>
                <View style={[styles.levelIcon, { backgroundColor: withAlpha(accent, 0.14) }]}>
                  <Icon name={LEVEL_ICON[difficulty]} size={16} color={accent} />
                </View>
                <View style={styles.levelText}>
                  <ThemedText variant="bodyStrong">{DIFFICULTY_LABELS[difficulty]}</ThemedText>
                  <ThemedText variant="caption" themeColor="textSecondary">
                    {count} questions · {SECONDS_BY_DIFFICULTY[difficulty]}s each ·{' '}
                    {POINTS_BY_DIFFICULTY[difficulty]} pts
                  </ThemedText>
                </View>
                <Icon name="chevron.right" size={14} color={theme.textTertiary} />
              </View>

              {best > 0 ? (
                <View style={styles.best}>
                  <ProgressBar
                    value={maxPossible === 0 ? 0 : best / maxPossible}
                    color={accent}
                    height={6}
                    animate={false}
                    label={`${DIFFICULTY_LABELS[difficulty]} best score`}
                  />
                  <ThemedText variant="caption" themeColor="textTertiary">
                    Best {best} of {maxPossible} pts
                  </ThemedText>
                </View>
              ) : null}
            </PressableCard>
          );
        })}
      </View>

      <View style={styles.allLevels}>
        <Button
          label={`Take all ${total} questions`}
          icon="arrow.right"
          color={accent}
          onPress={() => router.push(`/quiz?category=${category.id}&difficulty=all`)}
          testID="level-all"
        />
        <ThemedText variant="caption" themeColor="textTertiary" style={styles.centered}>
          Runs easy → medium → hard in one sitting
        </ThemedText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  missing: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.four,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
  },
  header: {
    gap: Spacing.two,
    marginTop: Spacing.three,
    marginBottom: Spacing.six,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  levels: {
    gap: Spacing.three,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  levelIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelText: {
    flex: 1,
    gap: 1,
  },
  best: {
    marginTop: Spacing.three,
    gap: Spacing.two - 2,
  },
  allLevels: {
    marginTop: Spacing.six,
    gap: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
});
