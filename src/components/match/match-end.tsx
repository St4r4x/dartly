import { StyleSheet, View } from 'react-native';

import { FallingSegments } from '@/components/effects/falling-segments';
import { ResultHero } from '@/components/result-hero';
import { Button, Card, Row, Screen, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { whoIs } from '@/domain/darts/sides';
import { useTexts } from '@/hooks/use-language';

type Props = {
  sides: string[][];
  winner: number;
  /** Camp qui lancera en premier à la revanche. */
  nextStarter: number;
  /** Une ligne par camp, dans l'ordre de `sides`. `members` : le résultat de chacun dans une équipe. */
  results: { subtitle: string; value: string; members?: string[] }[];
  saving: boolean;
  onSave: () => void;
  /** Enregistre, puis relance la même partie. */
  onRematch: () => void;
  onUndo: () => void;
};

export function MatchEnd({ sides, winner, nextStarter, results, saving, onSave, onRematch, onUndo }: Props) {
  const t = useTexts();
  const { match, x01 } = t;
  const mine = winner === 0;
  return (
    <Screen
      tone={mine ? 'green' : 'red'}
      overlay={<FallingSegments />}
      hero={<ResultHero title={match.won(...whoIs(sides, winner, t))} />}>
      <Card>
        {sides.map((side, i) => (
          <SideRows key={side[0]} side={side} {...results[i]} />
        ))}
      </Card>
      <Button title={x01.save} disabled={saving} onPress={onSave} />
      <Button kind="secondary" title={match.rematch} disabled={saving} onPress={onRematch} />
      <Button kind="plain" title={x01.fixLast} onPress={onUndo} disabled={saving} />
      <Text variant="caption">{match.rematchText(nextStarter === 0 ? null : sides[nextStarter][0])}</Text>
    </Screen>
  );
}

type SideProps = { side: readonly string[]; subtitle: string; value: string; members?: string[] };

/** Résultat d'un camp, puis celui de chaque joueur quand c'est une équipe. */
export function SideRows({ side, subtitle, value, members }: SideProps) {
  const t = useTexts();
  return (
    <View>
      <Row title={t.list(side)} subtitle={subtitle} value={value} />
      {members?.map((result, i) => (
        <View key={side[i]} accessible style={styles.member}>
          <Text style={styles.name}>{side[i]}</Text>
          <Text color="textSecondary">{result}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  member: { flexDirection: 'row', gap: Spacing.md, paddingLeft: Spacing.lg, paddingVertical: Spacing.xs },
  name: { flex: 1 },
});
