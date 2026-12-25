import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CricketMatch } from '@/components/match/cricket-match';
import { SetupForm } from '@/components/match/setup-form';
import { X01Match } from '@/components/match/x01-match';
import { Screen } from '@/components/ui';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { getMatchSetup } from '@/storage/match-setup';
import { getOngoingMatch, type OngoingMatch } from '@/storage/ongoing-match';

export default function MatchScreen() {
  const { screens } = useTexts();
  const params = useLocalSearchParams<{ game?: string; resume?: string }>();
  const game = params.game === 'cricket' ? 'cricket' : 'x01';
  const { data: saved } = useQuery(getMatchSetup);
  const { data: ongoing } = useQuery(getOngoingMatch);
  // `round` augmente à chaque revanche, pour repartir d'un écran neuf.
  const [playing, setPlaying] = useState<{ match: OngoingMatch; round: number } | null>(null);
  // Gardée à part : la base est relue au retour dans l'app, et ne doit pas remplacer la partie affichée.
  if (!playing && params.resume && ongoing) setPlaying({ match: ongoing, round: 0 });

  const Game = playing?.match.game === 'cricket' ? CricketMatch : X01Match;
  return (
    <>
      <Stack.Screen options={{ title: game === 'cricket' ? 'Cricket' : screens.match }} />
      {playing ? (
        <Game
          key={playing.round}
          initial={playing.match}
          onRematch={(starter) => {
            const { match, round } = playing;
            setPlaying({ match: { ...match, darts: [], setup: { ...match.setup, starter } }, round: round + 1 });
          }}
        />
      ) : (
        <Screen tone="red">
          {saved && ongoing !== undefined && (
            <SetupForm game={game} initial={saved} ongoing={ongoing} onStart={(match) => setPlaying({ match, round: 0 })} />
          )}
        </Screen>
      )}
    </>
  );
}
