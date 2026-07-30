import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { PressableCard } from '@/components/card';
import { CategoryCard } from '@/components/category-card';
import { withAlpha } from '@/components/pill';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { ALL_QUESTIONS, CATEGORIES, countFor, MIXED_QUIZ_LENGTH } from '@/data';
import { useTheme } from '@/hooks/use-theme';
import { accuracyByCategory, overallAccuracy } from '@/store/progress-state';
import { useProgress } from '@/store/progress-provider';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { progress } = useProgress();

  const categoryAccuracy = useMemo(() => accuracyByCategory(progress), [progress]);
  const overall = useMemo(() => overallAccuracy(progress), [progress]);

  return (
    <Screen bottomInset={BottomTabInset}>
      <View style={styles.header}>
        <ThemedText variant="overline" themeColor="textTertiary">
          QA Testing Types
        </ThemedText>
        <ThemedText variant="display">Know your test types.</ThemedText>
        <ThemedText variant="body" themeColor="textSecondary">
          {ALL_QUESTIONS.length} scenario questions across {CATEGORIES.length} categories, each with
          an explanation of why the answer is right.
        </ThemedText>
      </View>

      <PressableCard
        onPress={() => router.push('/quiz?category=mixed&difficulty=all')}
        testID="start-mixed-quiz"
        accessibilityLabel="Start a mixed quiz"
        accessibilityHint={`${MIXED_QUIZ_LENGTH} questions drawn from every category, ramping from easy to hard.`}
        style={[styles.hero, { borderColor: withAlpha(theme.tint, 0.35) }]}>
        <View style={styles.heroRow}>
          <View style={[styles.heroIcon, { backgroundColor: withAlpha(theme.tint, 0.14) }]}>
            <Icon name="shuffle" size={22} color={theme.tint} />
          </View>
          <View style={styles.heroText}>
            <ThemedText variant="heading">Mixed quiz</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary">
              {MIXED_QUIZ_LENGTH} questions, easy → hard, every category
            </ThemedText>
          </View>
          <Icon name="chevron.right" size={14} color={theme.textTertiary} />
        </View>
      </PressableCard>

      {overall.ratio !== null ? (
        <View style={styles.summary}>
          <Icon name="flame.fill" size={14} color={theme.warning} />
          <ThemedText variant="caption" themeColor="textSecondary">
            {progress.currentStreak > 0
              ? `${progress.currentStreak}-day streak · `
              : ''}
            {Math.round(overall.ratio * 100)}% correct across {overall.seen} answers
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <ThemedText variant="heading">Categories</ThemedText>
        <ThemedText variant="caption" themeColor="textTertiary">
          Pick a level inside each
        </ThemedText>
      </View>

      <View style={styles.list}>
        {CATEGORIES.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            questionCount={countFor(category.id)}
            accuracy={categoryAccuracy[category.id]}
            onPress={() => router.push(`/category/${category.id}`)}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Button
          label="View your progress"
          variant="secondary"
          icon="chart.bar.fill"
          onPress={() => router.push('/stats')}
          testID="go-to-stats"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  hero: {
    borderWidth: 1,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 1,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.one,
  },
  sectionHeader: {
    marginTop: Spacing.six,
    marginBottom: Spacing.three,
    gap: 1,
  },
  list: {
    gap: Spacing.three,
  },
  footer: {
    marginTop: Spacing.five,
  },
});
