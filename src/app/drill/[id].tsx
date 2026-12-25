import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Dartboard } from '@/components/board/dartboard';
import { FallingSegments } from '@/components/effects/falling-segments';
import { haptics } from '@/components/effects/haptics';
import { KeepAwake } from '@/components/keep-awake';
import { ResultHero } from '@/components/result-hero';
import { SaveButtons } from '@/components/save-buttons';
import { SoloGate } from '@/components/solo-gate';
import { Button, Card, Key, Screen, StatRow, Text } from '@/components/ui';
import { Board, Spacing, type Tone } from '@/constants/theme';
import { drillAim, drillRecord } from '@/domain/coaching/aims';
import {
  countedZones,
  countQuestion,
  DARTS_PER_TARGET,
  type Drill,
  drillAtStep,
  drillProgress,
  getDrill,
  type Skill,
  targetLabel,
} from '@/domain/darts/drills';
import type { Dart } from '@/domain/darts/scoring';
import { drillRunId, type SoloRun } from '@/domain/darts/solo-run';
import type { Texts } from '@/domain/i18n';
import { useDuration } from '@/hooks/use-duration';
import { useNextItem } from '@/hooks/use-next-item';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { useSoloRun } from '@/hooks/use-solo-run';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { useTheme } from '@/hooks/use-theme';
import { listSessions } from '@/storage/sessions';

const SKILL_TONES: Record<Skill, Tone> = { singles: 'black', doubles: 'red', triples: 'green' };

/** Le temps de voir les fléchettes se planter avant de passer à la zone suivante. */
const LANDING_MS = 620;

export default function DrillScreen() {
  const t = useTexts();
  const { id, planItemId } = useLocalSearchParams<{ id: string; planItemId?: string }>();
  const drill = getDrill(id);
  if (!drill) {
    return (
      <Screen tone="black">
        <Text>{t.run.unknown}</Text>
      </Screen>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: t.drills[drill.id].name }} />
      <SoloGate key={`${drill.id}-${planItemId}`} id={drillRunId(drill.id)} planItemId={planItemId} tone={SKILL_TONES[drill.skill]}>
        {(run) => <DrillRunner drill={drill} run={run} />}
      </SoloGate>
    </>
  );
}

