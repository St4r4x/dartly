import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DartPad } from '@/components/dart-pad';
import { Button, Card, Screen, StatRow, Text } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { replayX01, x01Stats } from '@/domain/darts/x01';
import { decimal, percent } from '@/domain/format';
import { useSaveSession } from '@/hooks/use-save-session';
import { useTheme } from '@/hooks/use-theme';

export default function X01Screen() {
  const params = useLocalSearchParams<{ start?: string; planItemId?: string }>();
  const start = [301, 501, 701].includes(Number(params.start)) ? Number(params.start) : 501;

  const [darts, setDarts] = useState<Dart[]>([]);
  const { save, saving } = useSaveSession(params.planItemId);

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
            })
          }
        />
        <Button kind="plain" title="Corriger la dernière fléchette" onPress={undo} disabled={saving} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.score}>
        <Text variant="display" accessibilityLabel={`Reste ${game.remaining}`}>
          {game.remaining}
        </Text>
        <Text color={checkout ? 'accent' : 'textSecondary'} variant={checkout ? 'strong' : 'body'}>
          {checkout ? checkout.map(dartLabel).join('  ') : hint(lastVisit, stats.average, stats.darts)}
        </Text>
      </View>
      <View style={styles.visit}>
        {[0, 1, 2].map((i) => (
          <DartSlot key={i} dart={game.current[i]} active={i === game.current.length} />
        ))}
      </View>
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

function hint(lastVisit: { bust: boolean } | undefined, average: number, darts: number): string {
  if (lastVisit?.bust) return 'Volée annulée : trop de points';
  return darts === 0 ? 'À toi de jouer' : `Moyenne ${decimal(average)}`;
}

function DartSlot({ dart, active }: { dart: Dart | undefined; active: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.slot, { backgroundColor: theme.surface, borderColor: active ? theme.accent : theme.surface }]}>
      <Text variant="heading" color={dart ? 'text' : 'textSecondary'}>
        {dart ? dartLabel(dart) : '–'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  score: { alignItems: 'center' },
  visit: { flexDirection: 'row', gap: Spacing.sm },
  slot: { flex: 1, height: 52, borderRadius: Radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
