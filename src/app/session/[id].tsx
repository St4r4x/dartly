import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { Fragment, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { describeSession } from '@/components/describe-session';
import { Button, Card, Key, Row, Screen, StatRow, Text, Touch } from '@/components/ui';
import { Board, Fonts, Spacing } from '@/constants/theme';
import { DARTS_PER_TARGET, type Drill, getDrill, targetLabel } from '@/domain/darts/drills';
import type { Dart } from '@/domain/darts/scoring';
import { correctVolley, type SessionLog } from '@/domain/darts/session-log';
import type { MatchResult, Session } from '@/domain/darts/sessions';
import { replayX01 } from '@/domain/darts/x01';
import type { Texts } from '@/domain/i18n';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useTheme } from '@/hooks/use-theme';
import { correctDrillSession, deleteSession, getSession } from '@/storage/sessions';

/** Une partie ou un exercice de l'historique : son détail, ses corrections, sa suppression. */
export default function SessionScreen() {
  const t = useTexts();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { data, reload } = useQuery(useCallback((db: SQLiteDatabase) => getSession(db, id), [id]));
  if (data === undefined) return <Screen tone="black" />;
  if (data === null) {
    return (
      <Screen tone="black">
        <Text>{t.session.unknown}</Text>
      </Screen>
    );
  }

  const { session, log } = data;
  const isDrill = session.kind === 'drill';
  return (
    <>
      <Stack.Screen options={{ title: isDrill ? t.drill : t.screens.game }} />
      <Screen
        tone="black"
        hero={
          <>
            <View>
              <Text variant="title">{describeSession(session, t).title}</Text>
              <Text color="textSecondary">{t.dateTime(session.finishedAt)}</Text>
            </View>
            <StatRow stats={sessionStats(session, t)} />
          </>
        }>
        <Detail
          session={session}
          log={log}
          onCorrect={(hits, progress) => correctDrillSession(db, id, hits, progress).then(reload)}
        />
        <DeleteButton
          isDrill={isDrill}
          onDelete={() => deleteSession(db, id).then(() => router.back())}
        />
      </Screen>
    </>
  );
}

function sessionStats(session: Session, t: Texts): { label: string; value: string }[] {
  if (session.kind === 'drill') {
    return [
      ...(session.points === null ? [] : [{ label: t.pointsLabel, value: String(session.points) }]),
      { label: t.hitRate, value: t.percent(session.hits / session.darts) },
      { label: t.hitsLabel, value: `${session.hits}/${session.darts}` },
    ];
  }
  if (session.kind === 'cricket') {
    return [
      { label: t.session.marksPerVisit, value: t.decimal(session.average) },
      { label: t.dartsLabel, value: String(session.darts) },
    ];
  }
  return [
    { label: t.averageLabel, value: t.decimal(session.average) },
    { label: t.dartsLabel, value: String(session.darts) },
    { label: t.session.doubleAttempts, value: String(session.checkoutAttempts) },
  ];
}

type OnCorrect = (hits: number[], progress: NonNullable<ReturnType<typeof correctVolley>>['progress']) => Promise<void>;

function Detail({ session, log, onCorrect }: { session: Session; log: SessionLog | null; onCorrect: OnCorrect }) {
  const t = useTexts();
  if (session.kind !== 'drill' && session.match) {
    return <Players match={session.match} isCricket={session.kind === 'cricket'} />;
  }
  if (!log) {
    return <Text color="textSecondary">{t.session.noLog}</Text>;
  }
  if (session.kind === 'x01') return <Visits start={session.start} darts={log as readonly Dart[]} />;
  const drill = session.kind === 'drill' && getDrill(session.drillId);
  return drill ? <Volleys drill={drill} hits={log as readonly number[]} onCorrect={onCorrect} /> : null;
}

function Players({ match, isCricket }: { match: MatchResult; isCricket: boolean }) {
  const t = useTexts();
  return (
    <Card>
      <Text variant="heading">{t.session.players}</Text>
      {match.players.map((p, i) => (
        <Row
          key={p.name}
          title={i === 0 ? t.match.me : p.name}
          subtitle={t.session.legsWon(p.legs)}
          value={isCricket ? t.marksAverage(p.average) : t.match.shortAverage(p.average)}
        />
      ))}
    </Card>
  );
}

