import { useSQLiteContext } from 'expo-sqlite';

import { OngoingCard } from '@/components/match/ongoing-card';
import { Card, Row, Screen, Text } from '@/components/ui';
import { DRILLS, type Skill, SKILL_LABELS } from '@/domain/darts/drills';
import { useQuery } from '@/hooks/use-query';
import { clearOngoingMatch, getOngoingMatch } from '@/storage/ongoing-match';

const STARTS = [301, 501, 701];
const SKILLS: Skill[] = ['doubles', 'triples', 'singles'];

export default function TrainingScreen() {
  const db = useSQLiteContext();
  const { data: ongoing, reload } = useQuery(getOngoingMatch);

  return (
    <Screen tabTitle="Jouer">
      {ongoing && <OngoingCard match={ongoing} onAbandon={() => clearOngoingMatch(db).then(reload)} />}
      <Card>
        <Text variant="heading">Partie en solo</Text>
        {STARTS.map((start) => (
          <Row
            key={start}
            title={String(start)}
            subtitle="Sortie sur un double"
            href={{ pathname: '/x01', params: { start } }}
          />
        ))}
      </Card>
      <Card>
        <Text variant="heading">Partie à plusieurs</Text>
        <Row
          title="301, 501 ou 701"
          subtitle="Arriver à zéro en premier"
          href={{ pathname: '/match', params: { game: 'x01' } }}
        />
        <Row
          title="Cricket"
          subtitle="Fermer du 20 au 15, puis le bull"
          href={{ pathname: '/match', params: { game: 'cricket' } }}
        />
        <Text variant="caption">De 2 à 4 joueurs, chacun son tour sur ce téléphone.</Text>
      </Card>
      {SKILLS.map((skill) => (
        <Card key={skill}>
          <Text variant="heading">{SKILL_LABELS[skill]}</Text>
          {DRILLS.filter((d) => d.skill === skill).map((drill) => (
            <Row
              key={drill.id}
              title={drill.name}
              subtitle={drill.tagline}
              value={`${drill.minutes} min`}
              href={{ pathname: '/drill/[id]', params: { id: drill.id } }}
            />
          ))}
        </Card>
      ))}
    </Screen>
  );
}
