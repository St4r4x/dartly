import { useLocalSearchParams } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { LineChart } from '@/components/charts/line-chart';
import { SkeletonView } from '@/components/skeleton-view';
import { Button, Card, Row, Screen, Segmented, Text } from '@/components/ui';
import { Spacing, type ThemeColor } from '@/constants/theme';
import type { ThrowCoaching } from '@/domain/coaching/contract';
import { getDrill } from '@/domain/darts/drills';
import { recentAverage, skillStats } from '@/domain/darts/sessions';
import type { Texts } from '@/domain/i18n';
import { analyzeThrows } from '@/domain/throw/analyze';
import { type Finding, type FindingLevel, throwFindings } from '@/domain/throw/findings';
import { sampleSequence } from '@/domain/throw/sample';
import type { ThrowAnalysis, ThrowMetrics } from '@/domain/throw/types';
import { useLanguage, useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { CoachError, type CoachFailure, isCoachConfigured, requestThrowCoaching } from '@/services/coach';
import { getAnalysis, saveCoaching, type StoredAnalysis } from '@/storage/analyses';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

export default function AnalysisScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTexts();
  const { data } = useQuery(
    useCallback(
      async (db: SQLiteDatabase): Promise<StoredAnalysis | 'demo' | null> =>
        id === 'demo' ? 'demo' : getAnalysis(db, Number(id)),
      [id],
    ),
  );

  if (data === undefined) return <Screen tone="sisal" />;
  if (data === null) {
    return (
      <Screen tone="sisal">
        <Text>{t.analysis.unknown}</Text>
      </Screen>
    );
  }
  if (data === 'demo') return <Demo />;
  return (
    <Report analysis={data.analysis}>
      <CoachCard stored={data} />
    </Report>
  );
}

function Demo() {
  const t = useTexts();
  const [analysis] = useState(() => {
    const sequence = sampleSequence({ throws: 3, noise: 2, elbowDrift: 45, angleSpread: 4, forwardMs: 130 });
    const result = analyzeThrows(sequence, 'right');
    if (!result.ok) throw new Error(`Demo sequence is not analyzable: ${result.reason}`);
    return result.analysis;
  });
  return (
    <Report analysis={analysis}>
      <Card tone="black">
        <Text variant="heading">{t.analysis.demo}</Text>
        <Text color="textSecondary">{t.analysis.demoText}</Text>
      </Card>
    </Report>
  );
}

const MOMENTS = ['cocked', 'release', 'end'] as const;

/** Le geste en haut, les constats dessous, puis `children`. */
function Report({ analysis, children }: { analysis: ThrowAnalysis; children: ReactNode }) {
  const t = useTexts();
  const [throwIndex, setThrowIndex] = useState(0);
  const selected = analysis.throws[throwIndex];
  const [frame, setFrame] = useState(selected.keyframes.release);

  const { clip, keyframes } = selected;
  const moment = MOMENTS.find((m) => keyframes[m] === frame);
  const angleCurve = (i: number) => analysis.throws[i].clip.map((f) => ({ x: f.t, y: f.elbowAngle }));
  const others = analysis.throws.map((_, i) => i).filter((i) => i !== throwIndex);

  return (
    <Screen
      tone="sisal"
      hero={
        <>
        {analysis.throws.length > 1 && (
          <Segmented
            label={t.analysis.throwLabel}
            options={analysis.throws.map((_, i) => ({ value: i, label: t.analysis.throwNumber(i + 1) }))}
            value={throwIndex}
            onChange={(i) => {
              setThrowIndex(i);
              setFrame(analysis.throws[i].keyframes[moment ?? 'release']);
            }}
          />
        )}
        <SkeletonView clip={clip} index={frame} hand={analysis.hand} />
        <Segmented
          label={t.analysis.momentLabel}
          options={MOMENTS.map((value) => ({ value, label: t.analysis.moments[value] }))}
          // Entre deux moments clés, aucune option n'est cochée.
          value={moment as (typeof MOMENTS)[number]}
          onChange={(m) => setFrame(keyframes[m])}
        />
        <View>
          <Text variant="strong">{t.analysis.elbowAngle(Math.round(clip[frame].elbowAngle))}</Text>
          <Text variant="caption">
            {[
              `${frameTime(clip[frame].t, t)}.`,
              ...(others.length > 0 ? [t.analysis.others] : []),
              t.analysis.slide,
            ].join(' ')}
          </Text>
        </View>
        <LineChart
          points={angleCurve(throwIndex)}
          context={others.map(angleCurve)}
          yDomain={[30, 180]}
          yTicks={[60, 120, 180]}
          formatY={(v) => `${Math.round(v)}°`}
          xTicks={[
            { x: -400, label: '−400' },
            { x: -200, label: '−200' },
            { x: 200, label: '+200 ms' },
          ]}
          marker={{ x: 0, label: t.analysis.moments.release }}
          activeIndex={frame}
          onActiveIndexChange={setFrame}
          accessibilityLabel={t.analysis.chart}
        />
        </>
      }>
      {analysis.warnings.map((w) => (
        <Text key={w} color="warn">
          {t.analysis.warnings[w]}
        </Text>
      ))}

      <Card>
        <Text variant="heading">{t.analysis.findingsTitle}</Text>
        {throwFindings(analysis).map((f) => (
          <FindingRow key={f.id} finding={f} />
        ))}
      </Card>

      <Card>
        <Text variant="heading">{t.analysis.metricsTitle}</Text>
        {METRIC_ROWS.map(({ key, format }) => (
          <Row key={key} title={t.analysis.metrics[key]} value={format(analysis.mean[key], t)} />
        ))}
        {analysis.consistency && <Row title={t.analysis.consistency} value={`${analysis.consistency.score}/100`} />}
        <Text variant="caption">{t.analysis.metricsText}</Text>
      </Card>
      {children}
    </Screen>
  );
}

