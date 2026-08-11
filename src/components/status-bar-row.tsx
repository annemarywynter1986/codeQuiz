import { StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Icon } from '@/components/icon';
import { withAlpha } from '@/components/pill';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StatusChipProps = {
  icon: SFSymbol;
  value: string;
  color: string;
  /** Dims the chip when the thing it counts has run out. */
  spent?: boolean;
  label: string;
  testID?: string;
};

/** One counter in the header strip: streak, hearts, or XP. */
export function StatusChip({ icon, value, color, spent, label, testID }: StatusChipProps) {
  const theme = useTheme();
  const tone = spent ? theme.textTertiary : color;

  return (
    <View
      style={[styles.chip, { backgroundColor: withAlpha(tone, 0.14) }]}
      accessible
      accessibilityLabel={label}
      testID={testID}>
      <Icon name={icon} size={15} color={tone} />
      <ThemedText variant="captionStrong" color={tone} style={styles.value} testID={testID ? `${testID}-value` : undefined}>
        {value}
      </ThemedText>
    </View>
  );
}

/** The row of counters that sits above the path. */
export function StatusBarRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 1,
    paddingHorizontal: Spacing.three - 1,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radius.pill,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
});
