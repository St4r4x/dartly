import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CricketMatch } from '@/components/match/cricket-match';
import { SetupForm } from '@/components/match/setup-form';
import { X01Match } from '@/components/match/x01-match';
import { Screen } from '@/components/ui';
import { useQuery } from '@/hooks/use-query';
import { getMatchSetup } from '@/storage/match-setup';
import { getOngoingMatch, type OngoingMatch } from '@/storage/ongoing-match';

export default function MatchScreen() {
  const params = useLocalSearchParams<{ game?: string; resume?: string }>();
  const game = params.game === 'cricket' ? 'cricket' : 'x01';
  const { data: saved } = useQuery(getMatchSetup);
  const { data: ongoing } = useQuery(getOngoingMatch);
  const [started, setStarted] = useState<OngoingMatch | null>(null);
  const match = started ?? (params.resume ? ongoing : null);

  return (
    <>
      <Stack.Screen options={{ title: game === 'cricket' ? 'Cricket' : 'Partie à plusieurs' }} />
      {match ? (
        match.game === 'cricket' ? (
          <CricketMatch initial={match} />
        ) : (
          <X01Match initial={match} />
        )
      ) : (
        <Screen tone="red">
          {saved && ongoing !== undefined && (
            <SetupForm game={game} initial={saved} ongoing={ongoing} onStart={setStarted} />
          )}
        </Screen>
      )}
    </>
  );
}
