import { useRouter } from 'expo-router';
import { useState } from 'react';

import { CricketIcon, ScoreIcon } from '@/components/plan-icon';
import { useSheet } from '@/components/sheet';
import { Button, Card, Row, Text } from '@/components/ui';
import { opponentsOf } from '@/domain/darts/sides';
import { useTexts } from '@/hooks/use-language';
import type { OngoingMatch } from '@/storage/ongoing-match';

export function OngoingCard({ match, onAbandon }: { match: OngoingMatch; onAbandon: () => Promise<void> }) {
  const t = useTexts();
  const router = useRouter();
  const showSheet = useSheet();
  const [confirming, setConfirming] = useState(false);
  const { game, start, darts } = match;
  const href = { pathname: '/match', params: { game, resume: '1' } } as const;
  const row = {
    icon: game === 'cricket' ? <CricketIcon /> : <ScoreIcon score={start} />,
    title: t.match.against(game === 'cricket' ? 'Cricket' : String(start), t.list(opponentsOf(match))),
    subtitle: t.match.thrown(darts.length),
  };

  return (
    <Card tone="black">
      <Text variant="heading">{t.match.ongoing}</Text>
      <Row
        {...row}
        value={t.resume}
        href={href}
        onLongPress={() =>
          showSheet({
            ...row,
            actions: [
              { kind: 'main', icon: 'play', label: t.resume, onPress: () => router.push(href) },
              { kind: 'danger', icon: 'abandon', label: t.gestures.abandon, onPress: onAbandon },
            ],
          })
        }
        swipe={{ label: t.gestures.abandon, icon: 'abandon', tone: 'red', removes: true, onPress: onAbandon }}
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
