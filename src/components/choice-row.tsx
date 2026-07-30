import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * `correct` marks the right answer once revealed, even when the player picked
 * something else — seeing the right answer is the point of the reveal.
 */
export type ChoiceState = 'idle' | 'correct' | 'incorrect' | 'muted';

type ChoiceRowProps = {
  index: number;
  label: string;
  state: ChoiceState;
  disabled: boolean;
  onPress: () => void;
};

const PREFIXES = ['A', 'B', 'C', 'D'];

export function ChoiceRow({ index, label, state, disabled, onPress }: ChoiceRowProps) {
  const theme = useTheme();

  const palette = {
    idle: {
      background: theme.surface,
      border: theme.border,
      text: theme.text,
      badge: theme.well,
      badgeText: theme.textSecondary,
    },
    correct: {
      background: theme.successSurface,
      border: theme.success,
      text: theme.text,
      badge: theme.success,
      badgeText: theme.textOnAccent,
    },
    incorrect: {
      background: theme.dangerSurface,
      border: theme.danger,
      text: theme.text,
      badge: theme.danger,
      badgeText: theme.textOnAccent,
    },
    muted: {
      background: theme.surface,
      border: theme.border,
      text: theme.textTertiary,
      badge: theme.well,
      badgeText: theme.textTertiary,
    },
  }[state];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={`choice-${index}`}
      accessibilityRole="button"
      accessibilityLabel={`${PREFIXES[index]}. ${label}`}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed && !disabled ? theme.surfacePressed : palette.background,
          borderColor: palette.border,
          borderWidth: state === 'idle' || state === 'muted' ? StyleSheet.hairlineWidth : 1.5,
          transform: [{ scale: pressed && !disabled ? 0.99 : 1 }],
        },
      ]}>
      <View style={[styles.badge, { backgroundColor: palette.badge }]}>
        {state === 'correct' ? (
          <Icon name="checkmark" size={13} color={palette.badgeText} />
        ) : state === 'incorrect' ? (
          <Icon name="xmark" size={13} color={palette.badgeText} />
        ) : (
          <ThemedText variant="captionStrong" color={palette.badgeText}>
            {PREFIXES[index]}
          </ThemedText>
        )}
      </View>

      <ThemedText variant="body" color={palette.text} style={styles.label}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  badge: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
});
