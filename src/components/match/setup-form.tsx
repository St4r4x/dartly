import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Segmented, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { CricketOrder, CricketScoring } from '@/domain/darts/cricket';
import { MAX_PLAYERS, playerNames } from '@/domain/darts/match';
import { listNames } from '@/domain/format';
import { type SavedMatchSetup, saveMatchSetup } from '@/storage/match-setup';
import type { OngoingMatch } from '@/storage/ongoing-match';

/** Le propriétaire du téléphone est toujours le premier joueur : ses fléchettes comptent dans ses progrès. */
const ME = 'Moi';

const STARTS = [301, 501, 701].map((value) => ({ value, label: String(value) }));
const LEGS = [1, 2, 3].map((value) => ({ value, label: String(value) }));
const SCORINGS: { value: CricketScoring; label: string }[] = [
  { value: 'cut-throat', label: 'Aux autres' },
  { value: 'standard', label: 'Pour soi' },
  { value: 'none', label: 'Sans points' },
];
const SCORING_HELP: Record<CricketScoring, string> = {
  'cut-throat':
    'Une cible que tu as fermée donne des points à ceux qui ne l’ont pas fermée. Pour gagner, ferme tout avec le moins de points.',
  standard:
    'Une cible que tu as fermée te rapporte des points tant qu’un adversaire ne l’a pas fermée. Pour gagner, ferme tout avec le plus de points.',
  none: 'Le premier à tout fermer gagne.',
};
const ORDERS: { value: CricketOrder; label: string }[] = [
  { value: 'free', label: 'Libre' },
  { value: 'bull-last', label: 'Bull à la fin' },
  { value: 'strict', label: 'Imposé' },
];
const ORDER_HELP: Record<CricketOrder, string> = {
  free: 'Les cibles se ferment dans n’importe quel ordre.',
  'bull-last': 'Le bull ne compte qu’une fois les numéros fermés.',
  strict: '20, 19, 18, 17, 16, 15, puis le bull.',
};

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
  const db = useSQLiteContext();
  const [form, setForm] = useState(initial);
  const [starter, setStarter] = useState(0);
  const { opponents, legsToWin, start, cricket } = form;

  const names = playerNames([ME, ...opponents]);
  const labels = [ME, ...opponents].map((name, i) => name.trim() || `Joueur ${i + 1}`);

  const begin = () => {
    if (!names) return;
    // Sans gravité si l'écriture échoue : les réglages seront à refaire la prochaine fois.
    saveMatchSetup(db, form).catch((e) => console.warn('Saving the match setup failed', e));
    onStart({ game, names, setup: { players: names.length, starter, legsToWin }, start, cricket, darts: [] });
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
                onChangeText={(text) => setForm({ ...form, opponents: opponents.map((o, j) => (j === i ? text : o)) })}
                maxLength={12}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            {opponents.length > 1 && (
              <Button
                kind="plain"
                title="Retirer"
                accessibilityLabel={`Retirer ${labels[i + 1]}`}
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
            title="Ajouter un joueur"
            onPress={() => setForm({ ...form, opponents: [...opponents, ''] })}
          />
        )}
        {!names && <Text color="danger">Deux joueurs ont le même prénom.</Text>}
      </Card>

      {game === 'cricket' && (
        <Card>
          <Text variant="heading">Règles</Text>
          <Text variant="strong">Points</Text>
          <Segmented
            label="Points"
            options={SCORINGS}
            value={cricket.scoring}
            onChange={(scoring) => setForm({ ...form, cricket: { ...cricket, scoring } })}
          />
          <Text variant="caption">{SCORING_HELP[cricket.scoring]}</Text>
          <Text variant="strong">Ordre</Text>
          <Segmented
            label="Ordre"
            options={ORDERS}
            value={cricket.order}
            onChange={(order) => setForm({ ...form, cricket: { ...cricket, order } })}
          />
          <Text variant="caption">{ORDER_HELP[cricket.order]}</Text>
        </Card>
      )}

      <Card>
        {game === 'x01' && (
          <>
            <Text variant="heading">Score de départ</Text>
            <Segmented
              label="Score de départ"
              options={STARTS}
              value={start}
              onChange={(value) => setForm({ ...form, start: value })}
            />
          </>
        )}
        <Text variant="heading">Manches à gagner</Text>
        <Segmented
          label="Manches à gagner"
          options={LEGS}
          value={legsToWin}
          onChange={(value) => setForm({ ...form, legsToWin: value })}
        />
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
      {ongoing && (
        <Text color="textSecondary">
          Cette partie remplacera celle en cours contre {listNames(ongoing.names.slice(1))}.
        </Text>
      )}
      <Button title="Commencer" onPress={begin} disabled={!names} />
    </>
  );
}

const styles = StyleSheet.create({
  opponent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1 },
});
