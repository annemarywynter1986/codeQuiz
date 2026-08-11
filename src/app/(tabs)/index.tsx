import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableCard, Surface } from '@/components/card';
import { Icon } from '@/components/icon';
import { LessonNode, type NodeStatus } from '@/components/lesson-node';
import { withAlpha } from '@/components/pill';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { StatusBarRow, StatusChip } from '@/components/status-bar-row';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { MAX_CROWNS, SECTIONS, type Lesson, type Unit } from '@/data';
import { useNow } from '@/hooks/use-now';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';
import {
  crownsFor,
  dailyXp,
  effectiveStreak,
  heartsAvailable,
  isLessonComplete,
  isLessonUnlocked,
  msUntilNextHeart,
  nextLesson,
  unitProgress,
  type Progress,
} from '@/store/progress-state';

/** How long a "locked" explanation stays on screen. */
const HINT_MS = 2600;

/**
 * Horizontal offsets the path cycles through, in points. Enough of a snake to
 * read as a path rather than a list, without pushing a node off a narrow phone.
 */
const SNAKE = [0, 52, 0, -52];

/** Position of each unit on the path, so "Unit 7" means the same everywhere. */
const UNIT_POSITION = new Map(
  SECTIONS.flatMap((section) => section.units.map((unit) => [unit.id, unit.position] as const))
);

const statusFor = (progress: Progress, lesson: Lesson): NodeStatus => {
  if (crownsFor(progress, lesson.id) >= MAX_CROWNS) return 'gilded';
  if (!isLessonUnlocked(progress, lesson.id)) return 'locked';
  return isLessonComplete(progress, lesson.id) ? 'complete' : 'current';
};

export default function PathScreen() {
  const router = useRouter();
  const theme = useTheme();
  const now = useNow();
  const { progress } = useProgress();

  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (hint === null) return;
    const timer = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  const hearts = heartsAvailable(progress, now);
  const refillMs = msUntilNextHeart(progress, now);
  const streak = effectiveStreak(progress, now);
  const today = dailyXp(progress, now);
  const upcoming = nextLesson(progress);

  const onNodePress = useCallback(
    (lesson: Lesson) => {
      if (!isLessonUnlocked(progress, lesson.id)) {
        setHint('Finish the lesson before this one to unlock it.');
        return;
      }
      if (hearts === 0) {
        setHint(
          refillMs === null
            ? 'Out of hearts.'
            : `Out of hearts — one comes back in about ${Math.max(1, Math.ceil(refillMs / 60_000))} min.`
        );
        return;
      }
      router.push(`/lesson?id=${lesson.id}`);
    },
    [progress, hearts, refillMs, router]
  );

  return (
    <>
      <Screen bottomInset={BottomTabInset}>
        <View style={styles.header}>
          <StatusBarRow>
            <StatusChip
              icon="flame.fill"
              value={`${streak}`}
              color={theme.streak}
              spent={streak === 0}
              label={`${streak} day streak`}
              testID="chip-streak"
            />
            <StatusChip
              icon="heart.fill"
              value={`${hearts}`}
              color={theme.heart}
              spent={hearts === 0}
              label={`${hearts} hearts`}
              testID="chip-hearts"
            />
            <StatusChip
              icon="bolt.fill"
              value={`${progress.xp}`}
              color={theme.xp}
              label={`${progress.xp} total XP`}
              testID="chip-xp"
            />
          </StatusBarRow>

          <View style={styles.goal}>
            <View style={styles.goalRow}>
              <ThemedText variant="captionStrong" themeColor="textSecondary">
                Daily goal
              </ThemedText>
              <ThemedText variant="caption" themeColor="textTertiary" testID="daily-goal">
                {Math.min(today, progress.dailyGoal)} / {progress.dailyGoal} XP
              </ThemedText>
            </View>
            <ProgressBar
              value={progress.dailyGoal === 0 ? 1 : today / progress.dailyGoal}
              color={theme.xp}
              height={10}
              label="Daily goal progress"
            />
          </View>
        </View>

        {upcoming ? (
          <PressableCard
            onPress={() => onNodePress(upcoming)}
            testID="continue-lesson"
            accessibilityLabel={`Continue: ${upcoming.title}`}
            accessibilityHint="Opens the next lesson on your path"
            style={[styles.hero, { borderColor: withAlpha(theme.tint, 0.35) }]}>
            <View style={styles.heroRow}>
              <View style={[styles.heroIcon, { backgroundColor: withAlpha(theme.tint, 0.14) }]}>
                <Icon name="play.fill" size={20} color={theme.tint} />
              </View>
              <View style={styles.heroText}>
                <ThemedText variant="overline" themeColor="textTertiary">
                  Up next
                </ThemedText>
                <ThemedText variant="heading">{upcoming.title}</ThemedText>
                <ThemedText variant="caption" themeColor="textSecondary">
                  Unit {UNIT_POSITION.get(upcoming.unitId) ?? 1} · {upcoming.length} question
                  {upcoming.length === 1 ? '' : 's'} · +{upcoming.xp} XP
                </ThemedText>
              </View>
              <Icon name="chevron.right" size={14} color={theme.textTertiary} />
            </View>
          </PressableCard>
        ) : (
          <Surface style={[styles.hero, { borderColor: withAlpha(theme.xp, 0.4) }]}>
            <View style={styles.heroRow}>
              <View style={[styles.heroIcon, { backgroundColor: withAlpha(theme.xp, 0.14) }]}>
                <Icon name="crown.fill" size={20} color={theme.xp} />
              </View>
              <View style={styles.heroText}>
                <ThemedText variant="heading">Path complete</ThemedText>
                <ThemedText variant="caption" themeColor="textSecondary">
                  Every lesson cleared. Replay any node to push its crown level.
                </ThemedText>
              </View>
            </View>
          </Surface>
        )}

        {SECTIONS.map((section) => (
          <View key={section.id} style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText variant="overline" themeColor="textTertiary">
                Section {section.id}
              </ThemedText>
              <ThemedText variant="title">{section.title}</ThemedText>
              <ThemedText variant="caption" themeColor="textSecondary">
                {section.blurb}
              </ThemedText>
            </View>

            {section.units.map((unit) => (
              <UnitBlock key={unit.id} unit={unit} onNodePress={onNodePress} />
            ))}
          </View>
        ))}
      </Screen>

      {hint ? (
        <View style={[styles.hintWrap, { bottom: BottomTabInset + Spacing.five }]} pointerEvents="none">
          <View style={[styles.hint, { backgroundColor: theme.text }]}>
            <ThemedText variant="captionStrong" color={theme.background} style={styles.hintText}>
              {hint}
            </ThemedText>
          </View>
        </View>
      ) : null}
    </>
  );
}

