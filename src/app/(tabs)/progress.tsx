import type { SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type ChartPoint, LineChart } from '@/components/charts/line-chart';
import { describeSession } from '@/components/describe-session';
import { NumbersCard } from '@/components/numbers-card';
import { Button, Card, Row, Screen, Segmented, StatRow, Text } from '@/components/ui';
import { formatMetric, type Goal } from '@/domain/coaching/goal';
import { easySeries, matchRecord, type Metric, metricSeries, type MetricPoint, type Session } from '@/domain/darts/sessions';
import { decimal, percent, plural, shortDate } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { getGoal } from '@/storage/goal';
import { listDrillLogs, listSessions } from '@/storage/sessions';

type ChartMetric = Metric | 'cricket';

const METRICS: { value: ChartMetric; label: string; title: string }[] = [
  { value: 'average', label: 'Moyenne', title: 'Moyenne sur 3 fléchettes' },
  { value: 'doubles', label: 'Doubles', title: 'Réussite aux doubles' },
  { value: 'triples', label: 'Triples', title: 'Réussite aux triples' },
  { value: 'singles', label: 'Simples', title: 'Réussite aux simples' },
  { value: 'cricket', label: 'Cricket', title: 'Touches par volée au Cricket' },
];
/** Sessions affichées au départ, puis ajoutées à chaque demande. */
const HISTORY_PAGE = 30;

async function loadProgress(db: SQLiteDatabase) {
  const [sessions, logs, goal] = [await listSessions(db), await listDrillLogs(db), await getGoal(db)];
  return { sessions, logs, goal };
}

export default function ProgressScreen() {
  const { data } = useQuery(loadProgress);
  const sessions = data?.sessions;
  const [metric, setMetric] = useState<ChartMetric>('average');
  const [shown, setShown] = useState(HISTORY_PAGE);
  const hasCricket = sessions?.some((s) => s.kind === 'cricket');

  return (
    <Screen
      tone="black"
      tabTitle="Progrès"
      hero={
        data && (
          <>
            <Segmented
              label="Mesure"
              options={METRICS.filter((m) => m.value !== 'cricket' || hasCricket)}
              value={metric}
              onChange={setMetric}
            />
            <MetricChart
              key={`${metric}-${data.sessions.length}`}
              sessions={data.sessions}
              metric={metric}
              goal={data.goal?.metric === metric ? data.goal : null}
            />
          </>
        )
      }>
      {sessions?.length === 0 && (
        <Text color="textSecondary">Tes parties et tes exercices s’ajouteront ici au fil des séances.</Text>
      )}
      {data && (metric === 'average' || metric === 'cricket') && (
        <MatchesCard sessions={data.sessions} kind={metric === 'average' ? 'x01' : 'cricket'} />
      )}
      {data && metric !== 'average' && metric !== 'cricket' && <NumbersCard key={metric} logs={data.logs} skill={metric} />}
      {sessions && sessions.length > 0 && (
        <Card>
          <Text variant="heading">Historique</Text>
          {sessions.slice(0, shown).map((s) => (
            <Row key={s.id} {...describeSession(s)} href={{ pathname: '/session/[id]', params: { id: s.id } }} />
          ))}
          {sessions.length > shown && (
            <Button kind="plain" title="Voir les plus anciennes" onPress={() => setShown(shown + HISTORY_PAGE)} />
          )}
        </Card>
      )}
    </Screen>
  );
}

/** Bilan des parties à plusieurs. Rien tant qu'il n'y en a pas. */
function MatchesCard({ sessions, kind }: { sessions: Session[]; kind: 'x01' | 'cricket' }) {
  const { played, won } = matchRecord(sessions, kind);
  if (played === 0) return null;
  return (
    <Card>
      <Text variant="heading">{kind === 'cricket' ? 'Tes parties de Cricket' : 'Tes parties à plusieurs'}</Text>
      <StatRow
        stats={[
          { label: played > 1 ? 'Jouées' : 'Jouée', value: String(played) },
          { label: won > 1 ? 'Gagnées' : 'Gagnée', value: String(won) },
          { label: 'Victoires', value: percent(won / played) },
        ]}
      />
    </Card>
  );
}

