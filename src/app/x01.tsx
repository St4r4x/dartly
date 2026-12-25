import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CheckoutPath } from '@/components/checkout-path';
import { DartPad } from '@/components/dart-pad';
import { Callout, useCallout } from '@/components/effects/callout';
import { FallingSegments } from '@/components/effects/falling-segments';
import { haptics } from '@/components/effects/haptics';
import { RollingNumber } from '@/components/effects/rolling-number';
import { x01Callout } from '@/components/effects/visit-effects';
import { KeepAwake } from '@/components/keep-awake';
import { ResultHero } from '@/components/result-hero';
import { SaveButtons } from '@/components/save-buttons';
import { SoloGate } from '@/components/solo-gate';
import { Button, Card, Screen, Stat, StatRow, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Spacing } from '@/constants/theme';
import { averageAim } from '@/domain/coaching/aims';
import { suggestCheckout } from '@/domain/darts/checkout';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { type SoloRun, x01RunId } from '@/domain/darts/solo-run';
import { replayX01, throwDart, x01Stats } from '@/domain/darts/x01';
import { decimal, percent } from '@/domain/format';
import { useCompact } from '@/hooks/use-compact';
import { useNextItem } from '@/hooks/use-next-item';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { useSoloRun } from '@/hooks/use-solo-run';
import { listSessions } from '@/storage/sessions';

export default function X01Screen() {
  const params = useLocalSearchParams<{ start?: string; planItemId?: string }>();
  const start = [301, 501, 701].includes(Number(params.start)) ? Number(params.start) : 501;
  return (
    <SoloGate key={`${start}-${params.planItemId}`} id={x01RunId(start)} planItemId={params.planItemId} tone="black">
      {(run) => <X01Game start={start} run={run} />}
    </SoloGate>
  );
}

function X01Game({ start, run }: { start: number; run: SoloRun }) {
  const { list: darts, add, undo } = useSoloRun<Dart>(run);
  const { save, saving } = useSaveSession(run.planItemId);
  const next = useNextItem(run.planItemId);
  const { callout, show } = useCallout();
  const compact = useCompact();

  const { data: sessions } = useQuery(listSessions);
  const aim = sessions ? averageAim(sessions) : null;

  const game = replayX01(start, darts);
  const stats = x01Stats(game);
  const lastVisit = game.visits.at(-1);
  const checkout = game.finished ? null : suggestCheckout(game.remaining, 3 - game.current.length);

  const play = (dart: Dart) => {
    const after = throwDart(game, dart);
    const visit = after.visits.length > game.visits.length && !after.finished ? after.visits.at(-1)! : null;
    const content = visit && x01Callout(visit);
    if (content) show(content);
    if (visit?.bust) haptics.fail();
    else if (content) haptics.success();
    else haptics.hit();
    add(dart);
  };

  if (game.finished) {
    return (
      <Screen
        tone="green"
        overlay={<FallingSegments />}
        hero={
          <ResultHero
            value={String(stats.darts)}
            title={`fléchettes pour finir ${start}`}
            subtitle={`Sortie sur ${dartLabel(darts[darts.length - 1])}`}
          />
        }>
        <Card>
          <StatRow
            stats={[
              { label: 'Moyenne', value: decimal(stats.average) },
              { label: '9 premières', value: stats.first9 === null ? '–' : decimal(stats.first9) },
              { label: 'Sortie', value: percent(stats.checkoutRate ?? 0) },
            ]}
          />
          {aim !== null && (
            <Text>
              {stats.average >= aim ? `Objectif atteint : tu visais ${aim} de moyenne.` : `Tu visais ${aim} de moyenne.`}
            </Text>
          )}
        </Card>
        <SaveButtons
          title="Enregistrer la partie"
          next={next}
          saving={saving}
          onSave={(onSaved) =>
            save(
              {
                kind: 'x01',
                start,
                darts: stats.darts,
                average: stats.average,
                checkoutAttempts: game.checkoutAttempts,
                match: null,
              },
              { log: darts, onSaved },
            )
          }
        />
        <Button kind="plain" title="Corriger la dernière fléchette" onPress={undo} disabled={saving} />
      </Screen>
    );
  }

  return (
    <Screen
      tone="black"
      overlay={<Callout callout={callout} />}
      hero={
        <>
          <View style={styles.board}>
            <View accessible accessibilityLabel={`Reste ${game.remaining}`} style={styles.score}>
              <RollingNumber value={game.remaining} size={compact ? 104 : 148} color="#FFFFFF" />
            </View>
            <View style={styles.stats}>
              <Stat label="Moyenne" value={decimal(stats.average)} />
              {!compact && <Stat label="Meilleure volée" value={lastVisit ? String(stats.best) : '–'} />}
            </View>
          </View>
          <View style={styles.advice}>
            {checkout ? (
              <CheckoutPath darts={checkout} />
            ) : (
              <Text color="textSecondary">{hint(lastVisit, stats.darts, aim)}</Text>
            )}
          </View>
          <VisitSlots darts={game.current} previous={lastVisit?.darts} total />
        </>
      }>
      <KeepAwake />
      <DartPad onDart={play} onUndo={undo} canUndo={darts.length > 0} />
    </Screen>
  );
}

function hint(lastVisit: { bust: boolean; scored: number } | undefined, darts: number, aim: number | null): string {
  if (lastVisit?.bust) return 'Volée annulée : trop de points';
  if (lastVisit) return `Volée précédente : ${lastVisit.scored}`;
  if (darts > 0) return 'Première volée';
  return aim === null ? 'À toi de jouer' : `À toi de jouer, vise ${aim} de moyenne`;
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginBottom: -Spacing.md },
  score: { flex: 1 },
  stats: { width: 112, gap: Spacing.sm },
  // Hauteur fixe : le clavier ne bouge pas quand une sortie devient possible.
  advice: { height: 40, justifyContent: 'center' },
});
