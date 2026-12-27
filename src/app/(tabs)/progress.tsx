import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type ChartPoint, LineChart } from '@/components/charts/line-chart';
import { describeSession } from '@/components/describe-session';
import { NumbersCard } from '@/components/numbers-card';
import { Button, Card, Row, Screen, Segmented, StatRow, Text } from '@/components/ui';
import { formatMetric, type Goal } from '@/domain/coaching/goal';
import { easySeries, matchRecord, type Metric, metricSeries, type MetricPoint, type Session } from '@/domain/darts/sessions';
import { useInfoSheets } from '@/hooks/use-info-sheets';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useRemoval } from '@/hooks/use-removal';
import { getGoal } from '@/storage/goal';
import { deleteSession, listDrillLogs, listSessions } from '@/storage/sessions';

type ChartMetric = Metric | 'cricket';

/** Sessions affichées au départ, puis ajoutées à chaque demande. */
const HISTORY_PAGE = 30;

async function loadProgress(db: SQLiteDatabase) {
  const [sessions, logs, goal] = [await listSessions(db), await listDrillLogs(db), await getGoal(db)];
  return { sessions, logs, goal };
}

export default function ProgressScreen() {
  const t = useTexts();
  const db = useSQLiteContext();
  const { data, reload } = useQuery(loadProgress);
  const sessions = data?.sessions;
  const remove = useRemoval(reload);
  const sheets = useInfoSheets(sessions ?? []);
  const [metric, setMetric] = useState<ChartMetric>('average');
  const [shown, setShown] = useState(HISTORY_PAGE);
  const hasCricket = sessions?.some((s) => s.kind === 'cricket');
  const metrics: { value: ChartMetric; label: string }[] = [
    { value: 'average', label: t.averageLabel },
    ...(['doubles', 'triples', 'singles'] as const).map((value) => ({ value, label: t.skills[value] })),
    ...(hasCricket ? [{ value: 'cricket' as const, label: 'Cricket' }] : []),
  ];

  return (
    <Screen
      tone="black"
      tabTitle={t.screens.progress}
      hero={
        data && (
          <>
            <Segmented
              label={t.measure}
              options={metrics}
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
        <Text color="textSecondary">{t.progress.empty}</Text>
      )}
      {data && (metric === 'average' || metric === 'cricket') && (
        <MatchesCard sessions={data.sessions} kind={metric === 'average' ? 'x01' : 'cricket'} />
      )}
      {data && metric !== 'average' && metric !== 'cricket' && <NumbersCard key={metric} logs={data.logs} skill={metric} />}
      {sessions && sessions.length > 0 && (
        <Card>
          <Text variant="heading">{t.progress.history}</Text>
          {sessions.slice(0, shown).map((s) => {
            const erase = () =>
              remove(t.gestures.deleted[s.kind === 'drill' ? 'drill' : 'game'], () => deleteSession(db, s.id));
            return (
              <Row
                key={s.id}
                {...describeSession(s, t)}
                href={{ pathname: '/session/[id]', params: { id: s.id } }}
                onLongPress={() => sheets.session(s, erase)}
                swipe={{ label: t.gestures.delete, icon: 'delete', tone: 'red', removes: true, onPress: erase }}
              />
            );
          })}
          {sessions.length > shown && (
            <Button kind="plain" title={t.progress.older} onPress={() => setShown(shown + HISTORY_PAGE)} />
          )}
        </Card>
      )}
    </Screen>
  );
}

/** Bilan des parties à plusieurs. Rien tant qu'il n'y en a pas. */
function MatchesCard({ sessions, kind }: { sessions: Session[]; kind: 'x01' | 'cricket' }) {
  const t = useTexts();
  const { played, won } = matchRecord(sessions, kind);
  if (played === 0) return null;
  return (
    <Card>
      <Text variant="heading">{kind === 'cricket' ? t.progress.cricketMatches : t.progress.matches}</Text>
      <StatRow
        stats={[
          { label: t.progress.played(played), value: String(played) },
          { label: t.progress.won(won), value: String(won) },
          { label: t.progress.winRate, value: t.percent(won / played) },
        ]}
      />
    </Card>
  );
}

type ChartProps = { sessions: Session[]; metric: ChartMetric; goal: Goal | null };

/** Courbe d'une mesure. Les exercices faciles ont la leur : leur zone est élargie, les réussites ne se comparent pas. */
function MetricChart({ sessions, metric, goal }: ChartProps) {
  const t = useTexts();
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
        <Text variant="caption">{t.progress.easyText}</Text>
      )}
      {canSwitch && (
        <Button
          kind="plain"
          title={showEasy ? t.progress.showExact : t.progress.showEasy}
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
  const t = useTexts();
  const [active, setActive] = useState(series.length - 1);
  const title = easy ? t.progress.easy(t.progress.titles[metric]) : t.progress.titles[metric];

  if (series.length === 0) {
    return (
      <View style={styles.empty}>
        <Text variant="heading">{title}</Text>
        <Text color="textSecondary">
          {metric === 'average' ? t.progress.noAverage : t.progress.noRate}
        </Text>
      </View>
    );
  }

  const isRate = metric !== 'average' && metric !== 'cricket';
  const format = (v: number) => (isRate ? t.percent(v) : t.decimal(v));
  // Une session par cran : l'axe reste lisible même avec de longues pauses.
  const points: ChartPoint[] = series.map((p, i) => ({ x: i, y: p.value }));
  const { max, ticks } = scale(Math.max(goal?.target ?? 0, ...points.map((p) => p.y)), metric);
  const last = series.length - 1;
  const xTicks = [...new Set([0, last])].map((i) => ({ x: i, label: t.shortDate(series[i].at) }));

  return (
    <View>
      <Text variant="strong" color="textSecondary">
        {title}
      </Text>
      <View style={styles.reading}>
        <Text variant="display">{format(series[active].value)}</Text>
        <Text color="textSecondary" style={styles.date}>
          {t.progress.on(t.shortDate(series[active].at))}
        </Text>
      </View>
      <LineChart
        points={points}
        yDomain={[0, max]}
        yTicks={ticks}
        formatY={(v) => (isRate ? t.percent(v) : t.decimal(v, Number.isInteger(v) ? 0 : 1))}
        xTicks={xTicks}
        goal={goal ? { y: goal.target, label: t.goal.chartLabel(formatMetric(goal.metric, goal.target, t)) } : undefined}
        activeIndex={active}
        onActiveIndexChange={setActive}
        accessibilityLabel={t.progress.chart(title, series.length)}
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
