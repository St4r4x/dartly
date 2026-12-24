import { useRouter } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GoalRing } from '@/components/board/goal-ring';
import { Button, Card, Screen, Segmented, Text, Touch } from '@/components/ui';
import { Fonts } from '@/constants/theme';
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
import { useTheme } from '@/hooks/use-theme';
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
  return data ? <GoalForm {...data} /> : <Screen tone="green" />;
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
    <Screen
      tone="green"
      hero={
        target === null ? (
          <Text>Tu as dépassé toutes les cibles de l’app sur cette mesure. Choisis-en une autre.</Text>
        ) : (
          <>
            <View style={styles.stepper}>
              <StepButton label="Baisser la cible" sign="−" to={lower} onChange={setTarget} />
              {/* Du niveau actuel vers la cible : l'anneau montre ce qui est déjà acquis. */}
              <GoalRing ratio={current === null ? 0 : Math.min(1, current / target)} size={190}>
                <Text style={styles.target} accessibilityLabel={`Cible ${formatMetric(metric, target)}`}>
                  {formatMetric(metric, target)}
                </Text>
              </GoalRing>
              <StepButton label="Monter la cible" sign="+" to={higher} onChange={setTarget} />
            </View>
            <Text color="textSecondary" style={styles.centered}>
              {current === null ? 'Ton niveau n’est pas encore mesuré.' : `Tu es à ${formatMetric(metric, current)}.`}
            </Text>
          </>
        )
      }>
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
    </Screen>
  );
}

function StepButton({
  label,
  sign,
  to,
  onChange,
}: {
  label: string;
  sign: string;
  /** Cible suivante, absente au bout de l'échelle. */
  to: number | undefined;
  onChange: (target: number) => void;
}) {
  const theme = useTheme();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={to === undefined}
      onPress={() => onChange(to!)}
      pressedScale={0.88}
      style={[styles.step, { backgroundColor: theme.surface }, to === undefined && styles.off]}>
      <Text variant="title">{sign}</Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.4 },
  target: { fontFamily: Fonts.display, fontSize: 62, lineHeight: 66 },
  centered: { textAlign: 'center' },
});
