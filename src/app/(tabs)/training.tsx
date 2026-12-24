import { type Href, Link } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { Wedges } from '@/components/board/wedges';
import { Appear } from '@/components/effects/appear';
import { OngoingCard } from '@/components/match/ongoing-card';
import { Card, Row, Screen, Text, Touch } from '@/components/ui';
import { Radius, Spacing, type Tone, Tones } from '@/constants/theme';
import { DRILLS, type Skill, SKILL_LABELS } from '@/domain/darts/drills';
import { useQuery } from '@/hooks/use-query';
import { ToneContext } from '@/hooks/use-theme';
import { clearOngoingMatch, getOngoingMatch } from '@/storage/ongoing-match';

const STARTS = [301, 501, 701];
const SKILLS: Skill[] = ['doubles', 'triples', 'singles'];

export default function TrainingScreen() {
  const db = useSQLiteContext();
  const { data: ongoing, reload } = useQuery(getOngoingMatch);

  return (
    <Screen
      tone="red"
      tabTitle="Jouer"
      hero={ongoing && <OngoingCard match={ongoing} onAbandon={() => clearOngoingMatch(db).then(reload)} />}>
      <Appear>
        <View style={styles.section}>
          <Text variant="heading">Seul</Text>
          <View style={styles.tiles}>
            {STARTS.map((start) => (
              <Tile
                key={start}
                tone="black"
                title={String(start)}
                href={{ pathname: '/x01', params: { start } }}
              />
            ))}
          </View>
          <Text variant="caption">Descendre à zéro et finir sur un double.</Text>
        </View>
      </Appear>
      <Appear order={1}>
        <View style={styles.section}>
          <Text variant="heading">À plusieurs</Text>
          <View style={styles.tiles}>
            <Tile
              tone="green"
              title="Cricket"
              subtitle="Fermer du 20 au 15, puis le bull"
              href={{ pathname: '/match', params: { game: 'cricket' } }}
            />
            <Tile
              tone="sisal"
              title="X01"
              subtitle="Arriver à zéro en premier"
              href={{ pathname: '/match', params: { game: 'x01' } }}
            />
          </View>
          <Text variant="caption">De 2 à 4 joueurs, chacun son tour sur ce téléphone.</Text>
        </View>
      </Appear>
      {SKILLS.map((skill, i) => (
        <Appear key={skill} order={2 + i}>
          <Card>
            <Text variant="heading">{SKILL_LABELS[skill]}</Text>
            {DRILLS.filter((d) => d.skill === skill).map((drill) => (
              <Row
                key={drill.id}
                icon={<MiniBoard zone={drillZone(drill)} />}
                title={drill.name}
                subtitle={drill.tagline}
                value={`${drill.minutes} min`}
                href={{ pathname: '/drill/[id]', params: { id: drill.id } }}
              />
            ))}
          </Card>
        </Appear>
      ))}
    </Screen>
  );
}

const ART = 200;

function Tile({ tone, title, subtitle, href }: { tone: Tone; title: string; subtitle?: string; href: Href }) {
  const theme = Tones[tone];
  return (
    <ToneContext value={theme}>
      <Link href={href} asChild>
        <Touch
          accessibilityRole="button"
          accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
          style={StyleSheet.flatten([styles.tile, subtitle ? styles.tall : null, { backgroundColor: theme.background }])}>
          <View style={styles.art}>
            <Wedges size={ART} color={theme.surface} />
          </View>
          <Text variant="title">{title}</Text>
          {subtitle && <Text variant="caption">{subtitle}</Text>}
        </Touch>
      </Link>
    </ToneContext>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  tiles: { flexDirection: 'row', gap: Spacing.sm },
  tile: {
    flex: 1,
    height: 92,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  tall: { height: 148 },
  art: { position: 'absolute', top: -ART / 2, right: -ART / 2 },
});
