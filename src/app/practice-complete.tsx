import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Surface } from '@/components/card';
import { Icon } from '@/components/icon';
import { withAlpha } from '@/components/pill';
import { Screen } from '@/components/screen';
import { StatTile } from '@/components/stat-tile';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';
import { mistakeQuestionIds } from '@/store/progress-state';

export default function PracticeCompleteScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { progress, lastPractice } = useProgress();

  if (!lastPractice) {
    return (
      <Screen scroll={false}>
        <View style={styles.empty}>
          <ThemedText variant="heading">No recent practice</ThemedText>
          <Button label="Back" onPress={() => router.replace('/practice')} />
        </View>
      </Screen>
    );
  }

  const remaining = mistakeQuestionIds(progress).length;

  return (
    <Screen>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: withAlpha(theme.tint, 0.14) }]}>
          <Icon name="arrow.counterclockwise" size={30} color={theme.tint} />
        </View>
        <ThemedText variant="title" testID="practice-complete">
          {lastPractice.perfect ? 'Clean round' : 'Practice done'}
        </ThemedText>
        <ThemedText variant="body" themeColor="textSecondary" style={styles.centered}>
          {remaining === 0
            ? 'Your practice deck is empty. Everything you had missed is back under control.'
            : `${remaining} question${remaining === 1 ? '' : 's'} still in your deck.`}
        </ThemedText>
      </Animated.View>

      <View style={styles.tiles}>
        <StatTile
          label="XP earned"
          value={`+${lastPractice.xpAwarded}`}
          icon="bolt.fill"
          color={theme.xp}
          testID="practice-xp"
        />
        <StatTile
          label="Correct"
          value={`${lastPractice.correct}/${lastPractice.total}`}
          icon="target"
          color={theme.tint}
          testID="practice-correct"
        />
        <StatTile
          label="Retired"
          value={`${lastPractice.retired}`}
          icon="checkmark.seal.fill"
          color={theme.success}
          detail="left the deck"
          testID="practice-retired"
        />
      </View>

      {lastPractice.perfect ? (
        <Surface style={[styles.banner, { borderColor: withAlpha(theme.heart, 0.4) }]}>
          <Icon name="heart.fill" size={18} color={theme.heart} />
          <View style={styles.bannerText}>
            <ThemedText variant="bodyStrong">Heart restored</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary">
              A clean round hands one back — up to the usual five.
            </ThemedText>
          </View>
        </Surface>
      ) : null}

      <View style={styles.actions}>
        {remaining > 0 ? (
          <Button
            label="Another round"
            icon="arrow.counterclockwise"
            onPress={() => router.replace('/lesson?mode=practice')}
            testID="practice-again"
          />
        ) : null}
        <Button
          label="Back to the path"
          variant={remaining > 0 ? 'secondary' : 'primary'}
          onPress={() => router.replace('/')}
          testID="practice-home"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    marginTop: Spacing.three,
  },
  bannerText: {
    flex: 1,
    gap: 1,
  },
  actions: {
    marginTop: Spacing.five,
    gap: Spacing.two,
  },
});
