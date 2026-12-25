import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GoalRing } from '@/components/board/goal-ring';
import { Button, Text } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { describeGoal, formatMetric, type Goal, goalProgress } from '@/domain/coaching/goal';
import type { Session } from '@/domain/darts/sessions';
import { useTexts } from '@/hooks/use-language';

const RING = 164;

/** Objectif du joueur et chemin parcouru, ou invitation à en fixer un. */
export function GoalHero({ goal, sessions }: { goal: Goal | null; sessions: Session[] }) {
  const t = useTexts();
  if (!goal) {
    return (
      <>
        <View style={styles.row}>
          <GoalRing ratio={0} size={RING}>
            <Text style={styles.value}>?</Text>
          </GoalRing>
          <View style={styles.texts}>
            <Text variant="title">{t.goal.invite}</Text>
            <Text color="textSecondary">{t.goal.inviteText}</Text>
          </View>
        </View>
        <Link href="/goal" asChild>
          <Button title={t.goal.choose} />
        </Link>
      </>
    );
  }

  const { start, current, ratio, reached } = goalProgress(goal, sessions);
  const format = (value: number) => formatMetric(goal.metric, value, t);
  const value = current === null ? '–' : format(current);

  return (
    <>
      <View style={styles.row}>
        <GoalRing ratio={reached ? 1 : ratio} size={RING}>
          <Text style={[styles.value, value.length > 4 && styles.long]}>{value}</Text>
          <Text variant="caption">{reached ? t.goal.reachedShort : t.goal.now}</Text>
        </GoalRing>
        <View style={styles.texts}>
          <Text variant="strong">{reached ? t.goal.reached : t.goal.label}</Text>
          <Text variant="title">{describeGoal(goal, t)}</Text>
          <Text color="textSecondary">
            {current === null
              ? t.goal.noStart
              : start === null
                ? t.goal.setOn(t.shortDate(goal.startedAt))
                : reached
                  ? t.goal.startedFrom(format(start))
                  : t.goal.startedOn(format(start), t.shortDate(goal.startedAt))}
          </Text>
          {!reached && (
            <View style={styles.edit}>
              <Link href="/goal" asChild>
                <Button kind="plain" title={t.goal.edit} />
              </Link>
            </View>
          )}
        </View>
      </View>
      {reached && (
        <Link href="/goal" asChild>
          <Button title={t.goal.aimHigher} />
        </Link>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  texts: { flex: 1, gap: Spacing.xs },
  value: { fontFamily: Fonts.display, fontSize: 50, lineHeight: 52 },
  long: { fontSize: 40, lineHeight: 44 },
  edit: { alignItems: 'flex-start', marginLeft: -Spacing.lg },
});
