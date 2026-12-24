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
import { analyzeThrows } from '@/domain/throw/analyze';
import { type Finding, type FindingLevel, throwFindings, WARNING_TEXT } from '@/domain/throw/findings';
import { sampleSequence } from '@/domain/throw/sample';
import type { ThrowAnalysis, ThrowMetrics } from '@/domain/throw/types';
import { useQuery } from '@/hooks/use-query';
import { COACH_FAILURE_TEXT, CoachError, isCoachConfigured, requestThrowCoaching } from '@/services/coach';
import { getAnalysis, saveCoaching, type StoredAnalysis } from '@/storage/analyses';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

export default function AnalysisScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
        <Text>Cette analyse n’existe plus.</Text>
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
  const [analysis] = useState(() => {
    const sequence = sampleSequence({ throws: 3, noise: 2, elbowDrift: 45, angleSpread: 4, forwardMs: 130 });
    const result = analyzeThrows(sequence, 'right');
    if (!result.ok) throw new Error(`Demo sequence is not analyzable: ${result.reason}`);
    return result.analysis;
  });
  return (
    <Report analysis={analysis}>
      <Card tone="black">
        <Text variant="heading">Exemple simulé</Text>
        <Text color="textSecondary">
          Ce joueur n’existe pas. Ses mouvements sont générés pour montrer à quoi ressemble une analyse.
        </Text>
      </Card>
    </Report>
  );
}

const MOMENTS = [
  { value: 'cocked', label: 'Armé' },
  { value: 'release', label: 'Lâcher' },
  { value: 'end', label: 'Fin du geste' },
] as const;

/** Le geste en haut, les constats dessous, puis `children`. */
function Report({ analysis, children }: { analysis: ThrowAnalysis; children: ReactNode }) {
  const [throwIndex, setThrowIndex] = useState(0);
  const selected = analysis.throws[throwIndex];
  const [frame, setFrame] = useState(selected.keyframes.release);

  const { clip, keyframes } = selected;
  const moment = MOMENTS.find((m) => keyframes[m.value] === frame)?.value;
  const angleCurve = (i: number) => analysis.throws[i].clip.map((f) => ({ x: f.t, y: f.elbowAngle }));
  const others = analysis.throws.map((_, i) => i).filter((i) => i !== throwIndex);

  return (
    <Screen
      tone="sisal"
      hero={
        <>
        {analysis.throws.length > 1 && (
          <Segmented
            label="Lancer affiché"
            options={analysis.throws.map((_, i) => ({ value: i, label: `Lancer ${i + 1}` }))}
            value={throwIndex}
            onChange={(i) => {
              setThrowIndex(i);
              setFrame(analysis.throws[i].keyframes[moment ?? 'release']);
            }}
          />
        )}
        <SkeletonView clip={clip} index={frame} hand={analysis.hand} />
        <Segmented
          label="Moment du geste"
          options={MOMENTS}
          // Entre deux moments clés, aucune option n'est cochée.
          value={moment as (typeof MOMENTS)[number]['value']}
          onChange={(m) => setFrame(keyframes[m])}
        />
        <View>
          <Text variant="strong">Angle du coude : {Math.round(clip[frame].elbowAngle)}°</Text>
          <Text variant="caption">
            {frameTime(clip[frame].t)}.{others.length > 0 && ' En gris, les autres lancers.'} Glisse le doigt sur la
            courbe pour revoir le geste.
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
          marker={{ x: 0, label: 'Lâcher' }}
          activeIndex={frame}
          onActiveIndexChange={setFrame}
          accessibilityLabel="Angle du coude au fil du geste"
        />
        </>
      }>
      {analysis.warnings.map((w) => (
        <Text key={w} color="warn">
          {WARNING_TEXT[w]}
        </Text>
      ))}

      <Card>
        <Text variant="heading">Ce que je vois</Text>
        {throwFindings(analysis).map((f) => (
          <FindingRow key={f.id} finding={f} />
        ))}
      </Card>

      <Card>
        <Text variant="heading">Mesures moyennes</Text>
        {METRIC_ROWS.map(({ key, label, format }) => (
          <Row key={key} title={label} value={format(analysis.mean[key])} />
        ))}
        {analysis.consistency && <Row title="Régularité" value={`${analysis.consistency.score}/100`} />}
        <Text variant="caption">
          Les déplacements du coude et de l’épaule sont en % de la longueur de l’avant-bras. Le lâcher est estimé au moment où le poignet va le plus vite. Les doigts et la fléchette ne sont pas suivis.
        </Text>
      </Card>
      {children}
    </Screen>
  );
}

