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
import { type Drill, DRILLS, type Skill } from '@/domain/darts/drills';
import { x01RunId } from '@/domain/darts/solo-run';
import { useInfoSheets } from '@/hooks/use-info-sheets';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useRemoval } from '@/hooks/use-removal';
import { ToneContext } from '@/hooks/use-theme';
import { getGoal } from '@/storage/goal';
import { dropOngoingMatch, getOngoingMatch } from '@/storage/ongoing-match';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';
import { dropSoloRun, listSoloRuns } from '@/storage/solo-runs';

const STARTS = [301, 501, 701];
const SKILLS = ['doubles', 'triples', 'singles'] as const;

async function loadAdvice(db: SQLiteDatabase) {
  // Un objectif illisible ne doit pas empêcher de jouer : le conseil se passe de lui.
  const [{ profile }, goal, sessions] = [
    await getProfile(db),
    await getGoal(db).catch(() => null),
    await listSessions(db),
  ];
  const forms = skillForms(sessions, profile.level);
  return { forms, goal, sessions, drill: adviseDrill(forms, goal, profile.level, sessions) };
}

export default function TrainingScreen() {
  const t = useTexts();
  const db = useSQLiteContext();
  const { data: ongoing, reload } = useQuery(getOngoingMatch);
  const { data: runs = [], reload: reloadRuns } = useQuery(listSoloRuns);
  const { data: advice } = useQuery(loadAdvice);
  const sheets = useInfoSheets(advice?.sessions ?? []);
  const abandoned = t.gestures.abandoned;
  const dropMatch = useRemoval(reload);
  const dropRun = useRemoval(reloadRuns);

  return (
    <Screen
      tone="red"
      tabTitle={t.screens.play}
      hero={
        (ongoing || runs.length > 0) && (
          <>
            {ongoing && (
              <OngoingCard
                match={ongoing}
                onAbandon={() => dropMatch(abandoned.game, () => dropOngoingMatch(db, ongoing))}
              />
            )}
            <SoloRunsCard
              runs={runs}
              onAbandon={(run) => {
                const isGame = STARTS.some((start) => run.id === x01RunId(start));
                return dropRun(isGame ? abandoned.game : abandoned.drill, () => dropSoloRun(db, run));
              }}
            />
          </>
        )
      }>
      {advice && (
        <Appear>
          <Card>
            <View>
              <Text variant="heading">{t.play.advised}</Text>
              <Text variant="caption">
                {advice.goal
                  ? t.play.forGoal(describeGoal(advice.goal, t))
                  : t.play.forSkill(advice.drill.skill)}
              </Text>
            </View>
            <DrillRow drill={advice.drill} onLongPress={() => sheets.drill(advice.drill)} />
          </Card>
        </Appear>
      )}
      <Appear order={1}>
        <View style={styles.section}>
          <Text variant="heading">{t.play.alone}</Text>
          <View style={styles.tiles}>
            {STARTS.map((start) => (
              <Tile
                key={start}
                tone="black"
                title={String(start)}
                href={{ pathname: '/x01', params: { start } }}
                onLongPress={() => sheets.solo(start)}
              />
            ))}
          </View>
          <Text variant="caption">{t.play.aloneText}</Text>
        </View>
      </Appear>
      <Appear order={2}>
        <View style={styles.section}>
          <Text variant="heading">{t.play.together}</Text>
          <View style={styles.tiles}>
            <Tile
              tone="green"
              title="Cricket"
              subtitle={t.play.cricketText}
              href={{ pathname: '/match', params: { game: 'cricket' } }}
              onLongPress={() => sheets.match('cricket')}
            />
            <Tile
              tone="sisal"
              title="X01"
              subtitle={t.play.x01Text}
              href={{ pathname: '/match', params: { game: 'x01' } }}
              onLongPress={() => sheets.match('x01')}
            />
          </View>
          <Text variant="caption">{t.play.togetherText}</Text>
        </View>
      </Appear>
      <Appear order={3}>
        <View style={styles.section}>
          <Text variant="heading">{t.play.noDarts}</Text>
          <View style={styles.tiles}>
            <Tile tone="red" title={t.screens.checkouts} subtitle={t.play.checkoutsText} href="/checkouts" />
          </View>
        </View>
      </Appear>
      {advice && (
        <Appear order={4}>
          <DrillsCard forms={advice.forms} first={advice.drill.skill} onLongPress={sheets.drill} />
        </Appear>
      )}
    </Screen>
  );
}

type DrillsProps = { forms: SkillForms; first: Skill; onLongPress: (drill: Drill) => void };

/** Tous les exercices, une compétence à la fois. */
function DrillsCard({ forms, first, onLongPress }: DrillsProps) {
  const t = useTexts();
  const [skill, setSkill] = useState(first);
  return (
    <Card>
      <Text variant="heading">{t.play.allDrills}</Text>
      <Segmented
        label={t.play.skill}
        options={SKILLS.map((value) => ({ value, label: t.skills[value] }))}
        value={skill}
        onChange={setSkill}
      />
      <Text variant="caption">{t.play.yourStep(forms[skill].step)}</Text>
      {DRILLS.filter((d) => d.skill === skill).map((drill) => (
        <DrillRow key={drill.id} drill={drill} onLongPress={() => onLongPress(drill)} />
      ))}
    </Card>
  );
}

function DrillRow({ drill, onLongPress }: { drill: Drill; onLongPress: () => void }) {
  const t = useTexts();
  const { name, tagline } = t.drills[drill.id];
  return (
    <Row
      icon={<MiniBoard zone={drillZone(drill)} />}
      title={name}
      subtitle={`${tagline}, ${t.minutes(drill.minutes).replace(' ', '\u00A0')}`}
      trailing={<StepPips step={drill.step} />}
      href={{ pathname: '/drill/[id]', params: { id: drill.id } }}
      onLongPress={onLongPress}
    />
  );
}

const ART = 200;

type TileProps = { tone: Tone; title: string; subtitle?: string; href: Href; onLongPress?: () => void };

function Tile({ tone, title, subtitle, href, onLongPress }: TileProps) {
  const theme = Tones[tone];
  return (
    <ToneContext value={theme}>
      <Link href={href} asChild>
        <Touch
          accessibilityRole="button"
          accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
          onLongPress={onLongPress}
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
