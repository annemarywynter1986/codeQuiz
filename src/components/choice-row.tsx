import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { darken } from '@/components/pill';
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

  const isRevealed = state !== 'idle';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={`choice-${index}`}
      accessibilityRole="button"
      accessibilityLabel={`${PREFIXES[index]}. ${label}`}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.shelf,
        {
          backgroundColor: darken(palette.border, 0.12),
          paddingTop: pressed && !disabled ? DEPTH : 0,
          paddingBottom: pressed && !disabled ? 0 : DEPTH,
        },
      ]}>
      <View
        style={[
          styles.row,
          {
            backgroundColor: palette.background,
            borderColor: palette.border,
            borderWidth: isRevealed ? 1.5 : StyleSheet.hairlineWidth,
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
      </View>
    </Pressable>
  );
}

/** Matches the shelf under `Button`, so taps feel the same everywhere. */
const DEPTH = 4;

const styles = StyleSheet.create({
  shelf: {
    borderRadius: Radius.md + DEPTH / 2,
    borderCurve: 'continuous',
  },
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
