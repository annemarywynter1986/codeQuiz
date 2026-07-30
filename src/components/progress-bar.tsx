import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type WithTimingConfig,
} from 'react-native-reanimated';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ProgressBarProps = {
  /** Clamped to 0–1. */
  value: number;
  color?: string;
  height?: number;
  /** Skip the animation for bars that render already-final values in a list. */
  animate?: boolean;
  label?: string;
};

const TIMING: WithTimingConfig = { duration: 380 };

export function ProgressBar({
  value,
  color,
  height = 8,
  animate = true,
  label,
}: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const progress = useSharedValue(animate ? 0 : clamped);

  useEffect(() => {
    progress.value = animate ? withTiming(clamped, TIMING) : clamped;
  }, [animate, clamped, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View
      style={[styles.track, { backgroundColor: theme.well, height, borderRadius: height / 2 }]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}>
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: color ?? theme.tint, borderRadius: height / 2 },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
    borderCurve: 'continuous',
    maxWidth: '100%',
    borderRadius: Radius.pill,
  },
  fill: {
    height: '100%',
  },
});
