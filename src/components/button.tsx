import { Pressable, StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './icon';
import { darken } from './pill';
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

/**
 * Height of the shelf under a button. The face sits on top of it and sinks into
 * it when pressed, so the button reads as a physical block rather than a rect
 * that dims. Total height never changes: the padding moves from bottom to top.
 */
const DEPTH = 4;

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
    primary: { face: fill, shelf: darken(fill, 0.28), text: theme.textOnAccent },
    secondary: { face: theme.surface, shelf: theme.border, text: theme.text },
    ghost: { face: 'transparent', shelf: 'transparent', text: fill },
  }[variant];

  const flat = variant === 'ghost';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.shelf,
        {
          backgroundColor: palette.shelf,
          paddingTop: flat || !pressed ? 0 : DEPTH,
          paddingBottom: flat ? 0 : pressed ? 0 : DEPTH,
          opacity: disabled ? 0.45 : 1,
        },
      ]}>
      <View
        style={[
          styles.face,
          {
            backgroundColor: palette.face,
            borderColor: variant === 'secondary' ? theme.border : 'transparent',
          },
        ]}>
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={17} color={palette.text} /> : null}
          <ThemedText variant="bodyStrong" color={palette.text}>
            {label}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shelf: {
    borderRadius: Radius.md + DEPTH / 2,
    borderCurve: 'continuous',
    width: '100%',
  },
  face: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderCurve: 'continuous',
    paddingVertical: Spacing.four - 2,
    paddingHorizontal: Spacing.five,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
});