type ChartProps = { sessions: Session[]; metric: ChartMetric; goal: Goal | null };

/** Courbe d'une mesure. Les exercices faciles ont la leur : leur zone est élargie, les réussites ne se comparent pas. */
function MetricChart({ sessions, metric, goal }: ChartProps) {
  const exact = metricSeries(sessions, metric);
  const easy = metric === 'average' || metric === 'cricket' ? [] : easySeries(sessions, metric);
  const [showEasy, setShowEasy] = useState(exact.length === 0 && easy.length > 0);
  const canSwitch = exact.length > 0 && easy.length > 0;
  return (
    <>
      <SeriesChart
        key={String(showEasy)}
        series={showEasy ? easy : exact}
        metric={metric}
        goal={showEasy ? null : goal}
        easy={showEasy}
      />
      {showEasy && (
        <Text variant="caption">
          Ici, la zone qui compte est plus large. Ces résultats n’entrent donc pas dans ton niveau ni dans ton objectif.
        </Text>
      )}
      {canSwitch && (
        <Button
          kind="plain"
          title={showEasy ? 'Voir les exercices moyens et difficiles' : 'Voir les exercices faciles'}
          onPress={() => setShowEasy(!showEasy)}
        />
      )}
    </>
  );
}

function SeriesChart({
  series,
  metric,
  goal,
  easy,
}: {
  series: MetricPoint[];
  metric: ChartMetric;
  goal: Goal | null;
  easy: boolean;
}) {
  const [active, setActive] = useState(series.length - 1);
  const title = METRICS.find((m) => m.value === metric)!.title + (easy ? ', exercices faciles' : '');

  if (series.length === 0) {
    return (
      <View style={styles.empty}>
        <Text variant="heading">{title}</Text>
        <Text color="textSecondary">
          {metric === 'average'
            ? 'Termine une partie de 501 pour voir ta première mesure.'
            : 'Termine un exercice moyen ou difficile de cette catégorie pour voir ta première mesure.'}
        </Text>
      </View>
    );
  }

  const isRate = metric !== 'average' && metric !== 'cricket';
  const format = (v: number) => (isRate ? percent(v) : decimal(v));
  // Une session par cran : l'axe reste lisible même avec de longues pauses.
  const points: ChartPoint[] = series.map((p, i) => ({ x: i, y: p.value }));
  const { max, ticks } = scale(Math.max(goal?.target ?? 0, ...points.map((p) => p.y)), metric);
  const last = series.length - 1;
  const xTicks = [...new Set([0, last])].map((i) => ({ x: i, label: shortDate(series[i].at) }));

  return (
    <View>
      <Text variant="strong" color="textSecondary">
        {title}
      </Text>
      <View style={styles.reading}>
        <Text variant="display">{format(series[active].value)}</Text>
        <Text color="textSecondary" style={styles.date}>
          le {shortDate(series[active].at)}
        </Text>
      </View>
      <LineChart
        points={points}
        yDomain={[0, max]}
        yTicks={ticks}
        formatY={(v) => (isRate ? percent(v) : String(v).replace('.', ','))}
        xTicks={xTicks}
        goal={goal ? { y: goal.target, label: `Objectif ${formatMetric(goal.metric, goal.target)}` } : undefined}
        activeIndex={active}
        onActiveIndexChange={setActive}
        accessibilityLabel={`${title}, ${plural(series.length, 'session')}`}
      />
    </View>
  );
}

/** Axe depuis zéro, avec trois graduations rondes. */
function scale(highest: number, metric: ChartMetric): { max: number; ticks: number[] } {
  const steps = metric === 'average' ? [10, 20, 30, 60] : metric === 'cricket' ? [0.5, 1, 2, 3] : [0.05, 0.1, 0.25, 0.5];
  const step = steps.find((s) => s * 2 >= highest) ?? steps[steps.length - 1];
  const count = Math.max(2, Math.ceil(highest / step));
  return { max: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

const styles = StyleSheet.create({
  empty: { minHeight: 150, justifyContent: 'center', gap: 4 },
  reading: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  date: { flex: 1 },
});
