import { Pressable, StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './icon';
import { ThemedText } from './themed-text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  /** Overrides the primary fill — used to tint an action with a category accent. */
  color?: string;
  icon?: SFSymbol;
  disabled?: boolean;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  color,
  icon,
  disabled,
  testID,
}: ButtonProps) {
  const theme = useTheme();

  const fill = color ?? theme.tint;
  const palette = {
    primary: { background: fill, border: 'transparent', text: theme.textOnAccent },
    secondary: { background: theme.surface, border: theme.border, text: theme.text },
    ghost: { background: 'transparent', border: 'transparent', text: fill },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        },
      ]}>
      <View style={styles.content}>
        {icon ? <Icon name={icon} size={17} color={palette.text} /> : null}
        <ThemedText variant="bodyStrong" color={palette.text}>
          {label}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderCurve: 'continuous',
    paddingVertical: Spacing.four - 2,
    paddingHorizontal: Spacing.five,
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
});
