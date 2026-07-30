import { StyleSheet, View } from 'react-native';

import { PressableCard } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import type { Category } from '@/data';
import { useAccent, useTheme } from '@/hooks/use-theme';
import type { Accuracy } from '@/store/progress-state';

type CategoryCardProps = {
  category: Category;
  questionCount: number;
  accuracy: Accuracy;
  onPress: () => void;
};

export function CategoryCard({
  category,
  questionCount,
  accuracy,
  onPress,
}: CategoryCardProps) {
  const theme = useTheme();
  const resolveAccent = useAccent();
  const accent = resolveAccent(category.accent);

  const hasHistory = accuracy.ratio !== null;
  const percent = hasHistory ? Math.round(accuracy.ratio! * 100) : null;

  return (
    <PressableCard
      onPress={onPress}
      testID={`category-card-${category.id}`}
      accessibilityLabel={category.name}
      accessibilityHint={
        hasHistory
          ? `${questionCount} questions. Your accuracy so far is ${percent} percent.`
          : `${questionCount} questions. Not attempted yet.`
      }>
      <View style={styles.row}>
        <View style={[styles.iconWell, { backgroundColor: withAlpha(accent, 0.14) }]}>
          <Icon name={category.symbol} size={22} color={accent} />
        </View>

        <View style={styles.text}>
          <ThemedText variant="bodyStrong">{category.name}</ThemedText>
          <ThemedText variant="caption" themeColor="textSecondary" style={styles.blurb}>
            {category.blurb}
          </ThemedText>
        </View>

        <Icon name="chevron.right" size={14} color={theme.textTertiary} />
      </View>

      <View style={styles.footer}>
        <ProgressBar
          value={accuracy.ratio ?? 0}
          color={accent}
          height={6}
          animate={false}
          label={`${category.name} accuracy`}
        />
        <ThemedText variant="caption" themeColor="textTertiary" style={styles.meta}>
          {hasHistory
            ? `${percent}% correct · ${accuracy.seen} answered`
            : `${questionCount} questions · not started`}
        </ThemedText>
      </View>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconWell: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 1,
  },
  blurb: {
    // The blurb is secondary; let it wrap rather than truncate.
    flexShrink: 1,
  },
  footer: {
    marginTop: Spacing.three,
    gap: Spacing.two - 2,
  },
  meta: {
    fontVariant: ['tabular-nums'],
  },
});
