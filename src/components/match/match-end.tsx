import { FallingSegments } from '@/components/effects/falling-segments';
import { ResultHero } from '@/components/result-hero';
import { Button, Card, Row, Screen, Text } from '@/components/ui';

type Props = {
  names: string[];
  winner: number;
  /** Une ligne par joueur, dans l'ordre de `names`. */
  results: { subtitle: string; value: string }[];
  saving: boolean;
  onSave: () => void;
  onUndo: () => void;
};

export function MatchEnd({ names, winner, results, saving, onSave, onUndo }: Props) {
  const mine = winner === 0;
  return (
    <Screen
      tone={mine ? 'green' : 'red'}
      overlay={<FallingSegments />}
      hero={<ResultHero title={mine ? 'Tu gagnes la partie !' : `${names[winner]} gagne la partie`} />}>
      <Card>
        {names.map((name, i) => (
          <Row key={name} title={name} {...results[i]} />
        ))}
      </Card>
      <Button title="Enregistrer la partie" disabled={saving} onPress={onSave} />
      <Button kind="plain" title="Corriger la dernière fléchette" onPress={onUndo} disabled={saving} />
      <Text variant="caption">Seules tes fléchettes comptent dans tes progrès.</Text>
    </Screen>
  );
}
