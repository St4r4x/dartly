import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Segmented, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { CricketOrder, CricketScoring } from '@/domain/darts/cricket';
import { areUnique, MAX_PLAYERS, playerNames } from '@/domain/darts/match';
import { useTexts } from '@/hooks/use-language';
import { type SavedMatchSetup, saveMatchSetup } from '@/storage/match-setup';
import type { OngoingMatch } from '@/storage/ongoing-match';

const STARTS = [301, 501, 701].map((value) => ({ value, label: String(value) }));
const LEGS = [1, 2, 3].map((value) => ({ value, label: String(value) }));
const SCORINGS: readonly CricketScoring[] = ['cut-throat', 'standard', 'none'];
const ORDERS: readonly CricketOrder[] = ['free', 'bull-last', 'strict'];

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
  const { opponents, legsToWin, start, cricket } = form;

  // Le propriétaire du téléphone est toujours le premier joueur : ses fléchettes comptent dans ses progrès.
  const names = playerNames([t.match.me, ...opponents], t);
  const valid = areUnique(names);

  const begin = () => {
    if (!valid) return;
    // Sans gravité si l'écriture échoue : les réglages seront à refaire la prochaine fois.
    saveMatchSetup(db, form).catch((e) => console.warn('Saving the match setup failed', e));
    onStart({ game, names, setup: { players: names.length, starter, legsToWin }, start, cricket, darts: [] });
  };

  return (
    <>
      <Card>
        <Text variant="heading">{t.match.opponents}</Text>
        {opponents.map((name, i) => (
          <View key={i} style={styles.opponent}>
            <View style={styles.name}>
              <TextField
                label={t.match.nameOf(i + 2)}
                placeholder={t.match.player(i + 2)}
                value={name}
                onChangeText={(text) => setForm({ ...form, opponents: opponents.map((o, j) => (j === i ? text : o)) })}
                maxLength={12}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            {opponents.length > 1 && (
              <Button
                kind="plain"
                title={t.match.remove}
                accessibilityLabel={t.match.removeName(names[i + 1])}
                onPress={() => {
                  setForm({ ...form, opponents: opponents.filter((_, j) => j !== i) });
                  setStarter(0);
                }}
              />
            )}
          </View>
        ))}
        {opponents.length < MAX_PLAYERS - 1 && (
          <Button
            kind="secondary"
            title={t.match.add}
            onPress={() => setForm({ ...form, opponents: [...opponents, ''] })}
          />
        )}
        {!valid && <Text color="danger">{t.match.sameName}</Text>}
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
          options={names.map((label, value) => ({ value, label }))}
          value={starter}
          onChange={setStarter}
        />
        <Text variant="caption">{t.match.starterText}</Text>
      </Card>
      {ongoing && (
        <Text color="textSecondary">{t.match.willReplace(t.list(ongoing.names.slice(1)))}</Text>
      )}
      <Button title={t.match.begin} onPress={begin} disabled={!valid} />
    </>
  );
}

const styles = StyleSheet.create({
  opponent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1 },
});
