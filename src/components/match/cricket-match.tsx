import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { KeepAwake } from '@/components/keep-awake';
import { Key, Screen, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Radius, Spacing } from '@/constants/theme';
import {
  CRICKET_TARGETS,
  cricketPlayerStats,
  cricketRules,
  type CricketScoring,
  type CricketState,
  type CricketVisit,
  isClosed,
  isUseful,
} from '@/domain/darts/cricket';
import { playerLegs, replayMatch } from '@/domain/darts/match';
import { dartLabel, isValidDart, MISS, type Multiplier } from '@/domain/darts/scoring';
import { listNames, marksAverage, plural } from '@/domain/format';
import { useMatchDarts } from '@/hooks/use-match-darts';
import { useSaveSession } from '@/hooks/use-save-session';
import { useTheme } from '@/hooks/use-theme';
import type { OngoingMatch } from '@/storage/ongoing-match';

import { announce } from './announce';
import { MatchEnd } from './match-end';

const MULTIPLIERS: Multiplier[] = [1, 2, 3];

export function CricketMatch({ initial }: { initial: OngoingMatch }) {
  const { names, setup, cricket } = initial;
  const { darts, play, undo } = useMatchDarts(initial);
  const { save, saving } = useSaveSession(undefined);
  const match = replayMatch(cricketRules(cricket), setup, darts);
  const withPoints = cricket.scoring !== 'none';

  if (match.winner !== null) {
    const stats = names.map((_, i) => cricketPlayerStats(playerLegs(match, i)));
    return (
      <MatchEnd
        names={names}
        winner={match.winner}
        results={stats.map((s, i) => ({
          subtitle: plural(match.wins[i], 'manche') + (withPoints ? `, ${plural(s.points, 'point')}` : ''),
          value: `${marksAverage(s.average)} par volée`,
        }))}
        saving={saving}
        onUndo={undo}
        onSave={() =>
          save({
            kind: 'cricket',
            darts: stats[0].darts,
            average: stats[0].average,
            match: { players: names.map((name, i) => ({ name, legs: match.wins[i], average: stats[i].average })) },
          })
        }
      />
    );
  }

  return (
    <Screen>
      <KeepAwake />
      <Text style={styles.announce}>
        {announce(match, names, (visit) => describeVisit(visit, names, cricket.scoring))}
      </Text>
      <VisitSlots darts={match.players[match.turn].current} />
      <View style={styles.board}>
        {names.map((name, i) => (
          <PlayerColumn
            key={name}
            name={name}
            player={match.players[i]}
            active={match.turn === i}
            showPoints={withPoints}
            legs={setup.legsToWin > 1 ? { won: match.wins[i], toWin: setup.legsToWin } : null}
          />
        ))}
        <View style={styles.keys}>
          <View style={styles.header} />
          {CRICKET_TARGETS.map((segment, target) => (
            <View key={segment} style={styles.keyRow}>
              {MULTIPLIERS.map((multiplier) => {
                const dart = { segment, multiplier };
                return isValidDart(dart) ? (
                  <Key
                    key={multiplier}
                    label={dartLabel(dart)}
                    // La touche reste utilisable : la fléchette compte, même sans effet.
                    quiet={!isUseful(cricket, match.players, match.turn, target)}
                    onPress={() => play(dart)}
                  />
                ) : (
                  <View key={multiplier} style={styles.noKey} />
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <View style={styles.keyRow}>
        <Key label="Raté ou autre" onPress={() => play(MISS)} />
        <Key label="Annuler" quiet disabled={darts.length === 0} onPress={undo} />
      </View>
    </Screen>
  );
}

/** « 4 touches, 20 points pour Léa et Sam ». Regroupe les joueurs qui reçoivent autant de points. */
function describeVisit({ marks, points }: CricketVisit, names: string[], scoring: CricketScoring): string {
  if (marks === 0) return 'rien';
  const gifts = [...new Set(points)].filter((value) => value > 0).map((value) => {
    const receivers = names.map((name, i) => (i === 0 ? 'toi' : name)).filter((_, i) => points[i] === value);
    return plural(value, 'point') + (scoring === 'cut-throat' ? ` pour ${listNames(receivers)}` : '');
  });
  return [plural(marks, 'touche'), ...gifts].join(', ');
}

function PlayerColumn({
  name,
  player,
  active,
  showPoints,
  legs,
}: {
  name: string;
  player: CricketState;
  active: boolean;
  /** Sans points, l'en-tête affiche le nombre de cibles fermées. */
  showPoints: boolean;
  /** null quand la partie se joue en une manche. */
  legs: { won: number; toWin: number } | null;
}) {
  const theme = useTheme();
  const closed = CRICKET_TARGETS.filter((_, i) => isClosed(player, i)).length;
  const summary = showPoints ? plural(player.points, 'point') : `${closed} sur ${CRICKET_TARGETS.length}`;

  return (
    <View
      style={[
        styles.player,
        {
          backgroundColor: active ? theme.accentSoft : theme.surface,
          borderColor: active ? theme.accent : theme.surface,
        },
      ]}>
      <View
        accessible
        accessibilityLabel={`${name}, ${summary}${legs ? `, ${plural(legs.won, 'manche')}` : ''}`}
        accessibilityState={{ selected: active }}
        style={styles.header}>
        <Text variant="caption" color={active ? 'text' : 'textSecondary'} numberOfLines={1}>
          {name}
        </Text>
        <Text variant="heading" style={styles.points}>
          {showPoints ? player.points : `${closed}/${CRICKET_TARGETS.length}`}
        </Text>
        {legs && (
          <Text variant="caption" color="accent" style={styles.legs}>
            {'●'.repeat(legs.won) + '○'.repeat(legs.toWin - legs.won)}
          </Text>
        )}
      </View>
      {CRICKET_TARGETS.map((segment, i) => (
        <View
          key={segment}
          accessible
          accessibilityLabel={`${name}, ${segment === 25 ? 'bull' : segment} : ${
            isClosed(player, i) ? 'fermé' : plural(player.marks[i], 'touche')
          }`}
          style={styles.cell}>
          <Mark count={player.marks[i]} />
        </View>
      ))}
    </View>
  );
}

/** Notation habituelle du Cricket : une barre, une croix, puis une croix cerclée quand c'est fermé. */
function Mark({ count }: { count: number }) {
  const theme = useTheme();
  if (count === 0) return null;
  const stroke = count === 3 ? theme.accent : theme.text;
  const line = { stroke, strokeWidth: 2.5, strokeLinecap: 'round' } as const;
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Line x1={9} y1={21} x2={21} y2={9} {...line} />
      {count >= 2 && <Line x1={9} y1={9} x2={21} y2={21} {...line} />}
      {count === 3 && <Circle cx={15} cy={15} r={12.5} fill="none" {...line} />}
    </Svg>
  );
}

const ROW_HEIGHT = 52;

const styles = StyleSheet.create({
  // Deux lignes réservées : le tableau ne bouge pas quand l'annonce est longue.
  announce: { textAlign: 'center', minHeight: 46 },
  board: { flexDirection: 'row', gap: Spacing.xs },
  player: { flex: 1, borderWidth: 2, borderRadius: Radius.md, gap: Spacing.xs, marginVertical: -2 },
  header: { height: 68, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  points: { fontVariant: ['tabular-nums'] },
  legs: { fontSize: 11, lineHeight: 14 },
  cell: { height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  keys: { width: 176, gap: Spacing.xs },
  keyRow: { flexDirection: 'row', gap: Spacing.xs },
  noKey: { flex: 1 },
});
