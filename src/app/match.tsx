import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CricketMatch } from '@/components/match/cricket-match';
import { SetupForm, type StartedMatch } from '@/components/match/setup-form';
import { X01Match } from '@/components/match/x01-match';
import { Screen } from '@/components/ui';
import { useQuery } from '@/hooks/use-query';
import { getMatchSetup } from '@/storage/match-setup';

export default function MatchScreen() {
  const params = useLocalSearchParams<{ game?: string }>();
  const game = params.game === 'cricket' ? 'cricket' : 'x01';
  const { data: saved } = useQuery(getMatchSetup);
  const [match, setMatch] = useState<StartedMatch | null>(null);

  return (
    <>
      <Stack.Screen options={{ title: game === 'cricket' ? 'Cricket' : 'Partie à plusieurs' }} />
      {match === null ? (
        <Screen>{saved && <SetupForm game={game} initial={saved} onStart={setMatch} />}</Screen>
      ) : game === 'cricket' ? (
        <CricketMatch {...match} />
      ) : (
        <X01Match {...match} />
      )}
    </>
  );
}
