import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { darken, withAlpha } from '@/components/pill';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { MAX_CROWNS, type Lesson } from '@/data';
import { useTheme } from '@/hooks/use-theme';

export type NodeStatus = 'locked' | 'current' | 'complete' | 'gilded';

type LessonNodeProps = {
  lesson: Lesson;
  status: NodeStatus;
  crowns: number;
  /** Unit accent, already resolved for the active appearance. */
  accent: string;
  onPress: () => void;
};

const SIZE = 68;
const DEPTH = 6;

/**
 * One stop on the path: a round button whose fill says whether it is open, and
 * whose crown pips say how far it has been pushed. Locked nodes stay pressable
 * so a tap can explain why they are shut rather than doing nothing.
 */
export function LessonNode({ lesson, status, crowns, accent, onPress }: LessonNodeProps) {
  const theme = useTheme();

  const isLocked = status === 'locked';
  const fill = isLocked ? theme.well : status === 'gilded' ? theme.xp : accent;
  const glyphColor = isLocked ? theme.textTertiary : theme.textOnAccent;

  const glyph =
    status === 'gilded'
      ? 'crown.fill'
      : isLocked
        ? 'lock.fill'
        : lesson.kind === 'review'
          ? 'trophy.fill'
          : 'star.fill';

  const label = `${lesson.title}${
    isLocked ? ', locked' : `, ${crowns} of ${MAX_CROWNS} crowns`
  }`;

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={
          isLocked ? 'Finish the lesson before this one to open it.' : 'Start this lesson'
        }
        accessibilityState={{ disabled: false }}
        testID={`lesson-node-${lesson.id}`}
        style={({ pressed }) => [
          styles.shelf,
          {
            backgroundColor: darken(fill, isLocked ? 0.06 : 0.3),
            paddingTop: pressed ? DEPTH : 0,
            paddingBottom: pressed ? 0 : DEPTH,
          },
        ]}>
        <View style={[styles.face, { backgroundColor: fill }]}>
          <Icon name={glyph} size={26} color={glyphColor} />
        </View>
      </Pressable>

      {/* Crown pips sit under the node rather than around it: a ring would need
          SVG, and three pips read the level just as quickly. */}
      <View style={styles.pips}>
        {Array.from({ length: MAX_CROWNS }, (_, index) => (
          <View
            key={index}
            style={[
              styles.pip,
              {
                backgroundColor:
                  index < crowns ? theme.xp : withAlpha(theme.textTertiary, 0.25),
              },
            ]}
          />
        ))}
      </View>

      <ThemedText
        variant="caption"
        themeColor={isLocked ? 'textTertiary' : 'textSecondary'}
        style={styles.title}>
        {lesson.title}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: Spacing.one,
    width: SIZE + Spacing.five,
  },
  shelf: {
    borderRadius: Radius.pill,
  },
  face: {
    width: SIZE,
    height: SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pips: {
    flexDirection: 'row',
    gap: 3,
    marginTop: Spacing.half,
  },
  pip: {
    width: 12,
    height: 4,
    borderRadius: 2,
  },
  title: {
    textAlign: 'center',
  },
});