const frameTime = (ms: number, t: Texts) => (ms === 0 ? t.analysis.atRelease : t.analysis.aroundRelease(ms));

const degrees = (v: number) => `${Math.round(v)}°`;
const milliseconds = (v: number) => `${Math.round(v)} ms`;
const forearmShare = (v: number, t: Texts) => t.percent(v / 100);

const METRIC_ROWS: { key: keyof ThrowMetrics; format: (v: number, t: Texts) => string }[] = [
  { key: 'backswingMs', format: milliseconds },
  { key: 'forwardMs', format: milliseconds },
  { key: 'cockedAngle', format: degrees },
  { key: 'releaseAngle', format: degrees },
  { key: 'followThroughAngle', format: degrees },
  { key: 'peakElbowSpeed', format: (v) => `${Math.round(v / 10) * 10} °/s` },
  { key: 'elbowDrift', format: forearmShare },
  { key: 'bodySway', format: forearmShare },
];

const LEVEL_STYLE: Record<FindingLevel, { icon: string; color: ThemeColor }> = {
  good: { icon: '✓', color: 'accent' },
  watch: { icon: '!', color: 'warn' },
  fix: { icon: '✕', color: 'danger' },
};

function FindingRow({ finding }: { finding: Finding }) {
  const t = useTexts();
  const { icon, color } = LEVEL_STYLE[finding.level];
  const [title, detail] = t.analysis.findings[finding.id][finding.level];
  return (
    <View style={styles.finding}>
      <Text variant="heading" color={color} style={styles.icon} accessibilityLabel={t.analysis.findingLevels[finding.level]}>
        {icon}
      </Text>
      <View style={styles.findingText}>
        <Text variant="strong">{title}</Text>
        <Text color="textSecondary">{detail(finding.value)}</Text>
      </View>
    </View>
  );
}

function CoachCard({ stored }: { stored: StoredAnalysis }) {
  const t = useTexts();
  const { language } = useLanguage();
  const db = useSQLiteContext();
  const [coaching, setCoaching] = useState(stored.coaching);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CoachFailure | null>(null);

  const ask = async () => {
    setLoading(true);
    setError(null);
    try {
      const { analysis } = stored;
      const [{ profile }, sessions] = [await getProfile(db), await listSessions(db)];
      const stats = skillStats(sessions);
      const advice = await requestThrowCoaching({
        language,
        hand: analysis.hand,
        level: profile.level,
        throwCount: analysis.throws.length,
        fps: analysis.fps,
        mean: analysis.mean,
        consistency: analysis.consistency,
        warnings: analysis.warnings,
        findings: throwFindings(analysis).map(({ id, level }) => ({ id, level })),
        skills: {
          singles: stats.singles?.rate ?? null,
          doubles: stats.doubles?.rate ?? null,
          triples: stats.triples?.rate ?? null,
        },
        average: recentAverage(sessions),
      });
      await saveCoaching(db, stored.id, advice);
      setCoaching(advice);
    } catch (e) {
      if (!(e instanceof CoachError)) console.error('Coaching request failed', e);
      setError(e instanceof CoachError ? e.reason : 'unavailable');
    } finally {
      setLoading(false);
    }
  };

  if (coaching) return <Advice coaching={coaching} />;
  return (
    <Card>
      <Text variant="heading">{t.analysis.coach}</Text>
      {isCoachConfigured ? (
        <>
          <Text>{t.analysis.coachText}</Text>
          {error && <Text color="danger">{t.analysis.coachFailures[error]}</Text>}
          {loading ? <ActivityIndicator /> : <Button title={t.analysis.askCoach} onPress={ask} />}
        </>
      ) : (
        <Text color="textSecondary">{t.analysis.noCoach}</Text>
      )}
    </Card>
  );
}

function Advice({ coaching }: { coaching: ThrowCoaching }) {
  const t = useTexts();
  return (
    <Card>
      <Text variant="heading">{t.analysis.coach}</Text>
      <Text>{coaching.summary}</Text>
      {coaching.strengths.map((s) => (
        <View key={s} style={styles.finding}>
          <Text variant="heading" color="accent" style={styles.icon}>
            ✓
          </Text>
          <Text style={styles.findingText}>{s}</Text>
        </View>
      ))}
      {coaching.priorities.map((p) => {
        const drill = p.drillId ? getDrill(p.drillId) : undefined;
        return (
          <View key={p.title} style={styles.priority}>
            <Text variant="strong">{p.title}</Text>
            <Text color="textSecondary">{p.why}</Text>
            <Text>{p.exercise}</Text>
            {drill && (
              <Row title={t.drills[drill.id].name} subtitle={t.drills[drill.id].tagline} href={{ pathname: '/drill/[id]', params: { id: drill.id } }} />
            )}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  finding: { flexDirection: 'row', gap: Spacing.md },
  findingText: { flex: 1 },
  icon: { width: 20, textAlign: 'center' },
  priority: { gap: Spacing.xs },
});
