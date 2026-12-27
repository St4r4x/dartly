import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Segmented, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { CricketOrder, CricketScoring } from '@/domain/darts/cricket';
import {
  areTeams,
  areUnique,
  fitTeams,
  MAX_PLAYERS,
  playerNames,
  splitSides,
  type Teams,
  teamOptions,
} from '@/domain/darts/match';
import { opponentsOf } from '@/domain/darts/sides';
import { shuffle } from '@/domain/shuffle';
import { useTexts } from '@/hooks/use-language';
import { type SavedMatchSetup, saveMatchSetup } from '@/storage/match-setup';
import type { OngoingMatch } from '@/storage/ongoing-match';

const COUNTS = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => ({ value: i + 2, label: String(i + 2) }));
const STARTS = [301, 501, 701].map((value) => ({ value, label: String(value) }));
const LEGS = [1, 2, 3].map((value) => ({ value, label: String(value) }));
const SCORINGS: readonly CricketScoring[] = ['cut-throat', 'standard', 'none'];
const ORDERS: readonly CricketOrder[] = ['free', 'bull-last', 'strict'];

const sum = (sizes: Teams) => sizes.reduce((n, size) => n + size, 0);

export function SetupForm({
  game,
  initial,
  ongoing,
  onStart,
}: {
  game: OngoingMatch['game'];
  initial: SavedMatchSetup;
  /** Partie en cours, que la première fléchette de la nouvelle remplacera. */
  ongoing: OngoingMatch | null;
  onStart: (match: OngoingMatch) => void;
}) {
  const t = useTexts();
  const db = useSQLiteContext();
  const [form, setForm] = useState(initial);
  const [starter, setStarter] = useState(0);
  const { legsToWin, start, cricket } = form;
  const [count, choose] = useState(initial.opponents.length + 1);
  // Toujours complet : réduire le nombre de joueurs puis l'augmenter ne perd aucun prénom.
  const [others, setOthers] = useState(() =>
    Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => initial.opponents[i] ?? ''),
  );

  // Le propriétaire du téléphone est toujours le premier joueur : ses fléchettes comptent dans ses progrès.
  const opponents = others.slice(0, count - 1);
  const names = playerNames([t.match.me, ...opponents], t);
  const valid = areUnique(names);

  const options = teamOptions(count);
  const teams = fitTeams(count, form.teams);
  const inTeams = areTeams(teams);
  const split = (sizes: Teams | undefined) => {
    setForm({ ...form, teams: sizes });
    setStarter(0);
  };
  const setCount = (value: number) => {
    choose(value);
    setStarter(0);
  };

  const begin = () => {
    if (!valid) return;
    // Sans gravité si l'écriture échoue : les réglages seront à refaire la prochaine fois.
    saveMatchSetup(db, { ...form, opponents, teams }).catch((e) => console.warn('Saving the match setup failed', e));
    onStart({ game, names, teams, setup: { players: teams.length, starter, legsToWin }, start, cricket, darts: [] });
  };

  return (
    <>
      <Card>
        <Text variant="heading">{t.match.playerCount}</Text>
        <Segmented label={t.match.playerCount} options={COUNTS} value={count} onChange={setCount} />
        {options.length > 1 && (
          <>
            <Text variant="strong">{t.match.split}</Text>
            <Segmented
              label={t.match.split}
              options={options.map((sizes) => ({ value: sizes.join(), label: t.match.teams(sizes) }))}
              value={teams.join()}
              onChange={(key) => split(options.find((sizes) => sizes.join() === key))}
            />
            <Text variant="caption">{t.match.teamsHelp(teams)}</Text>
          </>
        )}
      </Card>

      <Card>
        <Text variant="heading">{inTeams ? t.match.split : t.match.opponents}</Text>
        {splitSides(names, teams).map((side, i) => (
          <View key={i} style={styles.side}>
            {inTeams && <Text variant="strong">{t.match.team(i)}</Text>}
            {side.map((_, at) => {
              const player = sum(teams.slice(0, i)) + at;
              if (player === 0) return inTeams && <Text key={player}>{t.match.me}</Text>;
              return (
                <TextField
                  key={player}
                  label={t.match.nameOf(player + 1)}
                  placeholder={t.match.player(player + 1)}
                  value={others[player - 1]}
                  onChangeText={(text) => setOthers(others.map((o, j) => (j === player - 1 ? text : o)))}
                  maxLength={12}
                  autoCapitalize="words"
                  autoCorrect={false}
                />
              );
            })}
          </View>
        ))}
        {!valid && <Text color="danger">{t.match.sameName}</Text>}
        {inTeams && (
          <Button
            kind="secondary"
            title={t.match.shuffle}
            onPress={() => setOthers([...shuffle(others.slice(0, count - 1)), ...others.slice(count - 1)])}
          />
        )}
      </Card>

      {game === 'cricket' && (
        <Card>
          <Text variant="heading">{t.match.rules}</Text>
          <Text variant="strong">{t.pointsLabel}</Text>
          <Segmented
            label={t.pointsLabel}
            options={SCORINGS.map((value) => ({ value, label: t.match.scoring[value] }))}
            value={cricket.scoring}
            onChange={(scoring) => setForm({ ...form, cricket: { ...cricket, scoring } })}
          />
          <Text variant="caption">{t.match.scoringHelp[cricket.scoring]}</Text>
          <Text variant="strong">{t.match.order}</Text>
          <Segmented
            label={t.match.order}
            options={ORDERS.map((value) => ({ value, label: t.match.orders[value] }))}
            value={cricket.order}
            onChange={(order) => setForm({ ...form, cricket: { ...cricket, order } })}
          />
          <Text variant="caption">{t.match.orderHelp[cricket.order]}</Text>
        </Card>
      )}

      <Card>
        {game === 'x01' && (
          <>
            <Text variant="heading">{t.match.start}</Text>
            <Segmented
              label={t.match.start}
              options={STARTS}
              value={start}
              onChange={(value) => setForm({ ...form, start: value })}
            />
          </>
        )}
        <Text variant="heading">{t.match.legsToWin}</Text>
        <Segmented
          label={t.match.legsToWin}
          options={LEGS}
          value={legsToWin}
          onChange={(value) => setForm({ ...form, legsToWin: value })}
        />
      </Card>

      <Card>
        <Text variant="heading">{t.match.whoStarts}</Text>
        <Segmented
          label={t.match.whoStartsLabel}
          options={splitSides(names, teams).map((side, value) => ({
            value,
            label: inTeams ? t.match.team(value) : side[0],
          }))}
          value={starter}
          onChange={setStarter}
        />
        <Text variant="caption">{inTeams ? t.match.starterTeams : t.match.starterText}</Text>
      </Card>
      {ongoing && <Text color="textSecondary">{t.match.willReplace(t.list(opponentsOf(ongoing)))}</Text>}
      <Button title={t.match.begin} onPress={begin} disabled={!valid} />
    </>
  );
}

const styles = StyleSheet.create({
  side: { gap: Spacing.sm },
});
