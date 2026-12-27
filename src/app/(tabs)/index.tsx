import { Link } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { MiniBoard } from '@/components/board/mini-board';
import { Appear } from '@/components/effects/appear';
import { GoalHero } from '@/components/goal-hero';
import { GestureTips } from '@/components/gesture-tips';
import { InstallCard } from '@/components/install-card';
import { itemHref, PlanRows } from '@/components/plan-rows';
import { UpdateCard } from '@/components/update-card';
import { Button, Card, Row, Screen, StatRow, Text, Touch } from '@/components/ui';
import { Spacing, Tones } from '@/constants/theme';
import { asPlayed } from '@/domain/coaching/aims';
import { describeReason, isSettled, isStarted, itemTitle, nextSession, type Plan, type PlanItem } from '@/domain/coaching/plan';
import { recentAverage, type Session, skillStats } from '@/domain/darts/sessions';
import { useInfoSheets } from '@/hooks/use-info-sheets';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useRemoval } from '@/hooks/use-removal';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { useTheme } from '@/hooks/use-theme';
import { getGoal } from '@/storage/goal';
import { getCurrentPlan, listDoneItemIds, refreshCurrentPlan, skipPlanItem } from '@/storage/plans';
import { getProfile } from '@/storage/profile';
import { readSetting, writeSetting } from '@/storage/settings';
import { listSessions } from '@/storage/sessions';

async function loadToday(db: SQLiteDatabase) {
  const plan = await getCurrentPlan(db);
  const [done, sessions, goal, { saved }, tipsSeen] = [
    await listDoneItemIds(db),
    await listSessions(db),
    await getGoal(db),
    await getProfile(db),
    await readSetting<boolean>(db, 'gestures-seen'),
  ];
  return { plan, done, sessions, goal, profileSaved: saved, tipsSeen };
}

export default function TodayScreen() {
  const db = useSQLiteContext();
  const t = useTexts();
  const { data, reload } = useQuery(loadToday);
  const remove = useRemoval(reload);
  const sheets = useInfoSheets(data?.sessions ?? []);

  const settings = (
    <Link href="/settings" asChild>
      <Touch accessibilityRole="button" accessibilityLabel={t.today.profile} hitSlop={8} style={styles.profile}>
        <ProfileIcon />
      </Touch>
    </Link>
  );
  if (!data) return <Screen tone="green" tabTitle={t.screens.today} headerRight={settings} />;

  const { plan, done, sessions, goal, profileSaved, tipsSeen } = data;
  const next = nextSession(plan, done);
  const items = next?.items.map((item) => asPlayed(item, sessions)) ?? [];
  const upcoming = items.find((item) => !isSettled(item, done));
  const stats = skillStats(sessions);
  const average = recentAverage(sessions);
  const orNone = (value: string | null) => value ?? '–';
  const level = [
    { metric: 'average' as const, label: t.averageLabel, value: orNone(average === null ? null : t.decimal(average)) },
    { metric: 'doubles' as const, label: t.skills.doubles, value: orNone(stats.doubles && t.percent(stats.doubles.rate)) },
    { metric: 'triples' as const, label: t.skills.triples, value: orNone(stats.triples && t.percent(stats.triples.rate)) },
  ];
  const skip = (item: PlanItem, skipped: boolean) => {
    const title = itemTitle(item, t);
    return remove(skipped ? t.gestures.skipped(title) : t.gestures.restored(title), () => skipPlanItem(db, item.id, skipped));
  };

  return (
    <Screen
      tone="green"
      tabTitle={t.screens.today}
      headerRight={settings}
      hero={
        profileSaved || goal ? (
          <GoalHero goal={goal} sessions={sessions} />
        ) : (
          <>
            <Text variant="title">{t.today.tellMe}</Text>
            <Text color="textSecondary">{t.today.tellMeWhy}</Text>
            <Link href="/settings" asChild>
              <Button title={t.today.setProfile} />
            </Link>
          </>
        )
      }>
      <UpdateCard />
      <InstallCard />
      {profileSaved && !tipsSeen && (
        <GestureTips>
          <Button
            kind="secondary"
            title={t.gestures.gotIt}
            onPress={() => writeSetting(db, 'gestures-seen', true).then(reload)}
          />
        </GestureTips>
      )}
      {next && upcoming ? (
        <Appear>
          <Card>
            <View>
              <Text variant="title">{t.plan.sessionOn(plan.sessions.indexOf(next) + 1, next.focus)}</Text>
              <Text variant="caption">{t.today.about(items.reduce((n, i) => n + i.minutes, 0))}</Text>
            </View>
            <PlanRows items={items} sessions={sessions} done={done} onSkip={skip} />
            <Link href={itemHref(upcoming)} asChild>
              <Button
                // Un seul bouton jaune à la fois : l'objectif ou le profil passent d'abord.
                kind={goal ? 'primary' : 'secondary'}
                title={isStarted(next, done) ? t.today.carryOn : t.today.start}
              />
            </Link>
            <SkipButton item={upcoming} onSkip={() => skip(upcoming, true)} />
          </Card>
        </Appear>
      ) : (
        <Card tone="black">
          <Text variant="title">{t.today.weekDone}</Text>
          <Text color="textSecondary">{t.today.weekDoneText}</Text>
        </Card>
      )}

      <Appear order={1}>
        <Card tone="black">
          <Text variant="heading">{t.today.level}</Text>
          <StatRow
            stats={level.map(({ metric, ...stat }) => ({ ...stat, onPress: () => sheets.metric(metric, stat.value) }))}
          />
        </Card>
      </Appear>

      <Appear order={2}>
        <WeekCard
          plan={plan}
          sessions={sessions}
          done={done}
          onSkip={skip}
          onRefresh={() => refreshCurrentPlan(db).then(reload)}
        />
      </Appear>
    </Screen>
  );
}