function UnitBlock({
  unit,
  onNodePress,
}: {
  unit: Unit;
  onNodePress: (lesson: Lesson) => void;
}) {
  const theme = useTheme();
  const resolveAccent = useAccent();
  const { progress } = useProgress();

  const accent = resolveAccent(unit.category.accent);
  const stats = unitProgress(progress, unit.lessons);

  return (
    <View style={styles.unit} testID={`unit-${unit.id}`}>
      <Surface style={[styles.unitBanner, { backgroundColor: accent, borderColor: accent }]}>
        <View style={styles.unitBannerRow}>
          <Icon name={unit.category.symbol} size={22} color={theme.textOnAccent} />
          <View style={styles.unitBannerText}>
            <ThemedText variant="overline" color={withAlpha(theme.textOnAccent, 0.75)}>
              Unit {unit.position}
            </ThemedText>
            <ThemedText variant="heading" color={theme.textOnAccent}>
              {unit.category.name}
            </ThemedText>
            <ThemedText variant="caption" color={withAlpha(theme.textOnAccent, 0.85)}>
              {unit.category.blurb}
            </ThemedText>
          </View>
        </View>

        <View style={styles.unitCrowns}>
          <Icon name={stats.isGilded ? 'crown.fill' : 'crown'} size={13} color={theme.textOnAccent} />
          <ThemedText variant="captionStrong" color={theme.textOnAccent}>
            {stats.crowns} / {stats.maxCrowns}
          </ThemedText>
        </View>
      </Surface>

      <View style={styles.nodes}>
        {unit.lessons.map((lesson, index) => (
          <View
            key={lesson.id}
            style={[styles.nodeSlot, { transform: [{ translateX: SNAKE[index % SNAKE.length] }] }]}>
            <LessonNode
              lesson={lesson}
              status={statusFor(progress, lesson)}
              crowns={crownsFor(progress, lesson.id)}
              accent={accent}
              onPress={() => onNodePress(lesson)}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.four,
    marginBottom: Spacing.five,
  },
  goal: {
    gap: Spacing.two,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hero: {
    borderWidth: 1,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 1,
  },
  section: {
    marginTop: Spacing.seven,
    gap: Spacing.five,
  },
  sectionHeader: {
    gap: Spacing.one,
  },
  unit: {
    gap: Spacing.four,
  },
  unitBanner: {
    gap: Spacing.three,
  },
  unitBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  unitBannerText: {
    flex: 1,
    gap: 1,
  },
  unitCrowns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + 1,
    alignSelf: 'flex-start',
  },
  nodes: {
    alignItems: 'center',
    gap: Spacing.four,
  },
  nodeSlot: {
    alignItems: 'center',
  },
  hintWrap: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    alignItems: 'center',
  },
  hint: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Radius.pill,
    maxWidth: 420,
  },
  hintText: {
    textAlign: 'center',
  },
});