function DrillRunner({ drill, run }: { drill: Drill; run: SoloRun }) {
  const t = useTexts();
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const { list: hits, add, undo: removeLast } = useSoloRun<number>(run);
  const [landing, setLanding] = useState<{ target: Dart; hits: number } | null>(null);
  const { save, saving } = useSaveSession(run.planItemId);
  const next = useNextItem(run.planItemId);

  const { data: sessions } = useQuery(listSessions);
  const aim = sessions ? drillAim(drill, sessions) : null;
  const record = sessions ? drillRecord(drill, sessions) : null;

  useEffect(() => {
    if (!landing) return;
    const timer = setTimeout(() => setLanding(null), LANDING_MS);
    return () => clearTimeout(timer);
  }, [landing]);

  const progress = drillProgress(drill, hits);
  // La saisie n'attend pas l'animation : la volée suivante peut déjà être notée.
  const shown = landing?.target ?? progress.target;
  const undo = () => {
    setLanding(null);
    removeLast();
  };
  const tapCounts = useTapGuard();
  const score = (n: number) => {
    if (!tapCounts()) return;
    if (n > 0) haptics.hit();
    if (!still && progress.target) setLanding({ target: progress.target, hits: n });
    add(n);
  };

  if (!shown) {
    const out = progress.points !== null && progress.points <= 0;
    const reached = aim !== null && progress.hits >= aim;
    const newRecord = record !== null && !out && (progress.points ?? progress.hits) > record;
    return (
      <Screen
        tone={out ? 'red' : 'green'}
        overlay={(reached || newRecord) && <FallingSegments />}
        hero={
          <ResultHero
            value={progress.points === null ? t.percent(progress.hits / progress.attempts) : String(progress.points)}
            title={
              progress.points === null
                ? t.run.finished
                : out
                  ? t.run.out(targetLabel(drill.targets[progress.index - 1]))
                  : t.run.bobs27(progress.points)
            }
            subtitle={[
              newRecord && t.run.newRecord(formatResult(drill, record, t)),
              aim !== null && (reached ? t.run.aimReached(aim) : t.run.aimMissed(aim, aim - progress.hits)),
              record === null && t.run.first,
            ]
              .filter(Boolean)
              .join(' ')}
          />
        }>
        <Card>
          <StatRow
            stats={[
              { label: t.hitsLabel, value: `${progress.hits}/${progress.attempts}` },
              ...(progress.points === null
                ? []
                : [{ label: t.hitRate, value: t.percent(progress.hits / progress.attempts) }]),
            ]}
          />
          <VolleyStrip hits={hits} count={drill.targets.length} />
        </Card>
        <SaveButtons
          title={t.run.save}
          next={next}
          saving={saving}
          onSave={(onSaved) =>
            save(
              {
                kind: 'drill',
                drillId: drill.id,
                darts: progress.attempts,
                hits: progress.hits,
                points: progress.points,
              },
              { log: hits, onSaved },
            )
          }
        />
        <Button kind="plain" title={t.run.fixLast} onPress={undo} disabled={saving} />
      </Screen>
    );
  }

  const volley = Math.min(progress.index + 1, drill.targets.length);
  return (
    <Screen
      tone={SKILL_TONES[drill.skill]}
      hero={
        <>
          <VolleyStrip hits={hits} count={drill.targets.length} />
          <View style={styles.board}>
            <Dartboard
              target={shown}
              counted={countedZones(drill, shown)}
              counts={drill.counts}
              size={Math.min(width - 2 * Spacing.lg, 300, Math.max(180, height - 460))}
              landed={landing?.hits ?? null}
            />
          </View>
          <View style={styles.aim}>
            <Text variant="display">{targetLabel(shown)}</Text>
            <View style={styles.counts}>
              <Text variant="strong">
                {t.run.volley(volley, drill.targets.length)}
                {progress.points !== null && `, ${t.points(progress.points)}`}
              </Text>
              {aim !== null && (
                <Text color={progress.hits >= aim ? 'accent' : 'textSecondary'}>
                  {t.run.aimed(progress.hits, aim)}
                </Text>
              )}
            </View>
          </View>
        </>
      }>
      <KeepAwake />
      <Text variant="strong" style={styles.question}>
        {countQuestion(drill, shown, t)}
      </Text>
      <View style={styles.row}>
        {[0, 1, 2, 3].map((n) => (
          <Key key={n} size="large" label={String(n)} disabled={!progress.target} onPress={() => score(n)} />
        ))}
      </View>
      {hits.length === 0 ? (
        <>
          <Text color="textSecondary">
            {[
              t.drills[drill.id].howTo,
              ...(aim === null ? [] : [t.run.aim(aim, drill.targets.length * DARTS_PER_TARGET)]),
              ...(record === null ? [] : [t.run.record(formatResult(drill, record, t))]),
            ].join(' ')}
          </Text>
          <View>
            <StepLink label={t.run.easier} drill={drillAtStep(drill, -1)} />
            <StepLink label={t.run.harder} drill={drillAtStep(drill, 1)} />
          </View>
        </>
      ) : (
        <Button kind="plain" title={t.run.undoLast} onPress={undo} />
      )}
    </Screen>
  );
}

const formatResult = (drill: Drill, value: number, t: Texts) =>
  drill.scoring === 'bobs27' ? t.points(value) : t.hits(value);

/** Remplace l'exercice par sa version au palier voisin. Au programme, elle compte pour le même élément. */
function StepLink({ label, drill }: { label: (name: string) => string; drill: Drill | undefined }) {
  const t = useTexts();
  const router = useRouter();
  if (!drill) return null;
  return <Button kind="plain" title={label(t.drills[drill.id].name)} onPress={() => router.setParams({ id: drill.id })} />;
}

/** Une barre par volée, remplie selon le nombre de touches. */
function VolleyStrip({ hits, count }: { hits: readonly number[]; count: number }) {
  const theme = useTheme();
  const duration = useDuration();
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.strip}>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[
            styles.volley,
            { backgroundColor: theme.surfacePressed, borderColor: i === hits.length ? theme.primary : theme.surfacePressed },
          ]}>
          <Animated.View
            style={{
              backgroundColor: Board.yellow,
              height: `${((hits[i] ?? 0) / DARTS_PER_TARGET) * 100}%`,
              transitionProperty: 'height',
              transitionDuration: duration(260),
              transitionTimingFunction: 'ease-out',
            }}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center' },
  aim: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  counts: { gap: 2 },
  strip: { flexDirection: 'row', gap: 3, height: 26 },
  volley: { flex: 1, borderRadius: 4, borderWidth: 1.5, overflow: 'hidden', justifyContent: 'flex-end' },
  question: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: Spacing.sm },
});
