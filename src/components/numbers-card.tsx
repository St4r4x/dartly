import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MiniBoard } from '@/components/board/mini-board';
import { RateBoard } from '@/components/board/rate-board';
import { Button, Card, Row, Text } from '@/components/ui';
import { type Skill, SKILL_LABELS } from '@/domain/darts/drills';
import { dartLabel } from '@/domain/darts/scoring';
import { type DrillLog, MIN_NUMBER_DARTS, type NumberStat, numberStats } from '@/domain/darts/session-log';
import { percent } from '@/domain/format';

/** Longueur des listes « À travailler » et « Tes meilleurs ». */
const SHORT = 3;

const rate = (s: NumberStat) => s.hits / s.darts;

/** Réussite numéro par numéro, tirée du détail des exercices. */
export function NumbersCard({ logs, skill }: { logs: readonly DrillLog[]; skill: Skill }) {
  const [all, setAll] = useState(false);
  const stats = numberStats(logs, skill);
  // Avec peu de numéros, les deux listes se recouperaient : une seule suffit, sans dessin.
  const many = stats.length > 2 * SHORT;

  return (
    <Card>
      <Text variant="heading">{SKILL_LABELS[skill]}, numéro par numéro</Text>
      {stats.length === 0 && (
        <Text color="textSecondary">
          À partir de {MIN_NUMBER_DARTS} fléchettes sur un même numéro, dans les exercices moyens et difficiles, tu verras
          ici lesquels tu réussis le mieux.
        </Text>
      )}
      {many && (
        <View style={styles.board}>
          <RateBoard stats={stats} size={250} />
          <Text variant="caption" style={styles.legend}>
            Plus c’est vert, plus tu touches. Case vide : pas encore {MIN_NUMBER_DARTS} fléchettes.
          </Text>
        </View>
      )}
      {many && !all ? (
        <>
          <Numbers title="À travailler" stats={stats.slice(-SHORT).sort((a, b) => rate(a) - rate(b))} />
          <Numbers title="Tes meilleurs" stats={stats.slice(0, SHORT).sort((a, b) => rate(b) - rate(a))} />
        </>
      ) : (
        <Numbers stats={stats} />
      )}
      {many && (
        <Button kind="plain" title={all ? 'Réduire' : 'Voir tous les numéros'} onPress={() => setAll(!all)} />
      )}
    </Card>
  );
}

function Numbers({ title, stats }: { title?: string; stats: NumberStat[] }) {
  return (
    <>
      {title && <Text variant="strong">{title}</Text>}
      {stats.map((s) => (
        <Row
          key={dartLabel(s.target)}
          icon={<MiniBoard zone={s.target} size={40} />}
          title={dartLabel(s.target)}
          subtitle={`${s.hits} sur ${s.darts}`}
          value={percent(rate(s))}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center', gap: 4 },
  legend: { textAlign: 'center' },
});