function Visits({ start, darts }: { start: number; darts: readonly Dart[] }) {
  const t = useTexts();
  const { visits } = replayX01(start, darts);
  return (
    <Card>
      <Text variant="heading">{t.session.visits}</Text>
      {visits.map((visit, i) => (
        <View key={i} accessible style={styles.visit}>
          <Text variant="caption" style={styles.rank}>
            {i + 1}
          </Text>
          <Text style={styles.darts}>{visit.darts.map(t.dart).join('  ')}</Text>
          <Text variant="caption">{visit.bust ? t.session.busted : `+${visit.scored}`}</Text>
          <Text style={styles.remaining}>{visit.remainingAfter}</Text>
        </View>
      ))}
    </Card>
  );
}

function Volleys({ drill, hits, onCorrect }: { drill: Drill; hits: readonly number[]; onCorrect: OnCorrect }) {
  const t = useTexts();
  const theme = useTheme();
  const [open, setOpen] = useState<number | null>(null);
  const [refused, setRefused] = useState(false);

  const correct = (index: number, value: number) => {
    const corrected = correctVolley(drill, hits, index, value);
    setRefused(!corrected);
    if (!corrected) return;
    void onCorrect(corrected.hits, corrected.progress);
    setOpen(null);
  };

  return (
    <Card>
      <View>
        <Text variant="heading">{t.session.visits}</Text>
        <Text variant="caption">{t.session.fix}</Text>
      </View>
      <View>
        {hits.map((h, i) => (
          <Fragment key={i}>
            <Touch
              accessibilityRole="button"
              accessibilityState={{ expanded: open === i }}
              accessibilityLabel={t.session.volley(i + 1, targetLabel(drill.targets[i]), t.hits(h))}
              pressedScale={0.98}
              onPress={() => {
                setRefused(false);
                setOpen(open === i ? null : i);
              }}
              style={styles.volley}>
              <Text variant="caption" style={styles.rank}>
                {i + 1}
              </Text>
              <Text variant="strong" style={styles.darts}>
                {targetLabel(drill.targets[i])}
              </Text>
              {Array.from({ length: DARTS_PER_TARGET }, (_, dart) => (
                <View
                  key={dart}
                  style={[
                    styles.dot,
                    dart < h
                      ? { backgroundColor: theme.accent, borderColor: theme.accent }
                      : { borderColor: theme.border },
                  ]}
                />
              ))}
            </Touch>
            {open === i && (
              <View style={styles.correction}>
                <View style={styles.keys}>
                  {[0, 1, 2, 3].map((n) => (
                    <Key
                      key={n}
                      label={String(n)}
                      accessibilityLabel={t.hits(n)}
                      colors={n === h ? { fill: Board.yellow, ink: Board.black } : undefined}
                      onPress={() => correct(i, n)}
                    />
                  ))}
                </View>
                {refused && (
                  <Text color="danger" accessibilityLiveRegion="polite">
                    {t.session.refused}
                  </Text>
                )}
              </View>
            )}
          </Fragment>
        ))}
      </View>
    </Card>
  );
}

function DeleteButton({ isDrill, onDelete }: { isDrill: boolean; onDelete: () => void }) {
  const { session: texts } = useTexts();
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <Button kind="plain" title={texts.remove(isDrill)} onPress={() => setConfirming(true)} />;
  return (
    <Card>
      <Text>{texts.removeText}</Text>
      <Button title={texts.keep(isDrill)} onPress={() => setConfirming(false)} />
      <Button kind="plain" title={texts.removeAnyway} onPress={onDelete} />
    </Card>
  );
}

const styles = StyleSheet.create({
  visit: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm },
  rank: { width: 24 },
  darts: { flex: 1 },
  remaining: { width: 48, textAlign: 'right', fontFamily: Fonts.display, fontSize: 21, lineHeight: 25 },
  volley: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  correction: { gap: Spacing.sm, paddingBottom: Spacing.sm },
  keys: { flexDirection: 'row', gap: Spacing.sm },
});
