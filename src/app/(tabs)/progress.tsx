import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';

import { type ChartPoint, LineChart } from '@/components/charts/line-chart';
import { Card, Row, Screen, Segmented, Text } from '@/components/ui';
import { formatMetric, type Goal } from '@/domain/coaching/goal';
import { getDrill } from '@/domain/darts/drills';
import { describeMatch, type Metric, metricSeries, type Session } from '@/domain/darts/sessions';
import { marksAverage, decimal, percent, plural, shortDate } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { getGoal } from '@/storage/goal';
import { listSessions } from '@/storage/sessions';

const METRICS: { value: Metric; label: string; title: string }[] = [
  { value: 'average', label: 'Moyenne', title: 'Moyenne sur 3 fléchettes' },
  { value: 'doubles', label: 'Doubles', title: 'Réussite aux doubles' },
  { value: 'triples', label: 'Triples', title: 'Réussite aux triples' },
  { value: 'singles', label: 'Simples', title: 'Réussite aux simples' },
];
const HISTORY_LENGTH = 30;

async function loadProgress(db: SQLiteDatabase) {
  const [sessions, goal] = [await listSessions(db), await getGoal(db)];
  return { sessions, goal };
}

export default function ProgressScreen() {
  const { data } = useQuery(loadProgress);
  const sessions = data?.sessions;
  const [metric, setMetric] = useState<Metric>('average');

  return (
    <Screen tabTitle="Progrès">
      <Segmented label="Mesure" options={METRICS} value={metric} onChange={setMetric} />
      {data && (
        <MetricChart
          key={`${metric}-${data.sessions.length}`}
          sessions={data.sessions}
          metric={metric}
          goal={data.goal?.metric === metric ? data.goal : null}
        />
      )}
      {sessions && sessions.length > 0 && (
        <Card>
          <Text variant="heading">Historique</Text>
          {sessions.slice(0, HISTORY_LENGTH).map((s) => (
            <Row key={s.id} {...describeSession(s)} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

function MetricChart({ sessions, metric, goal }: { sessions: Session[]; metric: Metric; goal: Goal | null }) {
  const series = metricSeries(sessions, metric);
  const [active, setActive] = useState(series.length - 1);
  const { title } = METRICS.find((m) => m.value === metric)!;

  if (series.length === 0) {
    return (
      <Card>
        <Text variant="heading">{title}</Text>
        <Text color="textSecondary">
          {metric === 'average'
            ? 'Termine une partie de 501 pour voir ta première mesure.'
            : 'Termine un exercice de cette catégorie pour voir ta première mesure.'}
        </Text>
      </Card>
    );
  }

  const isAverage = metric === 'average';
  const format = (v: number) => (isAverage ? decimal(v) : percent(v));
  // Une session par cran : l'axe reste lisible même avec de longues pauses.
  const points: ChartPoint[] = series.map((p, i) => ({ x: i, y: p.value }));
  const { max, ticks } = scale(Math.max(goal?.target ?? 0, ...points.map((p) => p.y)), isAverage);
  const last = series.length - 1;
  const xTicks = [...new Set([0, last])].map((i) => ({ x: i, label: shortDate(series[i].at) }));

  return (
    <Card>
      <Text variant="heading">{title}</Text>
      <Text>
        <Text variant="stat">{format(series[active].value)}</Text>
        <Text color="textSecondary"> le {shortDate(series[active].at)}</Text>
      </Text>
      <LineChart
        points={points}
        yDomain={[0, max]}
        yTicks={ticks}
        formatY={(v) => (isAverage ? String(v) : percent(v))}
        xTicks={xTicks}
        goal={goal ? { y: goal.target, label: `Objectif ${formatMetric(metric, goal.target)}` } : undefined}
        activeIndex={active}
        onActiveIndexChange={setActive}
        accessibilityLabel={`${title}, ${plural(series.length, 'session')}`}
      />
    </Card>
  );
}

/** Axe depuis zéro, avec trois graduations rondes. */
function scale(highest: number, isAverage: boolean): { max: number; ticks: number[] } {
  const steps = isAverage ? [10, 20, 30, 60] : [0.05, 0.1, 0.25, 0.5];
  const step = steps.find((s) => s * 2 >= highest) ?? steps[steps.length - 1];
  const count = Math.max(2, Math.ceil(highest / step));
  return { max: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

function describeSession(s: Session): { title: string; subtitle: string; value: string } {
  const date = shortDate(s.finishedAt);
  if (s.kind === 'x01') {
    const match = s.match && describeMatch(s.match);
    return {
      title: match ? `${s.start} contre ${match.opponents}` : String(s.start),
      subtitle: `${date}, ${match ? match.result : `${s.darts} fléchettes`}`,
      value: decimal(s.average),
    };
  }
  if (s.kind === 'cricket') {
    const { opponents, result } = describeMatch(s.match);
    return {
      title: `Cricket contre ${opponents}`,
      subtitle: `${date}, ${result}`,
      value: marksAverage(s.average),
    };
  }
  return {
    title: getDrill(s.drillId)?.name ?? 'Exercice',
    subtitle: `${date}, ${s.hits} sur ${s.darts}`,
    value: s.points === null ? percent(s.hits / s.darts) : `${s.points} pts`,
  };
}
