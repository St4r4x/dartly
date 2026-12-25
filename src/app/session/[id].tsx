import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { Fragment, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { describeSession } from '@/components/describe-session';
import { Button, Card, Key, Row, Screen, StatRow, Text, Touch } from '@/components/ui';
import { Board, Fonts, Spacing } from '@/constants/theme';
import { DARTS_PER_TARGET, type Drill, getDrill, targetLabel } from '@/domain/darts/drills';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { correctVolley, type SessionLog } from '@/domain/darts/session-log';
import type { MatchResult, Session } from '@/domain/darts/sessions';
import { replayX01 } from '@/domain/darts/x01';
import { dateTime, decimal, marksAverage, percent, plural } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useTheme } from '@/hooks/use-theme';
import { correctDrillSession, deleteSession, getSession } from '@/storage/sessions';

/** Une partie ou un exercice de l'historique : son détail, ses corrections, sa suppression. */
export default function SessionScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const db = useSQLiteContext();
  const router = useRouter();
  const { data, reload } = useQuery(useCallback((db: SQLiteDatabase) => getSession(db, id), [id]));
  if (data === undefined) return <Screen tone="black" />;
  if (data === null) {
    return (
      <Screen tone="black">
        <Text>Cette session n’existe plus.</Text>
      </Screen>
    );
  }

  const { session, log } = data;
  const isDrill = session.kind === 'drill';
  return (
    <>
      <Stack.Screen options={{ title: isDrill ? 'Exercice' : 'Partie' }} />
      <Screen
        tone="black"
        hero={
          <>
            <View>
              <Text variant="title">{describeSession(session).title}</Text>
              <Text color="textSecondary">{dateTime(session.finishedAt)}</Text>
            </View>
            <StatRow stats={sessionStats(session)} />
          </>
        }>
        <Detail
          session={session}
          log={log}
          onCorrect={(hits, progress) => correctDrillSession(db, id, hits, progress).then(reload)}
        />
        <DeleteButton
          what={isDrill ? 'cet exercice' : 'cette partie'}
          onDelete={() => deleteSession(db, id).then(() => router.back())}
        />
      </Screen>
    </>
  );
}

function sessionStats(session: Session): { label: string; value: string }[] {
  if (session.kind === 'drill') {
    return [
      ...(session.points === null ? [] : [{ label: 'Points', value: String(session.points) }]),
      { label: 'Réussite', value: percent(session.hits / session.darts) },
      { label: 'Touchées', value: `${session.hits}/${session.darts}` },
    ];
  }
  if (session.kind === 'cricket') {
    return [
      { label: 'Touches par volée', value: decimal(session.average) },
      { label: 'Fléchettes', value: String(session.darts) },
    ];
  }
  return [
    { label: 'Moyenne', value: decimal(session.average) },
    { label: 'Fléchettes', value: String(session.darts) },
    { label: 'Essais au double', value: String(session.checkoutAttempts) },
  ];
}

type OnCorrect = (hits: number[], progress: NonNullable<ReturnType<typeof correctVolley>>['progress']) => Promise<void>;

function Detail({ session, log, onCorrect }: { session: Session; log: SessionLog | null; onCorrect: OnCorrect }) {
  if (session.kind !== 'drill' && session.match) {
    return <Players match={session.match} isCricket={session.kind === 'cricket'} />;
  }
  if (!log) {
    return <Text color="textSecondary">Le détail volée par volée n’était pas encore enregistré à cette date.</Text>;
  }
  if (session.kind === 'x01') return <Visits start={session.start} darts={log as readonly Dart[]} />;
  const drill = session.kind === 'drill' && getDrill(session.drillId);
  return drill ? <Volleys drill={drill} hits={log as readonly number[]} onCorrect={onCorrect} /> : null;
}

function Players({ match, isCricket }: { match: MatchResult; isCricket: boolean }) {
  return (
    <Card>
      <Text variant="heading">Joueurs</Text>
      {match.players.map((p) => (
        <Row
          key={p.name}
          title={p.name}
          subtitle={plural(p.legs, 'manche gagnée', 'manches gagnées')}
          value={isCricket ? marksAverage(p.average) : `Moy. ${decimal(p.average)}`}
        />
      ))}
    </Card>
  );
}

function Visits({ start, darts }: { start: number; darts: readonly Dart[] }) {
  const { visits } = replayX01(start, darts);
  return (
    <Card>
      <Text variant="heading">Volée par volée</Text>
      {visits.map((visit, i) => (
        <View key={i} accessible style={styles.visit}>
          <Text variant="caption" style={styles.rank}>
            {i + 1}
          </Text>
          <Text style={styles.darts}>{visit.darts.map(dartLabel).join('  ')}</Text>
          <Text variant="caption">{visit.bust ? 'annulée' : `+${visit.scored}`}</Text>
          <Text style={styles.remaining}>{visit.remainingAfter}</Text>
        </View>
      ))}
    </Card>
  );
}

function Volleys({ drill, hits, onCorrect }: { drill: Drill; hits: readonly number[]; onCorrect: OnCorrect }) {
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
        <Text variant="heading">Volée par volée</Text>
        <Text variant="caption">Une erreur de saisie ? Touche la volée pour la corriger.</Text>
      </View>
      <View>
        {hits.map((h, i) => (
          <Fragment key={i}>
            <Touch
              accessibilityRole="button"
              accessibilityState={{ expanded: open === i }}
              accessibilityLabel={`Volée ${i + 1}, ${targetLabel(drill.targets[i])}, ${plural(h, 'touche')}`}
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
                      accessibilityLabel={plural(n, 'touche')}
                      colors={n === h ? { fill: Board.yellow, ink: Board.black } : undefined}
                      onPress={() => correct(i, n)}
                    />
                  ))}
                </View>
                {refused && (
                  <Text color="danger" accessibilityLiveRegion="polite">
                    Impossible : avec ce résultat, le Bob’s 27 ne se serait pas arrêté à cette volée-là.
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

function DeleteButton({ what, onDelete }: { what: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <Button kind="plain" title={`Supprimer ${what}`} onPress={() => setConfirming(true)} />;
  return (
    <Card>
      <Text>Le résultat ne comptera plus dans tes progrès, ton objectif et ton programme. C’est définitif.</Text>
      <Button title={`Garder ${what}`} onPress={() => setConfirming(false)} />
      <Button kind="plain" title="Supprimer quand même" onPress={onDelete} />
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
