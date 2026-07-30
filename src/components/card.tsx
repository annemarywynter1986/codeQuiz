import { Platform, Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SurfaceProps = ViewProps & {
  padded?: boolean;
};

/** Static card surface. */
export function Surface({ style, padded = true, ...rest }: SurfaceProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.surface,
        padded && styles.padded,
        { backgroundColor: theme.surface, borderColor: theme.border, shadowColor: theme.shadow },
        style,
      ]}
      {...rest}
    />
  );
}

type PressableCardProps = SurfaceProps & {
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/** Card that responds to touch with a subtle scale and background shift. */
export function PressableCard({
  style,
  padded = true,
  onPress,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  children,
  ...rest
}: PressableCardProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.surface,
        padded && styles.padded,
        {
          backgroundColor: pressed ? theme.surfacePressed : theme.surface,
          borderColor: theme.border,
          shadowColor: theme.shadow,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      {...rest}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  padded: {
    padding: Spacing.four,
  },
});
