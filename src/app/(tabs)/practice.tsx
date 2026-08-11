import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableCard } from '@/components/card';
import { CategoryCard } from '@/components/category-card';
import { Icon } from '@/components/icon';
import { withAlpha } from '@/components/pill';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { CATEGORIES, countFor, MIXED_QUIZ_LENGTH } from '@/data';
import { useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';
import { accuracyByCategory, mistakeQuestionIds } from '@/store/progress-state';

/**
 * Everything outside the path: the mistakes deck, the timed challenge, and the
 * free-play category picker for anyone who wants to drill one type directly.
 */
export default function PracticeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { progress } = useProgress();

  const categoryAccuracy = useMemo(() => accuracyByCategory(progress), [progress]);
  const deckSize = useMemo(() => mistakeQuestionIds(progress).length, [progress]);

  return (
    <Screen bottomInset={BottomTabInset}>
      <View style={styles.header}>
        <ThemedText variant="overline" themeColor="textTertiary">
          Practice
        </ThemedText>
        <ThemedText variant="display">Drill the weak spots.</ThemedText>
        <ThemedText variant="body" themeColor="textSecondary">
          Practice never costs a heart — and a clean round hands one back.
        </ThemedText>
      </View>

      <PressableCard
        onPress={() => router.push('/lesson?mode=practice')}
        disabled={deckSize === 0}
        testID="start-practice"
        accessibilityLabel="Practise your mistakes"
        accessibilityHint={
          deckSize === 0
            ? 'Nothing in your deck yet.'
            : `${deckSize} questions waiting to be drilled.`
        }
        style={[styles.card, { borderColor: withAlpha(theme.tint, 0.35) }]}>
        <View style={styles.cardRow}>
          <View style={[styles.cardIcon, { backgroundColor: withAlpha(theme.tint, 0.14) }]}>
            <Icon name="arrow.counterclockwise" size={22} color={theme.tint} />
          </View>
          <View style={styles.cardText}>
            <ThemedText variant="heading">Practise mistakes</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary" testID="practice-deck-size">
              {deckSize === 0
                ? 'Nothing outstanding — miss something and it lands here.'
                : `${deckSize} question${deckSize === 1 ? '' : 's'} in your deck`}
            </ThemedText>
          </View>
          <Icon name="chevron.right" size={14} color={theme.textTertiary} />
        </View>
      </PressableCard>

      <PressableCard
        onPress={() => router.push('/quiz?category=mixed&difficulty=all')}
        testID="start-mixed-quiz"
        accessibilityLabel="Start a timed challenge"
        accessibilityHint={`${MIXED_QUIZ_LENGTH} questions against the clock, drawn from every category.`}
        style={[styles.card, styles.spaced, { borderColor: withAlpha(theme.warning, 0.35) }]}>
        <View style={styles.cardRow}>
          <View style={[styles.cardIcon, { backgroundColor: withAlpha(theme.warning, 0.14) }]}>
            <Icon name="timer" size={22} color={theme.warning} />
          </View>
          <View style={styles.cardText}>
            <ThemedText variant="heading">Timed challenge</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary">
              {MIXED_QUIZ_LENGTH} questions on the clock, scored for the leaderboard
            </ThemedText>
          </View>
          <Icon name="chevron.right" size={14} color={theme.textTertiary} />
        </View>
      </PressableCard>

      <View style={styles.sectionHeader}>
        <ThemedText variant="heading">Free play by type</ThemedText>
        <ThemedText variant="caption" themeColor="textTertiary">
          No hearts, no unlocking — pick a level and go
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  card: {
    borderWidth: 1,
  },
  spaced: {
    marginTop: Spacing.three,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    gap: 1,
  },
  sectionHeader: {
    marginTop: Spacing.six,
    marginBottom: Spacing.three,
    gap: 1,
  },
  list: {
    gap: Spacing.three,
  },
});
