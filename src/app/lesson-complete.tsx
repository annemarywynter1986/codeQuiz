import { useRouter } from 'expo-router';
import { useMemo } from 'react';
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
import { LESSON_BY_ID, MAX_CROWNS, QUESTION_BY_ID, UNIT_BY_ID } from '@/data';
import { useNow } from '@/hooks/use-now';
import { useAccent, useTheme } from '@/hooks/use-theme';
import { useProgress } from '@/store/progress-provider';
import {
  heartsAvailable,
  isLessonUnlocked,
  mistakeQuestionIds,
  msUntilNextHeart,
  nextLesson,
} from '@/store/progress-state';

/** Rounds a refill wait up to whole minutes — the countdown ticks per minute. */
const minutesUntil = (ms: number) => Math.max(1, Math.ceil(ms / 60_000));

export default function LessonCompleteScreen() {
  const router = useRouter();
  const theme = useTheme();
  const resolveAccent = useAccent();
  const now = useNow();
  const { progress, lastLesson } = useProgress();

  const lesson = lastLesson ? LESSON_BY_ID.get(lastLesson.lessonId) : undefined;
  const unit = lesson ? UNIT_BY_ID[lesson.unitId] : undefined;
  const accent = unit ? resolveAccent(unit.category.accent) : theme.tint;

  const summary = useMemo(() => {
    if (!lastLesson) return null;
    // Only the first look at each question counts: a re-ask you then got right
    // should not read as 50%.
    const firstLooks = new Map<string, boolean>();
    for (const answer of lastLesson.answers) {
      if (!firstLooks.has(answer.questionId)) firstLooks.set(answer.questionId, answer.wasCorrect);
    }
    const total = firstLooks.size;
    const correct = [...firstLooks.values()].filter(Boolean).length;
    return { correct, total, ratio: total === 0 ? 0 : correct / total };
  }, [lastLesson]);

  if (!lastLesson || !lesson || !summary) {
    return (
      <Screen scroll={false}>
        <View style={styles.empty}>
          <ThemedText variant="heading">No recent lesson</ThemedText>
          <ThemedText variant="body" themeColor="textSecondary">
            Finish a lesson to see how it went.
          </ThemedText>
          <Button label="Back to the path" onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  const deckSize = mistakeQuestionIds(progress).length;
  const missed = [...new Set(
    lastLesson.answers.filter((answer) => !answer.wasCorrect).map((answer) => answer.questionId)
  )]
    .map((questionId) => QUESTION_BY_ID.get(questionId))
    .filter((question): question is NonNullable<typeof question> => question !== undefined);

  if (lastLesson.outOfHearts) {
    const waitMs = msUntilNextHeart(progress, now);

    return (
      <Screen>
        <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: withAlpha(theme.heart, 0.14) }]}>
            <Icon name="heart.slash.fill" size={30} color={theme.heart} />
          </View>
          <ThemedText variant="title" testID="lesson-failed">
            Out of hearts
          </ThemedText>
          <ThemedText variant="body" themeColor="textSecondary" style={styles.centered}>
            {waitMs === null
              ? 'Your hearts are back — try the lesson again.'
              : `One heart comes back in about ${minutesUntil(waitMs)} min. You can also earn one by clearing a round of practice without a miss.`}
          </ThemedText>
        </Animated.View>

        <View style={styles.actions}>
          {deckSize > 0 ? (
            <Button
              label="Practise your mistakes"
              icon="arrow.counterclockwise"
              onPress={() => router.replace('/lesson?mode=practice')}
              testID="failed-practice"
            />
          ) : null}
          <Button
            label="Back to the path"
            variant={deckSize > 0 ? 'secondary' : 'primary'}
            onPress={() => router.replace('/')}
            testID="failed-home"
          />
        </View>

        {missed.length > 0 ? <MissList missed={missed} /> : null}
      </Screen>
    );
  }

  const gainedCrown = lastLesson.crownsAfter > lastLesson.crownsBefore;
  const upcoming = nextLesson(progress);
  const canContinue = upcoming !== null && isLessonUnlocked(progress, upcoming.id);

  return (
    <Screen>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: withAlpha(accent, 0.14) }]}>
          <Icon
            name={lastLesson.perfect ? 'star.circle.fill' : 'checkmark.seal.fill'}
            size={30}
            color={accent}
          />
        </View>

        <ThemedText variant="overline" themeColor="textTertiary">
          {unit ? unit.category.name : 'Lesson'} · {lesson.title}
        </ThemedText>
        <ThemedText variant="title" testID="lesson-complete">
          {lastLesson.perfect ? 'Flawless!' : 'Lesson complete'}
        </ThemedText>
      </Animated.View>

      <View style={styles.tiles}>
        <StatTile
          label="XP earned"
          value={`+${lastLesson.xpAwarded}`}
          icon="bolt.fill"
          color={theme.xp}
          detail={lastLesson.perfect ? 'includes perfect bonus' : undefined}
          testID="lesson-xp"
        />
        <StatTile
          label="First-try accuracy"
          value={`${Math.round(summary.ratio * 100)}%`}
          icon="target"
          color={accent}
          detail={`${summary.correct} of ${summary.total}`}
          testID="lesson-accuracy"
        />
        <StatTile
          label="Hearts left"
          value={`${heartsAvailable(progress, now)}`}
          icon="heart.fill"
          color={theme.heart}
          testID="lesson-hearts"
        />
      </View>

      {gainedCrown ? (
        <Surface style={[styles.banner, { borderColor: withAlpha(theme.xp, 0.4) }]}>
          <Icon name="crown.fill" size={18} color={theme.xp} />
          <View style={styles.bannerText}>
            <ThemedText variant="bodyStrong">
              {lastLesson.crownsAfter === MAX_CROWNS ? 'Lesson mastered' : 'Crown earned'}
            </ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary">
              Crown {lastLesson.crownsAfter} of {MAX_CROWNS}
              {lastLesson.crownsAfter < MAX_CROWNS
                ? ' — replay it to push the level higher.'
                : ' — nothing left to prove here.'}
            </ThemedText>
          </View>
        </Surface>
      ) : null}

      {lastLesson.metGoal ? (
        <Surface style={[styles.banner, { borderColor: withAlpha(theme.streak, 0.4) }]}>
          <Icon name="flame.fill" size={18} color={theme.streak} />
          <View style={styles.bannerText}>
            <ThemedText variant="bodyStrong">Daily goal hit</ThemedText>
            <ThemedText variant="caption" themeColor="textSecondary">
              {lastLesson.streak === 1
                ? 'Streak started — come back tomorrow to keep it.'
                : `${lastLesson.streak}-day streak.`}
            </ThemedText>
          </View>
        </Surface>
      ) : null}

      <View style={styles.actions}>
        {canContinue ? (
          <Button
            label={`Continue to ${upcoming.title}`}
            icon="arrow.right"
            color={accent}
            onPress={() => router.replace(`/lesson?id=${upcoming.id}`)}
            testID="lesson-continue"
          />
        ) : null}
        <Button
          label="Back to the path"
          variant={canContinue ? 'secondary' : 'primary'}
          onPress={() => router.replace('/')}
          testID="lesson-home"
        />
      </View>

      {missed.length > 0 ? <MissList missed={missed} /> : null}
    </Screen>
  );
}

