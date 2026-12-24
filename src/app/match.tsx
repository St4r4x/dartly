import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DartPad } from '@/components/dart-pad';
import { Button, Card, Row, Screen, Segmented, Text, TextField } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Radius, Spacing } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import {
  MAX_PLAYERS,
  type MatchSetup,
  type MatchState,
  playerNames,
  playerStats,
  replayMatch,
} from '@/domain/darts/match';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { decimal, plural } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { useTheme } from '@/hooks/use-theme';
import { getMatchSetup, type SavedMatchSetup, saveMatchSetup } from '@/storage/match-setup';

/** Le propriétaire du téléphone est toujours le premier joueur : ses fléchettes comptent dans ses progrès. */
const ME = 'Moi';

const STARTS = [301, 501, 701].map((value) => ({ value, label: String(value) }));
const LEGS = [1, 2, 3].map((value) => ({ value, label: String(value) }));

export default function MatchScreen() {
  const { data: saved } = useQuery(getMatchSetup);
  const [game, setGame] = useState<{ setup: MatchSetup; names: string[] } | null>(null);

  if (game) return <Game {...game} />;
  return <Screen>{saved && <SetupForm initial={saved} onStart={setGame} />}</Screen>;
}

function SetupForm({
  initial,
  onStart,
}: {
  initial: SavedMatchSetup;
  onStart: (game: { setup: MatchSetup; names: string[] }) => void;
}) {
  const db = useSQLiteContext();
  const [start, setStart] = useState(initial.start);
  const [legsToWin, setLegsToWin] = useState(initial.legsToWin);
  const [opponents, setOpponents] = useState(initial.opponents);
  const [starter, setStarter] = useState(0);

  const names = playerNames([ME, ...opponents]);
  const labels = names ?? [ME, ...opponents];

  const begin = () => {
    if (!names) return;
    // Sans gravité si l'écriture échoue : les réglages seront à refaire la prochaine fois.
    saveMatchSetup(db, { start, legsToWin, opponents }).catch((e) => console.warn('Saving the match setup failed', e));
    onStart({ names, setup: { start, legsToWin, starter, players: names.length } });
  };

  return (
    <>
      <Card>
        <Text variant="heading">Adversaires</Text>
        {opponents.map((name, i) => (
          <View key={i} style={styles.opponent}>
            <View style={styles.name}>
              <TextField
                label={`Prénom du joueur ${i + 2}`}
                placeholder={`Joueur ${i + 2}`}
                value={name}
                onChangeText={(text) => setOpponents(opponents.map((o, j) => (j === i ? text : o)))}
                maxLength={12}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            {opponents.length > 1 && (
              <Button
                kind="plain"
                title="Retirer"
                accessibilityLabel={`Retirer ${labels[i + 1] || `Joueur ${i + 2}`}`}
                onPress={() => {
                  setOpponents(opponents.filter((_, j) => j !== i));
                  setStarter(0);
                }}
              />
            )}
          </View>
        ))}
        {opponents.length < MAX_PLAYERS - 1 && (
          <Button kind="secondary" title="Ajouter un joueur" onPress={() => setOpponents([...opponents, ''])} />
        )}
        {!names && <Text color="danger">Deux joueurs ont le même prénom.</Text>}
      </Card>
      <Card>
        <Text variant="heading">Qui commence ?</Text>
        <Segmented
          label="Qui commence"
          options={labels.map((label, value) => ({ value, label }))}
          value={starter}
          onChange={setStarter}
        />
        <Text variant="caption">Le premier lanceur change ensuite à chaque manche.</Text>
      </Card>
      <Card>
        <Text variant="heading">Partie</Text>
        <Segmented label="Score de départ" options={STARTS} value={start} onChange={setStart} />
        <Text variant="strong">Manches à gagner</Text>
        <Segmented label="Manches à gagner" options={LEGS} value={legsToWin} onChange={setLegsToWin} />
      </Card>
      <Button title="Commencer" onPress={begin} disabled={!names} />
    </>
  );
}