function frameTime(t: number): string {
  if (t === 0) return 'Au lâcher';
  return `${Math.abs(t)} ms ${t < 0 ? 'avant' : 'après'} le lâcher`;
}

const degrees = (v: number) => `${Math.round(v)}°`;
const milliseconds = (v: number) => `${Math.round(v)} ms`;
const forearmShare = (v: number) => `${Math.round(v)} %`;

const METRIC_ROWS: { key: keyof ThrowMetrics; label: string; format: (v: number) => string }[] = [
  { key: 'backswingMs', label: 'Durée de l’armé', format: milliseconds },
  { key: 'forwardMs', label: 'Armé → lâcher', format: milliseconds },
  { key: 'cockedAngle', label: 'Coude à l’armé', format: degrees },
  { key: 'releaseAngle', label: 'Coude au lâcher', format: degrees },
  { key: 'followThroughAngle', label: 'Coude en fin de geste', format: degrees },
  { key: 'peakElbowSpeed', label: 'Vitesse du coude', format: (v) => `${Math.round(v / 10) * 10} °/s` },
  { key: 'elbowDrift', label: 'Coude avant le lâcher', format: forearmShare },
  { key: 'bodySway', label: 'Épaule avant le lâcher', format: forearmShare },
];

const LEVEL_STYLE: Record<FindingLevel, { icon: string; label: string; color: ThemeColor }> = {
  good: { icon: '✓', label: 'Bien', color: 'accent' },
  watch: { icon: '!', label: 'À surveiller', color: 'warn' },
  fix: { icon: '✕', label: 'À corriger', color: 'danger' },
};

function FindingRow({ finding }: { finding: Finding }) {
  const { icon, label, color } = LEVEL_STYLE[finding.level];
  return (
    <View style={styles.finding}>
      <Text variant="heading" color={color} style={styles.icon} accessibilityLabel={label}>
        {icon}
      </Text>
      <View style={styles.findingText}>
        <Text variant="strong">{finding.title}</Text>
        <Text color="textSecondary">{finding.detail}</Text>
      </View>
    </View>
  );
}

function CoachCard({ stored }: { stored: StoredAnalysis }) {
  const db = useSQLiteContext();
  const [coaching, setCoaching] = useState(stored.coaching);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setLoading(true);
    setError(null);
    try {
      const { analysis } = stored;
      const [{ profile }, sessions] = [await getProfile(db), await listSessions(db)];
      const stats = skillStats(sessions);
      const advice = await requestThrowCoaching({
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
      setError(COACH_FAILURE_TEXT[e instanceof CoachError ? e.reason : 'unavailable']);
    } finally {
      setLoading(false);
    }
  };

  if (coaching) return <Advice coaching={coaching} />;
  return (
    <Card>
      <Text variant="heading">Avis du coach IA</Text>
      {isCoachConfigured ? (
        <>
          <Text>Seules les mesures ci-dessus et tes statistiques sont envoyées. La vidéo reste sur ton téléphone.</Text>
          {error && <Text color="danger">{error}</Text>}
          {loading ? <ActivityIndicator /> : <Button title="Demander un avis" onPress={ask} />}
        </>
      ) : (
        <Text color="textSecondary">Le serveur du coach n’est pas configuré dans cette version de l’app.</Text>
      )}
    </Card>
  );
}

function Advice({ coaching }: { coaching: ThrowCoaching }) {
  return (
    <Card>
      <Text variant="heading">Avis du coach IA</Text>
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
              <Row title={drill.name} subtitle={drill.tagline} href={{ pathname: '/drill/[id]', params: { id: drill.id } }} />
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
