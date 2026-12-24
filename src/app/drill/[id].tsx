import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Dartboard } from '@/components/board/dartboard';
import { FallingSegments } from '@/components/effects/falling-segments';
import { haptics } from '@/components/effects/haptics';
import { KeepAwake } from '@/components/keep-awake';
import { ResultHero } from '@/components/result-hero';
import { Button, Card, Key, Screen, StatRow, Text } from '@/components/ui';
import { Board, Spacing, type Tone } from '@/constants/theme';
import { drillAim } from '@/domain/coaching/aims';
import { DARTS_PER_TARGET, type Drill, drillProgress, getDrill, type Skill, targetLabel } from '@/domain/darts/drills';
import type { Dart } from '@/domain/darts/scoring';
import { percent } from '@/domain/format';
import { useDuration } from '@/hooks/use-duration';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { useTheme } from '@/hooks/use-theme';
import { listSessions } from '@/storage/sessions';

const SKILL_TONES: Record<Skill, Tone> = { singles: 'black', doubles: 'red', triples: 'green' };

/** Le temps de voir les fléchettes se planter avant de passer à la zone suivante. */
const LANDING_MS = 620;

export default function DrillScreen() {
  const { id, planItemId } = useLocalSearchParams<{ id: string; planItemId?: string }>();
  const drill = getDrill(id);
  if (!drill) {
    return (
      <Screen tone="black">
        <Text>Cet exercice n’existe pas.</Text>
      </Screen>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: drill.name }} />
      <DrillRunner drill={drill} planItemId={planItemId} />
    </>
  );
}

function DrillRunner({ drill, planItemId }: { drill: Drill; planItemId: string | undefined }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const [hits, setHits] = useState<number[]>([]);
  const [landing, setLanding] = useState<{ target: Dart; hits: number } | null>(null);
  const { save, saving } = useSaveSession(planItemId);

  const { data: sessions } = useQuery(listSessions);
  const aim = sessions ? drillAim(drill, sessions) : null;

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
    setHits((h) => h.slice(0, -1));
  };
  const score = (n: number) => {
    if (n > 0) haptics.hit();
    if (!still && progress.target) setLanding({ target: progress.target, hits: n });
    setHits((h) => [...h, n]);
  };

  if (!shown) {
    const out = progress.points !== null && progress.points <= 0;
    const reached = aim !== null && progress.hits >= aim;
    return (
      <Screen
        tone={out ? 'red' : 'green'}
        overlay={reached && <FallingSegments />}
        hero={
          <ResultHero
            value={percent(progress.hits / progress.attempts)}
            title={out ? 'Éliminé' : 'Exercice terminé'}
            subtitle={
              aim === null
                ? 'Première mesure. Elle servira de repère la prochaine fois.'
                : reached
                  ? `Objectif atteint : tu visais ${aim}. La prochaine fois, la barre montera.`
                  : `Tu visais ${aim}. Il t’en manque ${aim - progress.hits}.`
            }
          />
        }>
        <Card>
          <StatRow
            stats={[
              { label: 'Touchées', value: `${progress.hits}/${progress.attempts}` },
              ...(progress.points === null ? [] : [{ label: 'Points', value: String(progress.points) }]),
            ]}
          />
          <VolleyStrip hits={hits} count={drill.targets.length} />
        </Card>
        <Button
          title="Enregistrer"
          disabled={saving}
          onPress={() =>
            save({
              kind: 'drill',
              drillId: drill.id,
              darts: progress.attempts,
              hits: progress.hits,
              points: progress.points,
            })
          }
        />
        <Button kind="plain" title="Corriger la dernière volée" onPress={undo} disabled={saving} />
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
            <Dartboard target={shown} size={Math.min(width - 2 * Spacing.lg, 300, Math.max(180, height - 460))} landed={landing?.hits ?? null} />
          </View>
          <View style={styles.aim}>
            <Text variant="display">{targetLabel(shown)}</Text>
            <View style={styles.counts}>
              <Text variant="strong">
                Volée {volley} sur {drill.targets.length}
                {progress.points !== null && `, ${progress.points} points`}
              </Text>
              {aim !== null && (
                <Text color={progress.hits >= aim ? 'accent' : 'textSecondary'}>
                  {progress.hits} sur les {aim} visées
                </Text>
              )}
            </View>
          </View>
        </>
      }>
      <KeepAwake />
      <Text variant="strong" style={styles.question}>
        Combien de fléchettes touchées ?
      </Text>
      <View style={styles.row}>
        {[0, 1, 2, 3].map((n) => (
          <Key key={n} size="large" label={String(n)} disabled={!progress.target} onPress={() => score(n)} />
        ))}
      </View>
      {hits.length === 0 ? (
        <Text color="textSecondary">
          {drill.howTo}
          {aim !== null &&
            ` Vise ${aim} sur ${drill.targets.length * DARTS_PER_TARGET} : un peu mieux que d’habitude.`}
        </Text>
      ) : (
        <Button kind="plain" title="Annuler la dernière volée" onPress={undo} />
      )}
    </Screen>
  );
}

/** Une barre par volée, remplie selon le nombre de touches. */
function VolleyStrip({ hits, count }: { hits: number[]; count: number }) {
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
