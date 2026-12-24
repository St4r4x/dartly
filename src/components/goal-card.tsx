import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Card, ProgressBar, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { describeGoal, formatMetric, type Goal, goalProgress } from '@/domain/coaching/goal';
import type { Session } from '@/domain/darts/sessions';
import { shortDate } from '@/domain/format';

/** Objectif du joueur et chemin parcouru, ou invitation à en fixer un. */
export function GoalCard({ goal, sessions }: { goal: Goal | null; sessions: Session[] }) {
  if (!goal) {
    return (
      <Card>
        <Text variant="heading">Fixe-toi un objectif</Text>
        <Text>Une moyenne ou un taux de réussite à atteindre. Tes séances seront construites pour t’y amener.</Text>
        <Link href="/goal" asChild>
          <Button title="Choisir mon objectif" />
        </Link>
      </Card>
    );
  }

  const { start, current, ratio, reached } = goalProgress(goal, sessions);
  const format = (value: number) => formatMetric(goal.metric, value);
  if (reached) {
    return (
      <Card background="accentSoft">
        <Text variant="heading">Objectif atteint !</Text>
        <Text>
          Bravo : {describeGoal(goal)}
          {start !== null && `, alors que tu partais de ${format(start)}`}.
        </Text>
        <Link href="/goal" asChild>
          <Button title="Viser plus haut" />
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <Text variant="heading">Objectif : {describeGoal(goal)}</Text>
      {current === null ? (
        <Text color="textSecondary">Pas encore de mesure. Ta première séance donnera ton point de départ.</Text>
      ) : (
        <>
          <Text>
            <Text variant="stat">{format(current)}</Text>
            <Text color="textSecondary"> en ce moment</Text>
          </Text>
          <ProgressBar ratio={ratio} label={`Chemin vers ${describeGoal(goal)}`} />
          <View style={styles.ends}>
            <Text variant="caption">
              Départ {start === null ? '–' : format(start)}, le {shortDate(goal.startedAt)}
            </Text>
            <Text variant="caption">{format(goal.target)}</Text>
          </View>
        </>
      )}
      <Link href="/goal" asChild>
        <Button kind="plain" title="Modifier l’objectif" />
      </Link>
    </Card>
  );
}

const styles = StyleSheet.create({
  ends: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
});
