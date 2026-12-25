import { type Href, Link } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { MiniBoard } from '@/components/board/mini-board';
import { Appear } from '@/components/effects/appear';
import { GoalHero } from '@/components/goal-hero';
import { PlanIcon } from '@/components/plan-icon';
import { UpdateCard } from '@/components/update-card';
import { Button, Card, Row, Screen, StatRow, Text, Touch } from '@/components/ui';
import { Tones } from '@/constants/theme';
import { asPlayed, itemAim } from '@/domain/coaching/aims';
import { nextSession, type PlanItem } from '@/domain/coaching/plan';
import { SKILL_LABELS } from '@/domain/darts/drills';
import { recentAverage, type Session, skillStats } from '@/domain/darts/sessions';
import { decimal, percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useTheme } from '@/hooks/use-theme';
import { getGoal } from '@/storage/goal';
import { getCurrentPlan, listDoneItemIds, rebuildCurrentPlan } from '@/storage/plans';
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
  const upcoming = items.find((item) => !done.has(item.id));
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
            {items.map((item) => (
              <Row
                key={item.id}
                icon={<PlanIcon item={item} />}
                title={item.title}
                subtitle={describeAim(item, sessions)}
                value={`${item.minutes} min`}
                done={done.has(item.id)}
                href={done.has(item.id) ? undefined : itemHref(item)}
              />
            ))}
            <Link href={itemHref(upcoming)} asChild>
              <Button
                // Un seul bouton jaune à la fois : l'objectif ou le profil passent d'abord.
                kind={goal ? 'primary' : 'secondary'}
                title={items.some((i) => done.has(i.id)) ? 'Continuer la séance' : 'Commencer la séance'}
              />
            </Link>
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
        <Card>
          <Text variant="heading">Ma semaine</Text>
          <Text variant="caption">{plan.rationale}</Text>
          {plan.sessions.map((session) => {
            const count = session.items.filter((i) => done.has(i.id)).length;
            return (
              <Row
                key={session.id}
                icon={<MiniBoard zone={session.focus} size={40} />}
                title={session.title}
                subtitle={SKILL_LABELS[session.focus]}
                value={`${count}/${session.items.length}`}
                done={count === session.items.length}
              />
            );
          })}
          <Button
            kind="plain"
            title="Refaire la semaine avec mes derniers résultats"
            onPress={async () => {
              await rebuildCurrentPlan(db);
              await reload();
            }}
          />
        </Card>
      </Appear>
    </Screen>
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

/** « Objectif : 7 sur 30 », puis « 8 sur 30, objectif 7 » une fois l'élément fait. */
function describeAim(item: PlanItem, sessions: Session[]): string | undefined {
  const aim = itemAim(item, sessions);
  if (!aim) return undefined;
  const isHits = aim.unit === 'hits';
  if (aim.result !== null) {
    const result = isHits ? `${aim.result} sur ${aim.darts}` : `${decimal(aim.result)} de moyenne`;
    return aim.aim === null ? result : `${result}, objectif ${aim.aim}`;
  }
  if (aim.aim === null) return 'Première mesure';
  return `Objectif : ${aim.aim} ${isHits ? `sur ${aim.darts}` : 'de moyenne'}`;
}

function itemHref(item: PlanItem): Href {
  const planItemId = item.id;
  if (item.kind === 'drill') {
    return { pathname: '/drill/[id]', params: { id: item.drillId!, planItemId } };
  }
  if (item.kind === 'x01') return { pathname: '/x01', params: { start: '501', planItemId } };
  return { pathname: '/throw', params: { planItemId } };
}

const styles = StyleSheet.create({
  profile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Tones.green.surface,
  },
});
