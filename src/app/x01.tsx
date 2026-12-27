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
import { lengthWithoutLastVisit } from '@/domain/darts/undo';
import { replayX01, throwDart, x01Stats } from '@/domain/darts/x01';
import type { Texts } from '@/domain/i18n';
import { useCompact } from '@/hooks/use-compact';
import { useNextItem } from '@/hooks/use-next-item';
import { useTexts } from '@/hooks/use-language';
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
  const t = useTexts();
  const { list: darts, add, undo, cut } = useSoloRun<Dart>(run);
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
    const content = visit && x01Callout(visit, t);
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
            title={t.x01.toFinish(start)}
            subtitle={t.x01.outOn(dartLabel(darts[darts.length - 1]))}
          />
        }>
        <Card>
          <StatRow
            stats={[
              { label: t.averageLabel, value: t.decimal(stats.average) },
              { label: t.x01.firstNine, value: stats.first9 === null ? '–' : t.decimal(stats.first9) },
              { label: t.x01.checkout, value: t.percent(stats.checkoutRate ?? 0) },
            ]}
          />
          {aim !== null && (
            <Text>{stats.average >= aim ? t.x01.aimReached(aim) : t.x01.aimMissed(aim)}</Text>
          )}
        </Card>
        <SaveButtons
          title={t.x01.save}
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
        <Button kind="plain" title={t.x01.fixLast} onPress={undo} disabled={saving} />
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
            <View accessible accessibilityLabel={t.x01.remaining(game.remaining)} style={styles.score}>
              <RollingNumber value={game.remaining} size={compact ? 104 : 148} color="#FFFFFF" />
            </View>
            <View style={styles.stats}>
              <Stat label={t.averageLabel} value={t.decimal(stats.average)} />
              {!compact && <Stat label={t.x01.best} value={lastVisit ? String(stats.best) : '–'} />}
            </View>
          </View>
          <View style={styles.advice}>
            {checkout ? (
              <CheckoutPath darts={checkout} />
            ) : (
              <Text color="textSecondary">{hint(lastVisit, stats.darts, aim, t)}</Text>
            )}
          </View>
          <VisitSlots darts={game.current} previous={lastVisit?.darts} total />
        </>
      }>
      <KeepAwake />
      <DartPad
        onDart={play}
        onUndo={undo}
        onUndoVisit={() => cut(lengthWithoutLastVisit(darts, (d) => replayX01(start, d).current.length > 0))}
        canUndo={darts.length > 0}
      />
    </Screen>
  );
}

function hint(
  lastVisit: { bust: boolean; scored: number } | undefined,
  darts: number,
  aim: number | null,
  { x01 }: Texts,
): string {
  if (lastVisit) return lastVisit.bust ? x01.busted : x01.lastVisit(lastVisit.scored);
  if (darts > 0) return x01.firstVisit;
  return aim === null ? x01.yourTurn : x01.yourTurnAim(aim);
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginBottom: -Spacing.md },
  score: { flex: 1 },
  stats: { width: 112, gap: Spacing.sm },
  // Hauteur fixe : le clavier ne bouge pas quand une sortie devient possible.
  advice: { height: 40, justifyContent: 'center' },
});
