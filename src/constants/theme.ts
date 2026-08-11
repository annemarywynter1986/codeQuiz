/**
 * Design tokens for the app.
 *
 * Every colour is declared for both light and dark mode so the app follows the
 * system appearance. Screens read them through `useTheme()` rather than
 * importing `Colors` directly, so no screen has to know which scheme is active.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    /** Page background. */
    background: '#F4F4F7',
    /** Cards and rows that sit on top of the page. */
    surface: '#FFFFFF',
    /** Pressed state for a surface. */
    surfacePressed: '#EBEBF0',
    /** Inset wells: progress tracks, chips, skeletons. */
    well: '#E5E5EB',
    /** Hairline dividers and card borders. */
    border: '#DBDBE2',

    text: '#11111A',
    textSecondary: '#5B5B66',
    textTertiary: '#8E8E96',
    /** Text and glyphs that sit on top of an accent-filled surface. */
    textOnAccent: '#FFFFFF',

    /** Brand accent, used for primary actions. */
    tint: '#2A800B',
    tintPressed: '#22690A',
    /**
     * The brand green at full brightness. Decorative only — it is too light to
     * carry text, so it fills completed path nodes and progress tracks.
     */
    brandBright: '#5BC834',

    success: '#1B873F',
    successSurface: '#E4F5E9',
    danger: '#D22E2E',
    dangerSurface: '#FDE7E7',
    warning: '#B26A00',
    warningSurface: '#FCF1DC',

    /** Lives. */
    heart: '#D8342F',
    /** Experience points and crowns. */
    xp: '#A96C00',
    /** Day streak. */
    streak: '#D2601A',

    shadow: '#11111A',
  },
  dark: {
    background: '#0B0B0F',
    surface: '#17171C',
    surfacePressed: '#22222A',
    well: '#26262F',
    border: '#2C2C36',

    text: '#F7F7FA',
    textSecondary: '#A8A8B4',
    textTertiary: '#75757F',
    /**
     * Dark-mode accents are bright pastels, so near-black reads on them far
     * better than white does — the same role, inverted.
     */
    textOnAccent: '#0B0B0F',

    tint: '#7FD84F',
    tintPressed: '#96E56C',
    brandBright: '#7FD84F',

    success: '#4ADE80',
    successSurface: '#12281B',
    danger: '#F87171',
    dangerSurface: '#2B1414',
    warning: '#FBBF24',
    warningSurface: '#2A2010',

    heart: '#FF7A7A',
    xp: '#FFC940',
    streak: '#FF9E5C',

    shadow: '#000000',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ColorSchemeName = keyof typeof Colors;

/**
 * A colour with an explicit variant per scheme. Category accents use this so
 * each hue stays legible on white and on near-black without runtime tinting.
 */
export type DualColor = { light: string; dark: string };

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
})!;

/** 4pt base scale. */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
  seven: 48,
  eight: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

/**
 * Extra bottom padding a tabbed screen needs to clear the tab bar.
 *
 * The web fallback for native tabs puts its bar at the *top*, so the value
 * there is only a token amount — but it has to be non-zero, because `Screen`
 * uses it as the signal to also pad the top out from under that bar.
 */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 16 }) ?? 0;
export const MaxContentWidth = 640;
