import { FallingSegments } from '@/components/effects/falling-segments';
import { ResultHero } from '@/components/result-hero';
import { Button, Card, Row, Screen, Text } from '@/components/ui';
import { useTexts } from '@/hooks/use-language';

type Props = {
  names: string[];
  winner: number;
  /** Joueur qui lancera en premier à la revanche. */
  nextStarter: number;
  /** Une ligne par joueur, dans l'ordre de `names`. */
  results: { subtitle: string; value: string }[];
  saving: boolean;
  onSave: () => void;
  /** Enregistre, puis relance la même partie. */
  onRematch: () => void;
  onUndo: () => void;
};

export function MatchEnd({ names, winner, nextStarter, results, saving, onSave, onRematch, onUndo }: Props) {
  const { match, x01 } = useTexts();
  const mine = winner === 0;
  return (
    <Screen
      tone={mine ? 'green' : 'red'}
      overlay={<FallingSegments />}
      hero={<ResultHero title={match.won(mine ? null : names[winner])} />}>
      <Card>
        {names.map((name, i) => (
          <Row key={name} title={name} {...results[i]} />
        ))}
      </Card>
      <Button title={x01.save} disabled={saving} onPress={onSave} />
      <Button kind="secondary" title={match.rematch} disabled={saving} onPress={onRematch} />
      <Button kind="plain" title={x01.fixLast} onPress={onUndo} disabled={saving} />
      <Text variant="caption">{match.rematchText(nextStarter === 0 ? null : names[nextStarter])}</Text>
    </Screen>
  );
}
