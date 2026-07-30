/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { useCallback } from 'react';

import { Colors, type ColorSchemeName, type DualColor } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useColorSchemeName(): ColorSchemeName {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useTheme() {
  return Colors[useColorSchemeName()];
}

/**
 * Resolves a category accent — which carries an explicit value per scheme — for
 * the active appearance.
 */
export function useAccent() {
  const scheme = useColorSchemeName();
  return useCallback((accent: DualColor) => accent[scheme], [scheme]);
}
