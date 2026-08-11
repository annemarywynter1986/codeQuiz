import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from './themed-text';

type PillProps = {
  label: string;
  /** Foreground colour; the background is derived from it at low opacity. */
  color?: string;
  background?: string;
};

/**
 * Small label chip. When only `color` is given, the background is that colour
 * at low alpha, which keeps a tinted chip legible in both appearances.
 */
export function Pill({ label, color, background }: PillProps) {
  const theme = useTheme();
  const foreground = color ?? theme.textSecondary;

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: background ?? withAlpha(foreground, 0.14) },
      ]}>
      <ThemedText variant="overline" color={foreground}>
        {label}
      </ThemedText>
    </View>
  );
}

/** Applies an alpha channel to a 6-digit hex colour. */
export function withAlpha(hex: string, alpha: number) {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return hex;
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${normalized}${value}`;
}

/**
 * Multiplies each channel of a 6-digit hex towards black. Used for the shelf
 * under a chunky button, which has to stay opaque — an alpha overlay would let
 * the page background show through and break the solid-block illusion.
 */
export function darken(hex: string, amount: number) {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return hex;
  const factor = 1 - Math.min(1, Math.max(0, amount));
  const channel = (offset: number) =>
    Math.round(parseInt(normalized.slice(offset, offset + 2), 16) * factor)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 1,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
});
