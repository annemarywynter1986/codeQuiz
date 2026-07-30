import { Platform, ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = ViewProps & {
  /** Wraps content in a ScrollView. Turn off for screens that manage their own. */
  scroll?: boolean;
  /** Extra bottom padding so content clears a tab bar or pinned footer. */
  bottomInset?: number;
};

/**
 * On iOS the tab bar sits at the bottom, so `bottomInset` alone clears it. The
 * web fallback for native tabs renders its bar at the top instead, which would
 * otherwise sit over the page heading.
 */
const WEB_TAB_BAR_HEIGHT = 64;

/**
 * Page shell: themed background, safe-area padding, and a centred column that
 * stops widening on iPad.
 */
export function Screen({
  children,
  scroll = true,
  bottomInset = 0,
  style,
  ...rest
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const webTabBarOffset = Platform.OS === 'web' && bottomInset > 0 ? WEB_TAB_BAR_HEIGHT : 0;

  const padding = {
    paddingTop: insets.top + Spacing.four + webTabBarOffset,
    paddingBottom: insets.bottom + bottomInset + Spacing.six,
    paddingLeft: Math.max(insets.left, Spacing.four),
    paddingRight: Math.max(insets.right, Spacing.four),
  };

  if (!scroll) {
    return (
      <View style={[styles.root, { backgroundColor: theme.background }, style]} {...rest}>
        <View style={[styles.column, styles.columnFill, padding]}>{children}</View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.scrollContent, padding]}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      {...rest}>
      <View style={[styles.column, style]}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  columnFill: {
    flex: 1,
    alignSelf: 'center',
  },
});
