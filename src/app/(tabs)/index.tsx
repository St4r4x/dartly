import { Link } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { MiniBoard } from '@/components/board/mini-board';
import { Appear } from '@/components/effects/appear';
import { GoalHero } from '@/components/goal-hero';
import { itemHref, PlanRows } from '@/components/plan-rows';
import { UpdateCard } from '@/components/update-card';
import { Button, Card, Row, Screen, StatRow, Text, Touch } from '@/components/ui';
import { Spacing, Tones } from '@/constants/theme';
import { asPlayed } from '@/domain/coaching/aims';
import { isSettled, isStarted, nextSession, type Plan, type PlanItem } from '@/domain/coaching/plan';
import { SKILL_LABELS } from '@/domain/darts/drills';
import { recentAverage, type Session, skillStats } from '@/domain/darts/sessions';
import { decimal, percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { useTheme } from '@/hooks/use-theme';
import { getGoal } from '@/storage/goal';
import { getCurrentPlan, listDoneItemIds, refreshCurrentPlan, skipPlanItem } from '@/storage/plans';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

async function loadToday(db: SQLiteDatabase) {
  const plan = await getCurrentPlan(db);
  const [done, sessions, goal, { saved }] = [
    await listDoneItemIds(db),
    await listSessions(db),
    await getGoal(db),
    await getProfile(db),
  ];
  return { plan, done, sessions, goal, profileSaved: saved };
}

export default function TodayScreen() {
  const db = useSQLiteContext();
  const { data, reload } = useQuery(loadToday);

  const settings = (
    <Link href="/settings" asChild>
      <Touch accessibilityRole="button" accessibilityLabel="Profil" hitSlop={8} style={styles.profile}>
        <ProfileIcon />
      </Touch>
    </Link>
  );
  if (!data) return <Screen tone="green" tabTitle="Aujourd’hui" headerRight={settings} />;

  const { plan, done, sessions, goal, profileSaved } = data;
  const next = nextSession(plan, done);
  const items = next?.items.map((item) => asPlayed(item, sessions)) ?? [];
  const upcoming = items.find((item) => !isSettled(item, done));
  const stats = skillStats(sessions);
  const average = recentAverage(sessions);
  const orNone = (value: string | null) => value ?? '–';

  return (
    <Screen
      tone="green"
      tabTitle="Aujourd’hui"
      headerRight={settings}
      hero={
        profileSaved || goal ? (
          <GoalHero goal={goal} sessions={sessions} />
        ) : (
          <>
            <Text variant="title">Dis-moi comment tu joues</Text>
            <Text color="textSecondary">
              Ta main et ton niveau servent à analyser ton lancer et à construire ta semaine.
            </Text>
            <Link href="/settings" asChild>
              <Button title="Régler mon profil" />
            </Link>
          </>
        )
      }>
      <UpdateCard />
      {next && upcoming ? (
        <Appear>
          <Card>
            <View>
              <Text variant="title">
                {next.title} : {SKILL_LABELS[next.focus].toLowerCase()}
              </Text>
              <Text variant="caption">{items.reduce((n, i) => n + i.minutes, 0)} min environ</Text>
            </View>
            <PlanRows items={items} sessions={sessions} done={done} />
            <Link href={itemHref(upcoming)} asChild>
              <Button
                // Un seul bouton jaune à la fois : l'objectif ou le profil passent d'abord.
                kind={goal ? 'primary' : 'secondary'}
                title={isStarted(next, done) ? 'Continuer la séance' : 'Commencer la séance'}
              />
            </Link>
            <SkipButton item={upcoming} onSkip={() => skipPlanItem(db, upcoming.id).then(reload)} />
          </Card>
        </Appear>
      ) : (
        <Card tone="black">
          <Text variant="title">Semaine terminée</Text>
          <Text color="textSecondary">Toutes tes séances sont faites. Le prochain programme arrive lundi.</Text>
        </Card>
      )}

      <Appear order={1}>
        <Card tone="black">
          <Text variant="heading">Ton niveau en ce moment</Text>
          <StatRow
            stats={[
              { label: 'Moyenne', value: orNone(average === null ? null : decimal(average)) },
              { label: 'Doubles', value: orNone(stats.doubles && percent(stats.doubles.rate)) },
              { label: 'Triples', value: orNone(stats.triples && percent(stats.triples.rate)) },
            ]}
          />
        </Card>
      </Appear>

      <Appear order={2}>
        <WeekCard plan={plan} sessions={sessions} done={done} onRefresh={() => refreshCurrentPlan(db).then(reload)} />
      </Appear>
    </Screen>
  );
}

function SkipButton({ item, onSkip }: { item: PlanItem; onSkip: () => void }) {
  // Sans lui, un double appui passerait aussi l'élément suivant.
  const tapCounts = useTapGuard(item.id);
  return <Button kind="plain" title={`Passer « ${item.title} »`} onPress={() => tapCounts() && onSkip()} />;
}

/** Toutes les séances de la semaine. Chacune se déplie, pour les faire dans l'ordre qu'on veut. */
function WeekCard({
  plan,
  sessions,
  done,
  onRefresh,
}: {
  plan: Plan;
  sessions: Session[];
  done: ReadonlySet<string>;
  onRefresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState(false);
  return (
    <Card>
      <Text variant="heading">Ma semaine</Text>
      <Text variant="caption">{plan.rationale}</Text>
      {plan.sessions.map((session) => {
        const count = session.items.filter((i) => done.has(i.id)).length;
        return (
          <Fragment key={session.id}>
            <Row
              icon={<MiniBoard zone={session.focus} size={40} />}
              title={session.title}
              subtitle={SKILL_LABELS[session.focus]}
              value={`${count}/${session.items.length}`}
              done={session.items.every((i) => isSettled(i, done))}
              expanded={open === session.id}
              onPress={() => setOpen(open === session.id ? null : session.id)}
            />
            {open === session.id && (
              <View style={styles.items}>
                <PlanRows items={session.items.map((i) => asPlayed(i, sessions))} sessions={sessions} done={done} />
              </View>
            )}
          </Fragment>
        );
      })}
      {refreshed ? (
        <Text color="textSecondary" accessibilityLiveRegion="polite">
          C’est fait. Les séances commencées n’ont pas changé.
        </Text>
      ) : (
        plan.sessions.some((s) => !isStarted(s, done)) && (
          <Button
            kind="plain"
            title="Refaire les séances à venir avec mes derniers résultats"
            onPress={() => onRefresh().then(() => setRefreshed(true))}
          />
        )
      )}
    </Card>
  );
}

function ProfileIcon() {
  const theme = useTheme();
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={4.5} fill={theme.text} />
      <Path d="M3.5 21 C4 15.5 7.5 14 12 14 C16.5 14 20 15.5 20.5 21 Z" fill={theme.text} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  items: { gap: Spacing.sm, paddingLeft: Spacing.lg },
  profile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Tones.green.surface,
  },
});
