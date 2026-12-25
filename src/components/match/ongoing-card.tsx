import { useState } from 'react';

import { CricketIcon, ScoreIcon } from '@/components/plan-icon';
import { Button, Card, Row, Text } from '@/components/ui';
import { useTexts } from '@/hooks/use-language';
import type { OngoingMatch } from '@/storage/ongoing-match';

export function OngoingCard({ match, onAbandon }: { match: OngoingMatch; onAbandon: () => void }) {
  const t = useTexts();
  const [confirming, setConfirming] = useState(false);
  const { game, names, start, darts } = match;

  return (
    <Card tone="black">
      <Text variant="heading">{t.match.ongoing}</Text>
      <Row
        icon={game === 'cricket' ? <CricketIcon /> : <ScoreIcon score={start} />}
        title={t.match.against(game === 'cricket' ? 'Cricket' : String(start), t.list(names.slice(1)))}
        subtitle={t.match.thrown(darts.length)}
        value={t.resume}
        href={{ pathname: '/match', params: { game, resume: '1' } }}
      />
      {confirming ? (
        <>
          <Text>{t.match.loseScores}</Text>
          <Button title={t.match.keep} onPress={() => setConfirming(false)} />
          <Button kind="plain" title={t.match.abandonAnyway} onPress={onAbandon} />
        </>
      ) : (
        <Button kind="plain" title={t.match.abandon} onPress={() => setConfirming(true)} />
      )}
    </Card>
  );
}
