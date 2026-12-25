import { type Href, Link } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { Wedges } from '@/components/board/wedges';
import { Appear } from '@/components/effects/appear';
import { OngoingCard } from '@/components/match/ongoing-card';
import { SoloRunsCard } from '@/components/solo-runs-card';
import { StepPips } from '@/components/step-pips';
import { Card, Row, Screen, Segmented, Text, Touch } from '@/components/ui';
import { Radius, Spacing, type Tone, Tones } from '@/constants/theme';
import { describeGoal } from '@/domain/coaching/goal';
import { adviseDrill } from '@/domain/coaching/plan';
import { type SkillForms, skillForms } from '@/domain/coaching/steps';
import { type Drill, DRILLS, type Skill, SKILL_LABELS, STEP_LABELS } from '@/domain/darts/drills';
import { useQuery } from '@/hooks/use-query';
import { ToneContext } from '@/hooks/use-theme';
import { getGoal } from '@/storage/goal';
import { clearOngoingMatch, getOngoingMatch } from '@/storage/ongoing-match';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';
import { listSoloRuns } from '@/storage/solo-runs';

const STARTS = [301, 501, 701];
const SKILLS = (['doubles', 'triples', 'singles'] as const).map((value) => ({ value, label: SKILL_LABELS[value] }));

async function loadAdvice(db: SQLiteDatabase) {
  // Un objectif illisible ne doit pas empêcher de jouer : le conseil se passe de lui.
  const [{ profile }, goal, sessions] = [
    await getProfile(db),
    await getGoal(db).catch(() => null),
    await listSessions(db),
  ];
  const forms = skillForms(sessions, profile.level);
  return { forms, goal, drill: adviseDrill(forms, goal, profile.level, sessions) };
}

export default function TrainingScreen() {
  const db = useSQLiteContext();
  const { data: ongoing, reload } = useQuery(getOngoingMatch);
  const { data: runs = [] } = useQuery(listSoloRuns);
  const { data: advice } = useQuery(loadAdvice);

  return (
    <Screen
      tone="red"
      tabTitle="Jouer"
      hero={
        (ongoing || runs.length > 0) && (
          <>
            {ongoing && <OngoingCard match={ongoing} onAbandon={() => clearOngoingMatch(db).then(reload)} />}
            <SoloRunsCard runs={runs} />
          </>
        )
      }>
      {advice && (
        <Appear>
          <Card>
            <View>
              <Text variant="heading">Conseillé pour toi</Text>
              <Text variant="caption">
                {advice.goal
                  ? `Pour ton objectif : ${describeGoal(advice.goal)}`
                  : `Pour progresser aux ${SKILL_LABELS[advice.drill.skill].toLowerCase()}`}
              </Text>
            </View>
            <DrillRow drill={advice.drill} />
          </Card>
        </Appear>
      )}
      <Appear order={1}>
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
      <Appear order={2}>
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
      <Appear order={3}>
        <View style={styles.section}>
          <Text variant="heading">Sans fléchettes</Text>
          <View style={styles.tiles}>
            <Tile tone="red" title="Finitions" subtitle="Trouver le chemin jusqu’au double" href="/checkouts" />
          </View>
        </View>
      </Appear>
      {advice && (
        <Appear order={4}>
          <DrillsCard forms={advice.forms} first={advice.drill.skill} />
        </Appear>
      )}
    </Screen>
  );
}

/** Tous les exercices, une compétence à la fois. */
function DrillsCard({ forms, first }: { forms: SkillForms; first: Skill }) {
  const [skill, setSkill] = useState(first);
  return (
    <Card>
      <Text variant="heading">Tous les exercices</Text>
      <Segmented label="Compétence" options={SKILLS} value={skill} onChange={setSkill} />
      <Text variant="caption">Ton palier : {STEP_LABELS[forms[skill].step].toLowerCase()}</Text>
      {DRILLS.filter((d) => d.skill === skill).map((drill) => (
        <DrillRow key={drill.id} drill={drill} />
      ))}
    </Card>
  );
}

function DrillRow({ drill }: { drill: Drill }) {
  return (
    <Row
      icon={<MiniBoard zone={drillZone(drill)} />}
      title={drill.name}
      subtitle={`${drill.tagline}, ${drill.minutes}\u00A0min`}
      trailing={<StepPips step={drill.step} />}
      href={{ pathname: '/drill/[id]', params: { id: drill.id } }}
    />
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
