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
import type { Metric, Session } from '@/domain/darts/sessions';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useTheme } from '@/hooks/use-theme';
import { clearGoal, getGoal, saveGoal } from '@/storage/goal';
import { refreshCurrentPlan } from '@/storage/plans';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

const METRICS: readonly Metric[] = ['average', 'doubles', 'triples', 'singles'];

async function loadGoal(db: SQLiteDatabase) {
  const [goal, sessions, { profile }] = [await getGoal(db), await listSessions(db), await getProfile(db)];
  return { goal, sessions, level: profile.level };
}

export default function GoalScreen() {
  const { data } = useQuery(loadGoal);
  return data ? <GoalForm {...data} /> : <Screen tone="green" />;
}

function GoalForm({ goal, sessions, level }: { goal: Goal | null; sessions: Session[]; level: Level }) {
  const t = useTexts();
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
          <Text>{t.goal.noneLeft}</Text>
        ) : (
          <>
            <View style={styles.stepper}>
              <StepButton label={t.goal.lower} sign="−" to={lower} onChange={setTarget} />
              {/* Du niveau actuel vers la cible : l'anneau montre ce qui est déjà acquis. */}
              <GoalRing ratio={current === null ? 0 : Math.min(1, current / target)} size={190}>
                <Text style={styles.target} accessibilityLabel={t.goal.target(formatMetric(metric, target, t))}>
                  {formatMetric(metric, target, t)}
                </Text>
              </GoalRing>
              <StepButton label={t.goal.higher} sign="+" to={higher} onChange={setTarget} />
            </View>
            <Text color="textSecondary" style={styles.centered}>
              {current === null ? t.goal.unknown : t.goal.current(formatMetric(metric, current, t))}
            </Text>
          </>
        )
      }>
      <Card>
        <Text variant="heading">{t.goal.question}</Text>
        <Segmented
          label={t.measure}
          options={METRICS.map((value) => ({ value, label: value === 'average' ? t.averageLabel : t.skills[value] }))}
          value={metric}
          onChange={(value) => {
            setMetric(value);
            setTarget(proposal(value));
          }}
        />
        <Text variant="caption">{t.goal.help[metric]}</Text>
        {target !== null && (
          <Text variant="caption">{t.goal.effect(goalSkill({ metric, target }))}</Text>
        )}
      </Card>

      <Button
        title={t.goal.save}
        disabled={saving || target === null}
        onPress={() => close(() => saveGoal(db, setGoal(goal, { metric, target: target! }, sessions, new Date())))}
      />
      {goal && (
        <Button kind="plain" title={t.goal.remove} disabled={saving} onPress={() => close(() => clearGoal(db))} />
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