function SkipButton({ item, onSkip }: { item: PlanItem; onSkip: () => void }) {
  const t = useTexts();
  // Sans lui, un double appui passerait aussi l'élément suivant.
  const tapCounts = useTapGuard(item.id);
  return <Button kind="plain" title={t.today.skip(itemTitle(item, t))} onPress={() => tapCounts() && onSkip()} />;
}

/** Toutes les séances de la semaine. Chacune se déplie, pour les faire dans l'ordre qu'on veut. */
function WeekCard({
  plan,
  sessions,
  done,
  onSkip,
  onRefresh,
}: {
  plan: Plan;
  sessions: Session[];
  done: ReadonlySet<string>;
  onSkip: (item: PlanItem, skipped: boolean) => void;
  onRefresh: () => Promise<void>;
}) {
  const t = useTexts();
  const [open, setOpen] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState(false);
  return (
    <Card>
      <Text variant="heading">{t.today.week}</Text>
      {plan.reason && <Text variant="caption">{describeReason(plan.reason, t)}</Text>}
      {plan.sessions.map((session, i) => {
        const count = session.items.filter((item) => done.has(item.id)).length;
        return (
          <Fragment key={session.id}>
            <Row
              icon={<MiniBoard zone={session.focus} size={40} />}
              title={t.plan.session(i + 1)}
              subtitle={t.skills[session.focus]}
              value={`${count}/${session.items.length}`}
              done={session.items.every((item) => isSettled(item, done))}
              expanded={open === session.id}
              onPress={() => setOpen(open === session.id ? null : session.id)}
            />
            {open === session.id && (
              <View style={styles.items}>
                <PlanRows
                  items={session.items.map((item) => asPlayed(item, sessions))}
                  sessions={sessions}
                  done={done}
                  onSkip={onSkip}
                />
              </View>
            )}
          </Fragment>
        );
      })}
      {refreshed ? (
        <Text color="textSecondary" accessibilityLiveRegion="polite">
          {t.today.refreshed}
        </Text>
      ) : (
        plan.sessions.some((s) => !isStarted(s, done)) && (
          <Button
            kind="plain"
            title={t.today.refresh}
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
