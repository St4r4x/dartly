import { useRouter } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Segmented, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  currentValue,
  formatMetric,
  type Goal,
  goalProgress,
  setGoal,
  suggestTarget,
  targetOptions,
} from '@/domain/coaching/goal';
import type { Level } from '@/domain/coaching/level';
import { goalSkill } from '@/domain/coaching/plan';
import { SKILL_LABELS } from '@/domain/darts/drills';
import type { Metric, Session } from '@/domain/darts/sessions';
import { useQuery } from '@/hooks/use-query';
import { clearGoal, getGoal, saveGoal } from '@/storage/goal';
import { refreshCurrentPlan } from '@/storage/plans';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

const METRICS: { value: Metric; label: string }[] = [
  { value: 'average', label: 'Moyenne' },
  { value: 'doubles', label: 'Doubles' },
  { value: 'triples', label: 'Triples' },
  { value: 'singles', label: 'Simples' },
];
const METRIC_HELP: Record<Metric, string> = {
  average: 'Tes points par volée de trois fléchettes, dans les parties de 301, 501 et 701.',
  doubles: 'La part de fléchettes réussies dans les exercices de doubles. C’est ce qui te fait finir tes parties.',
  triples: 'La part de fléchettes réussies dans les exercices de triples. C’est ce qui fait les grosses volées.',
  singles: 'La part de fléchettes qui touchent le bon numéro dans les exercices de simples. C’est la base du reste.',
};

async function loadGoal(db: SQLiteDatabase) {
  const [goal, sessions, { profile }] = [await getGoal(db), await listSessions(db), await getProfile(db)];
  return { goal, sessions, level: profile.level };
}

export default function GoalScreen() {
  const { data } = useQuery(loadGoal);
  return <Screen>{data && <GoalForm {...data} />}</Screen>;
}

function GoalForm({ goal, sessions, level }: { goal: Goal | null; sessions: Session[]; level: Level }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [metric, setMetric] = useState<Metric>(goal?.metric ?? 'average');
  // Un objectif en cours reste proposé tel quel. Une fois atteint, on propose la suite.
  const running = goal && !goalProgress(goal, sessions).reached ? goal : null;
  const proposal = (m: Metric) =>
    running?.metric === m ? running.target : suggestTarget(m, currentValue(sessions, m), level);
  const [target, setTarget] = useState(() => proposal(metric));

  const current = currentValue(sessions, metric);
  const options = targetOptions(metric, current);
  const lower = options.findLast((o) => target !== null && o < target);
  const higher = options.find((o) => target !== null && o > target);

  const close = async (change: () => Promise<void>) => {
    setSaving(true);
    await change();
    await refreshCurrentPlan(db);
    router.back();
  };

  return (
    <>
      <Card>
        <Text variant="heading">Que veux-tu améliorer ?</Text>
        <Segmented
          label="Mesure"
          options={METRICS}
          value={metric}
          onChange={(value) => {
            setMetric(value);
            setTarget(proposal(value));
          }}
        />
        <Text variant="caption">{METRIC_HELP[metric]}</Text>
      </Card>

      <Card>
        <Text variant="heading">Ta cible</Text>
        <Text color="textSecondary">
          {current === null ? 'Ton niveau n’est pas encore mesuré.' : `Tu es à ${formatMetric(metric, current)}.`}
        </Text>
        {target === null ? (
          <Text>Tu as dépassé toutes les cibles de l’app sur cette mesure. Choisis-en une autre.</Text>
        ) : (
          <View style={styles.stepper}>
            <Button
              kind="secondary"
              title="−"
              accessibilityLabel="Baisser la cible"
              disabled={lower === undefined}
              onPress={() => setTarget(lower!)}
            />
            <Text variant="title" style={styles.target} accessibilityLabel={`Cible ${formatMetric(metric, target)}`}>
              {formatMetric(metric, target)}
            </Text>
            <Button
              kind="secondary"
              title="+"
              accessibilityLabel="Monter la cible"
              disabled={higher === undefined}
              onPress={() => setTarget(higher!)}
            />
          </View>
        )}
        {target !== null && (
          <Text variant="caption">
            Deux séances sur trois travailleront les{' '}
            {SKILL_LABELS[goalSkill({ metric, target })].toLowerCase()}. Les autres travailleront ton point faible.
          </Text>
        )}
      </Card>

      <Button
        title="Valider mon objectif"
        disabled={saving || target === null}
        onPress={() => close(() => saveGoal(db, setGoal(goal, { metric, target: target! }, sessions, new Date())))}
      />
      {goal && (
        <Button kind="plain" title="Supprimer l’objectif" disabled={saving} onPress={() => close(() => clearGoal(db))} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  target: { flex: 1, fontSize: 44, lineHeight: 52, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
