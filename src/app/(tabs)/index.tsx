import { type Href, Link } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable } from 'react-native';

import { Button, Card, Row, Screen, StatRow, Text } from '@/components/ui';
import { nextSession, type PlanItem } from '@/domain/coaching/plan';
import { SKILL_LABELS } from '@/domain/darts/drills';
import { recentAverage, skillStats } from '@/domain/darts/sessions';
import { decimal, percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { getCurrentPlan, listDoneItemIds, rebuildCurrentPlan } from '@/storage/plans';
import { getProfile } from '@/storage/profile';
import { listSessions } from '@/storage/sessions';

async function loadToday(db: SQLiteDatabase) {
  const plan = await getCurrentPlan(db);
  const [done, sessions, { saved }] = [
    await listDoneItemIds(db),
    await listSessions(db),
    await getProfile(db),
  ];
  return { plan, done, sessions, profileSaved: saved };
}

export default function TodayScreen() {
  const db = useSQLiteContext();
  const { data, reload } = useQuery(loadToday);

  const settings = (
    <Link href="/settings" asChild>
      <Pressable accessibilityRole="button" hitSlop={12}>
        <Text variant="strong" color="accent">
          Profil
        </Text>
      </Pressable>
    </Link>
  );
  if (!data) return <Screen tabTitle="Aujourd’hui" headerRight={settings} />;

  const { plan, done, sessions, profileSaved } = data;
  const next = nextSession(plan, done);
  const stats = skillStats(sessions);
  const average = recentAverage(sessions);
  const orNone = (value: string | null) => value ?? '–';

  return (
    <Screen tabTitle="Aujourd’hui" headerRight={settings}>
      {!profileSaved && (
        <Card background="accentSoft">
          <Text variant="heading">Dis-moi comment tu joues</Text>
          <Text>Ta main et ton niveau servent à analyser ton lancer et à construire ta semaine.</Text>
          <Link href="/settings" asChild>
            <Button title="Régler mon profil" />
          </Link>
        </Card>
      )}

      {next ? (
        <Card>
          <Text variant="heading">
            {next.title} : {SKILL_LABELS[next.focus].toLowerCase()}
          </Text>
          <Text variant="caption">{next.items.reduce((n, i) => n + i.minutes, 0)} min environ</Text>
          {next.items.map((item) => (
            <Row
              key={item.id}
              title={item.title}
              value={`${item.minutes} min`}
              done={done.has(item.id)}
              href={done.has(item.id) ? undefined : itemHref(item)}
            />
          ))}
        </Card>
      ) : (
        <Card background="accentSoft">
          <Text variant="heading">Semaine terminée</Text>
          <Text>Toutes tes séances sont faites. Le prochain programme arrive lundi.</Text>
        </Card>
      )}

      <Card>
        <Text variant="heading">Ton niveau en ce moment</Text>
        <StatRow
          stats={[
            { label: 'Moyenne', value: orNone(average === null ? null : decimal(average)) },
            { label: 'Doubles', value: orNone(stats.doubles && percent(stats.doubles.rate)) },
            { label: 'Triples', value: orNone(stats.triples && percent(stats.triples.rate)) },
          ]}
        />
      </Card>

      <Card>
        <Text variant="heading">Ma semaine</Text>
        <Text variant="caption">{plan.rationale}</Text>
        {plan.sessions.map((session) => {
          const count = session.items.filter((i) => done.has(i.id)).length;
          return (
            <Row
              key={session.id}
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
    </Screen>
  );
}

function itemHref(item: PlanItem): Href {
  const planItemId = item.id;
  if (item.kind === 'drill') {
    return { pathname: '/drill/[id]', params: { id: item.drillId!, planItemId } };
  }
  if (item.kind === 'x01') return { pathname: '/x01', params: { start: '501', planItemId } };
  return { pathname: '/throw', params: { planItemId } };
}
