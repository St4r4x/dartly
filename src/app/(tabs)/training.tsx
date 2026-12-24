import { Card, Row, Screen, Text } from '@/components/ui';
import { DRILLS, type Skill, SKILL_LABELS } from '@/domain/darts/drills';

const STARTS = [301, 501, 701];
const SKILLS: Skill[] = ['doubles', 'triples', 'singles'];

export default function TrainingScreen() {
  return (
    <Screen tabTitle="Jouer">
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
        <Row title="De 2 à 4 joueurs" subtitle="Chacun son tour, sur ce téléphone" href="/match" />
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
