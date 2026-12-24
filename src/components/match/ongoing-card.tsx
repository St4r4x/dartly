import { useState } from 'react';

import { CricketIcon, ScoreIcon } from '@/components/plan-icon';
import { Button, Card, Row, Text } from '@/components/ui';
import { listNames, plural } from '@/domain/format';
import type { OngoingMatch } from '@/storage/ongoing-match';

export function OngoingCard({ match, onAbandon }: { match: OngoingMatch; onAbandon: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const { game, names, start, darts } = match;

  return (
    <Card tone="black">
      <Text variant="heading">Partie en cours</Text>
      <Row
        icon={game === 'cricket' ? <CricketIcon /> : <ScoreIcon score={start} />}
        title={`${game === 'cricket' ? 'Cricket' : start} contre ${listNames(names.slice(1))}`}
        subtitle={plural(darts.length, 'fléchette lancée', 'fléchettes lancées')}
        value="Reprendre"
        href={{ pathname: '/match', params: { game, resume: '1' } }}
      />
      {confirming ? (
        <>
          <Text>Les scores de cette partie seront perdus.</Text>
          <Button title="Garder la partie" onPress={() => setConfirming(false)} />
          <Button kind="plain" title="Abandonner quand même" onPress={onAbandon} />
        </>
      ) : (
        <Button kind="plain" title="Abandonner" onPress={() => setConfirming(true)} />
      )}
    </Card>
  );
}
