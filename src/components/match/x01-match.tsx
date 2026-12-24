import { StyleSheet, View } from 'react-native';

import { DartPad } from '@/components/dart-pad';
import { KeepAwake } from '@/components/keep-awake';
import { Screen, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Radius, Spacing } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import { playerLegs, replayMatch, x01PlayerStats, x01Rules } from '@/domain/darts/match';
import { dartLabel } from '@/domain/darts/scoring';
import { decimal, plural } from '@/domain/format';
import { useMatchDarts } from '@/hooks/use-match-darts';
import { useSaveSession } from '@/hooks/use-save-session';
import { useTheme } from '@/hooks/use-theme';
import type { OngoingMatch } from '@/storage/ongoing-match';

import { announce } from './announce';
import { MatchEnd } from './match-end';

export function X01Match({ initial }: { initial: OngoingMatch }) {
  const { names, setup, start } = initial;
  const { darts, play, undo } = useMatchDarts(initial);
  const { save, saving } = useSaveSession(undefined);
  const match = replayMatch(x01Rules(start), setup, darts);
  const stats = names.map((_, i) => x01PlayerStats(playerLegs(match, i)));

  if (match.winner !== null) {
    return (
      <MatchEnd
        names={names}
        winner={match.winner}
        results={stats.map((s, i) => ({
          subtitle: `${plural(match.wins[i], 'manche')}, meilleure volée ${s.best}`,
          value: `Moy. ${decimal(s.average)}`,
        }))}
        saving={saving}
        onUndo={undo}
        onSave={() =>
          save({
            kind: 'x01',
            start,
            darts: stats[0].darts,
            average: stats[0].average,
            checkoutAttempts: stats[0].checkoutAttempts,
            match: { players: names.map((name, i) => ({ name, legs: match.wins[i], average: stats[i].average })) },
          })
        }
      />
    );
  }

  const player = match.players[match.turn];
  const checkout = suggestCheckout(player.remaining, 3 - player.current.length);
  return (
    <Screen>
      <KeepAwake />
      <View style={styles.board}>
        {names.map((name, i) => (
          <PlayerScore
            key={name}
            name={name}
            active={match.turn === i}
            remaining={match.players[i].remaining}
            average={stats[i].average}
            legs={setup.legsToWin > 1 ? match.wins[i] : null}
          />
        ))}
      </View>
      <View>
        <Text style={styles.centered}>
          {announce(match, names, (v) => (v.bust ? 'volée annulée' : plural(v.scored, 'point')))}
        </Text>
        <Text variant="strong" color="accent" style={styles.centered}>
          {checkout ? checkout.map(dartLabel).join('  ') : ' '}
        </Text>
      </View>
      <VisitSlots darts={player.current} />
      <DartPad onDart={play} onUndo={undo} canUndo={darts.length > 0} />
    </Screen>
  );
}

function PlayerScore({
  name,
  active,
  remaining,
  average,
  legs,
}: {
  name: string;
  active: boolean;
  remaining: number;
  average: number;
  /** null quand la partie se joue en une manche. */
  legs: number | null;
}) {
  const theme = useTheme();
  const won = legs === null ? '' : plural(legs, 'manche');
  return (
    <View
      accessible
      accessibilityLabel={`${name}, reste ${remaining}, moyenne ${decimal(average)}${won && `, ${won}`}`}
      accessibilityState={{ selected: active }}
      style={[
        styles.player,
        {
          backgroundColor: active ? theme.accentSoft : theme.surface,
          borderColor: active ? theme.accent : theme.surface,
        },
      ]}>
      <Text variant="caption" color={active ? 'text' : 'textSecondary'} numberOfLines={1}>
        {name}
      </Text>
      <Text variant="title" style={styles.remaining}>
        {remaining}
      </Text>
      <Text variant="caption">Moy. {decimal(average)}</Text>
      {won !== '' && <Text variant="caption">{won}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', gap: Spacing.sm },
  player: { flex: 1, borderWidth: 2, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center' },
  remaining: { fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' },
});
