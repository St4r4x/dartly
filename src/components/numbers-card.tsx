import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MiniBoard } from '@/components/board/mini-board';
import { RateBoard } from '@/components/board/rate-board';
import { Button, Card, Row, Text } from '@/components/ui';
import type { Skill } from '@/domain/darts/drills';
import { dartLabel } from '@/domain/darts/scoring';
import { type DrillLog, MIN_NUMBER_DARTS, type NumberStat, numberStats } from '@/domain/darts/session-log';
import { useTexts } from '@/hooks/use-language';

/** Longueur des listes « À travailler » et « Tes meilleurs ». */
const SHORT = 3;

const rate = (s: NumberStat) => s.hits / s.darts;

/** Réussite numéro par numéro, tirée du détail des exercices. */
export function NumbersCard({ logs, skill }: { logs: readonly DrillLog[]; skill: Skill }) {
  const { progress } = useTexts();
  const [all, setAll] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const stats = numberStats(logs, skill);
  // Avec peu de numéros, les deux listes se recouperaient : une seule suffit, sans dessin.
  const many = stats.length > 2 * SHORT;
  const describe = (segment: number) => {
    const stat = stats.find((s) => s.target.segment === segment);
    if (stat) return progress.numberRate(dartLabel(stat.target), stat.hits, stat.darts);
    return progress.numberMissing(segment === 25 ? 'Bull' : String(segment), MIN_NUMBER_DARTS);
  };

  return (
    <Card>
      <Text variant="heading">{progress.byNumber(skill)}</Text>
      {stats.length === 0 && <Text color="textSecondary">{progress.byNumberEmpty(MIN_NUMBER_DARTS)}</Text>}
      {many && (
        <View style={styles.board}>
          <RateBoard stats={stats} size={250} selected={selected} onSelect={setSelected} />
          <Text variant="strong">{selected === null ? progress.boardHint : describe(selected)}</Text>
          <Text variant="caption" style={styles.legend}>
            {progress.boardLegend(MIN_NUMBER_DARTS)}
          </Text>
        </View>
      )}
      {many && !all ? (
        <>
          <Numbers title={progress.toWorkOn} stats={stats.slice(-SHORT).sort((a, b) => rate(a) - rate(b))} />
          <Numbers title={progress.bestNumbers} stats={stats.slice(0, SHORT).sort((a, b) => rate(b) - rate(a))} />
        </>
      ) : (
        <Numbers stats={stats} />
      )}
      {many && <Button kind="plain" title={all ? progress.less : progress.allNumbers} onPress={() => setAll(!all)} />}
    </Card>
  );
}

function Numbers({ title, stats }: { title?: string; stats: NumberStat[] }) {
  const t = useTexts();
  return (
    <>
      {title && <Text variant="strong">{title}</Text>}
      {stats.map((s) => (
        <Row
          key={dartLabel(s.target)}
          icon={<MiniBoard zone={s.target} size={40} />}
          title={dartLabel(s.target)}
          subtitle={t.outOf(s.hits, s.darts)}
          value={t.percent(rate(s))}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center', gap: 4 },
  legend: { textAlign: 'center' },
});