/** The questions this run got wrong, with the right answer and why. */
function MissList({ missed }: { missed: readonly NonNullable<ReturnType<typeof QUESTION_BY_ID.get>>[] }) {
  const theme = useTheme();

  return (
    <View style={styles.review}>
      <ThemedText variant="heading">Worth another look</ThemedText>
      <ThemedText variant="caption" themeColor="textTertiary">
        {missed.length} added to your practice deck
      </ThemedText>

      {missed.map((question) => (
        <Surface key={question.id} style={styles.missCard} testID={`miss-${question.id}`}>
          <ThemedText variant="captionStrong" themeColor="textSecondary">
            {question.prompt}
          </ThemedText>
          <View style={styles.answerRow}>
            <Icon name="checkmark.circle.fill" size={15} color={theme.success} />
            <ThemedText variant="captionStrong" color={theme.success} style={styles.answerText}>
              {question.choices[question.answer]}
            </ThemedText>
          </View>
          <ThemedText variant="caption" themeColor="textSecondary">
            {question.explanation}
          </ThemedText>
        </Surface>
      ))}
    </View>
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
  review: {
    marginTop: Spacing.six,
    gap: Spacing.three,
  },
  missCard: {
    gap: Spacing.two,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  answerText: {
    flex: 1,
  },
});
