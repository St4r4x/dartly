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
  return (
    <Screen>
      <Card>
        <Text variant="title">{winner === 0 ? 'Tu gagnes la partie !' : `${names[winner]} gagne la partie`}</Text>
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
