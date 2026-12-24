import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DartPad } from '@/components/dart-pad';
import { KeepAwake } from '@/components/keep-awake';
import { Button, Card, Screen, StatRow, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { averageAim } from '@/domain/coaching/aims';
import { suggestCheckout } from '@/domain/darts/checkout';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { replayX01, x01Stats } from '@/domain/darts/x01';
import { decimal, percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { listSessions } from '@/storage/sessions';

export default function X01Screen() {
  const params = useLocalSearchParams<{ start?: string; planItemId?: string }>();
  const start = [301, 501, 701].includes(Number(params.start)) ? Number(params.start) : 501;

  const [darts, setDarts] = useState<Dart[]>([]);
  const { save, saving } = useSaveSession(params.planItemId);

  const { data: sessions } = useQuery(listSessions);
  const aim = sessions ? averageAim(sessions) : null;

  const game = replayX01(start, darts);
  const stats = x01Stats(game);
  const lastVisit = game.visits.at(-1);
  const checkout = game.finished ? null : suggestCheckout(game.remaining, 3 - game.current.length);
  const undo = () => setDarts((d) => d.slice(0, -1));

  if (game.finished) {
    return (
      <Screen>
        <Card>
          <Text variant="title">{start} terminé !</Text>
          <Text>
            En {stats.darts} fléchettes, avec une sortie sur {dartLabel(darts[darts.length - 1])}.
          </Text>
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
        <Button
          title="Enregistrer la partie"
          disabled={saving}
          onPress={() =>
            save({
              kind: 'x01',
              start,
              darts: stats.darts,
              average: stats.average,
              checkoutAttempts: game.checkoutAttempts,
              match: null,
            })
          }
        />
        <Button kind="plain" title="Corriger la dernière fléchette" onPress={undo} disabled={saving} />
      </Screen>
    );
  }

  return (
    <Screen>
      <KeepAwake />
      <View style={styles.score}>
        <Text variant="display" accessibilityLabel={`Reste ${game.remaining}`}>
          {game.remaining}
        </Text>
        <Text color={checkout ? 'accent' : 'textSecondary'} variant={checkout ? 'strong' : 'body'}>
          {checkout ? checkout.map(dartLabel).join('  ') : hint(lastVisit, stats.average, stats.darts, aim)}
        </Text>
      </View>
      <VisitSlots darts={game.current} />
      <DartPad
        onDart={(dart) => setDarts((d) => [...d, dart])}
        onUndo={undo}
        canUndo={darts.length > 0}
      />
      <StatRow
        stats={[
          { label: 'Moyenne', value: decimal(stats.average) },
          { label: 'Volée précédente', value: lastVisit ? (lastVisit.bust ? 'Bust' : String(lastVisit.scored)) : '–' },
          { label: 'Meilleure', value: String(stats.best) },
        ]}
      />
    </Screen>
  );
}

function hint(
  lastVisit: { bust: boolean } | undefined,
  average: number,
  darts: number,
  aim: number | null,
): string {
  if (lastVisit?.bust) return 'Volée annulée : trop de points';
  if (darts > 0) return `Moyenne ${decimal(average)}`;
  return aim === null ? 'À toi de jouer' : `À toi de jouer, vise ${aim} de moyenne`;
}

const styles = StyleSheet.create({
  score: { alignItems: 'center' },
});
