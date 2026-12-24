import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GoalRing } from '@/components/board/goal-ring';
import { Button, Text } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { describeGoal, formatMetric, type Goal, goalProgress } from '@/domain/coaching/goal';
import type { Session } from '@/domain/darts/sessions';
import { shortDate } from '@/domain/format';

const RING = 164;

/** Objectif du joueur et chemin parcouru, ou invitation à en fixer un. */
export function GoalHero({ goal, sessions }: { goal: Goal | null; sessions: Session[] }) {
  if (!goal) {
    return (
      <>
        <View style={styles.row}>
          <GoalRing ratio={0} size={RING}>
            <Text style={styles.value}>?</Text>
          </GoalRing>
          <View style={styles.texts}>
            <Text variant="title">Fixe-toi un objectif</Text>
            <Text color="textSecondary">Tes séances seront construites pour t’y amener.</Text>
          </View>
        </View>
        <Link href="/goal" asChild>
          <Button title="Choisir mon objectif" />
        </Link>
      </>
    );
  }

  const { start, current, ratio, reached } = goalProgress(goal, sessions);
  const format = (value: number) => formatMetric(goal.metric, value);
  const value = current === null ? '–' : format(current);

  return (
    <>
      <View style={styles.row}>
        <GoalRing ratio={reached ? 1 : ratio} size={RING}>
          <Text style={[styles.value, value.length > 4 && styles.long]}>{value}</Text>
          <Text variant="caption">{reached ? 'atteint' : 'en ce moment'}</Text>
        </GoalRing>
        <View style={styles.texts}>
          <Text variant="strong">{reached ? 'Objectif atteint !' : 'Objectif'}</Text>
          <Text variant="title">{describeGoal(goal)}</Text>
          <Text color="textSecondary">
            {current === null
              ? 'Ta première séance donnera ton point de départ.'
              : start === null
                ? `Fixé le ${shortDate(goal.startedAt)}`
                : reached
                  ? `Tu partais de ${format(start)}.`
                  : `Départ ${format(start)}, le ${shortDate(goal.startedAt)}`}
          </Text>
          {!reached && (
            <View style={styles.edit}>
              <Link href="/goal" asChild>
                <Button kind="plain" title="Modifier l’objectif" />
              </Link>
            </View>
          )}
        </View>
      </View>
      {reached && (
        <Link href="/goal" asChild>
          <Button title="Viser plus haut" />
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