function Game({ setup, names }: { setup: MatchSetup; names: string[] }) {
  const [darts, setDarts] = useState<Dart[]>([]);
  const { save, saving } = useSaveSession(undefined);
  const match = replayMatch(setup, darts);
  const undo = () => setDarts((d) => d.slice(0, -1));

  if (match.winner !== null) {
    const stats = names.map((_, i) => playerStats(match, i));
    return (
      <Screen>
        <Card>
          <Text variant="title">{match.winner === 0 ? 'Tu gagnes la partie !' : `${names[match.winner]} gagne la partie`}</Text>
          {names.map((name, i) => (
            <Row
              key={name}
              title={name}
              subtitle={`${plural(match.wins[i], 'manche')}, meilleure volée ${stats[i].best}`}
              value={`Moy. ${decimal(stats[i].average)}`}
            />
          ))}
        </Card>
        <Button
          title="Enregistrer la partie"
          disabled={saving}
          onPress={() =>
            save({
              kind: 'x01',
              start: setup.start,
              darts: stats[0].darts,
              average: stats[0].average,
              checkoutAttempts: stats[0].checkoutAttempts,
              match: {
                players: names.map((name, i) => ({ name, legs: match.wins[i], average: stats[i].average })),
              },
            })
          }
        />
        <Button kind="plain" title="Corriger la dernière fléchette" onPress={undo} disabled={saving} />
        <Text variant="caption">Seules tes fléchettes comptent dans tes progrès.</Text>
      </Screen>
    );
  }

  const player = match.players[match.turn];
  const checkout = suggestCheckout(player.remaining, 3 - player.current.length);
  return (
    <Screen>
      <View style={styles.board}>
        {names.map((name, i) => (
          <PlayerScore key={name} name={name} match={match} player={i} showLegs={setup.legsToWin > 1} />
        ))}
      </View>
      <View>
        <Text style={styles.centered}>{announce(match, names, setup)}</Text>
        <Text variant="strong" color="accent" style={styles.centered}>
          {checkout ? checkout.map(dartLabel).join('  ') : ' '}
        </Text>
      </View>
      <VisitSlots darts={player.current} />
      <DartPad onDart={(dart) => setDarts((d) => [...d, dart])} onUndo={undo} canUndo={darts.length > 0} />
    </Screen>
  );
}

/** Ce qui vient de se passer, puis à qui de jouer. */
function announce(match: MatchState, names: string[], setup: MatchSetup): string {
  const next = match.turn === 0 ? 'À toi de jouer' : `À ${names[match.turn]} de jouer`;
  if (match.players[match.turn].current.length > 0) return next;

  const legStarted = match.players.some((p) => p.visits.length > 0);
  if (!legStarted) {
    const last = match.legs.at(-1);
    if (!last) return next;
    return `${last.winner === 0 ? 'Tu gagnes la manche' : `${names[last.winner]} gagne la manche`}. ${next}`;
  }
  const previous = (match.turn + setup.players - 1) % setup.players;
  const visit = match.players[previous].visits.at(-1);
  if (!visit) return next;
  return `${names[previous]} : ${visit.bust ? 'volée annulée' : plural(visit.scored, 'point')}. ${next}`;
}

function PlayerScore({
  name,
  match,
  player,
  showLegs,
}: {
  name: string;
  match: MatchState;
  player: number;
  showLegs: boolean;
}) {
  const theme = useTheme();
  const active = match.turn === player;
  const { remaining } = match.players[player];
  const legs = plural(match.wins[player], 'manche');
  const average = decimal(playerStats(match, player).average);

  return (
    <View
      accessible
      accessibilityLabel={`${name}, reste ${remaining}, moyenne ${average}${showLegs ? `, ${legs}` : ''}`}
      accessibilityState={{ selected: active }}
      style={[
        styles.player,
        { backgroundColor: active ? theme.accentSoft : theme.surface, borderColor: active ? theme.accent : theme.surface },
      ]}>
      <Text variant="caption" color={active ? 'text' : 'textSecondary'} numberOfLines={1}>
        {name}
      </Text>
      <Text variant="title" style={styles.remaining}>
        {remaining}
      </Text>
      <Text variant="caption">Moy. {average}</Text>
      {showLegs && <Text variant="caption">{legs}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  opponent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1 },
  board: { flexDirection: 'row', gap: Spacing.sm },
  player: { flex: 1, borderWidth: 2, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center' },
  remaining: { fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' },
});
