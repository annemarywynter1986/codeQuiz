import { StyleSheet, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Surface } from '@/components/card';
import { withAlpha } from '@/components/pill';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StatTileProps = {
  label: string;
  value: string;
  icon: SFSymbol;
  color?: string;
  /** Optional supporting line under the value. */
  detail?: string;
  testID?: string;
};

export function StatTile({ label, value, icon, color, detail, testID }: StatTileProps) {
  const theme = useTheme();
  const accent = color ?? theme.tint;

  return (
    <Surface style={styles.tile} testID={testID}>
      <View style={[styles.iconWell, { backgroundColor: withAlpha(accent, 0.14) }]}>
        <Icon name={icon} size={16} color={accent} />
      </View>
      {/* The value carries its own testID: on iOS a container view exposes no
          text of its own, so automation has to read the Text node directly. */}
      <ThemedText
        variant="title"
        style={styles.value}
        testID={testID ? `${testID}-value` : undefined}>
        {value}
      </ThemedText>
      <ThemedText variant="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      {detail ? (
        <ThemedText variant="caption" themeColor="textTertiary">
          {detail}
        </ThemedText>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 104,
    gap: Spacing.one,
  },
  iconWell: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
});
