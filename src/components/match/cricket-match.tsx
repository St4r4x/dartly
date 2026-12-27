import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { zoneColors } from '@/components/board/geometry';
import { DartPad } from '@/components/dart-pad';
import { Callout, useCallout } from '@/components/effects/callout';
import { haptics } from '@/components/effects/haptics';
import { RollingNumber } from '@/components/effects/rolling-number';
import { cricketCallout, matchCallout } from '@/components/effects/visit-effects';
import { KeepAwake } from '@/components/keep-awake';
import { useSheet } from '@/components/sheet';
import { Key, Screen, Text, Touch, useKeyHeight } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Board, Fonts, MAX_CONTENT_WIDTH, Radius, Spacing, Tones } from '@/constants/theme';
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
import { legStarter, type Member, playerLegs, replayMatch, throwerOf } from '@/domain/darts/match';
import { type Dart, dartLabel, isValidDart, MISS, type Multiplier } from '@/domain/darts/scoring';
import { shortName, sideLabel, sideResult, sidesOf, whoIs } from '@/domain/darts/sides';
import type { Texts } from '@/domain/i18n';
import { useTexts } from '@/hooks/use-language';
import { useMatchDarts } from '@/hooks/use-match-darts';
import { useSaveSession } from '@/hooks/use-save-session';
import { useDuration } from '@/hooks/use-duration';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { ToneContext, useTheme } from '@/hooks/use-theme';
import type { OngoingMatch } from '@/storage/ongoing-match';

import { announce } from './announce';
import { MatchEnd } from './match-end';
import { sideSheet } from './side-sheet';

/** Touches sous le tableau, à plus de quatre joueurs. */
const PAD_ROWS = [
  [20, 19, 18, 17],
  [16, 15, 25],
];
const MULTIPLIERS: Multiplier[] = [1, 2, 3];

/** Largeur d'un chiffre du score pour une taille de 1, avec un peu d'air. */
const DIGIT_WIDTH = 0.5;

export function CricketMatch({ initial, onRematch }: { initial: OngoingMatch; onRematch: (starter: number) => void }) {
  const t = useTexts();
  const { setup, cricket } = initial;
  const { save, saving } = useSaveSession(null);
  const { callout, show } = useCallout();
  const tapCounts = useTapGuard();
  const { width } = useWindowDimensions();
  const showSheet = useSheet();
  const keyHeight = useKeyHeight();
  const sides = sidesOf(initial, t);
  const replay = (list: readonly Dart[]) => replayMatch(cricketRules(cricket), setup, list);
  const { darts, play, undo, undoVisit } = useMatchDarts(initial, (list) =>
    replay(list).players.some((p) => p.current.length > 0),
  );
  const match = replay(darts);
  const withPoints = cricket.scoring !== 'none';
  const statsOf = (side: number, member?: Member) => cricketPlayerStats(playerLegs(match, side), member);
  const membersOf = (side: number) =>
    sides[side].length > 1
      ? sides[side].map((_, at) => t.marksAverage(statsOf(side, { at, of: sides[side].length }).average))
      : undefined;

  if (match.winner !== null) {
    const stats = sides.map((_, i) => statsOf(i));
    // Seules ses propres fléchettes comptent dans les progrès du propriétaire du téléphone.
    const mine = statsOf(0, { at: 0, of: sides[0].length });
    const nextStarter = legStarter(setup, match.legs.length);
    const result = {
      kind: 'cricket' as const,
      darts: mine.darts,
      average: mine.average,
      match: {
        players: sides.map((side, i) => sideResult(side, match.wins[i], (member) => statsOf(i, member).average)),
      },
    };
    return (
      <MatchEnd
        sides={sides}
        winner={match.winner}
        nextStarter={nextStarter}
        results={stats.map((s, i) => ({
          subtitle: t.legs(match.wins[i]) + (withPoints ? `, ${t.points(s.points)}` : ''),
          value: t.match.perVisit(t.marksAverage(s.average)),
          members: membersOf(i),
        }))}
        saving={saving}
        onUndo={undo}
        onSave={() => save(result)}
        onRematch={() => save(result, { onSaved: () => onRematch(nextStarter) })}
      />
    );
  }

  const throwOne = (dart: Dart) => {
    if (!tapCounts()) return;
    const after = replay([...darts, dart]);
    const content = matchCallout(match, after, sides, cricketCallout, t);
    if (content) show(content);
    const closing = CRICKET_TARGETS.some(
      (_, i) => isClosed(after.players[match.turn], i) && !isClosed(match.players[match.turn], i),
    );
    if (content || closing) haptics.success();
    else haptics.hit();
    play(dart);
  };

  const { current } = match.players[match.turn];
  const legStarted = match.players.some((p) => p.visits.length > 0);
  // À quatre, les touches laissent plus de place aux joueurs. Au-delà, elles passent sous le tableau.
  // Le score rétrécit s'il ne tient toujours pas.
  const keysBelow = sides.length > 4;
  const keysWidth = keysBelow ? 34 : sides.length > 3 ? 150 : 176;
  const rowHeight = keysBelow ? Math.round(keyHeight * 0.6) : keyHeight;
  const board = Math.min(width, MAX_CONTENT_WIDTH + 2 * Spacing.lg) - 2 * Spacing.lg;
  const column = (board - keysWidth - sides.length * Spacing.xs) / sides.length - 2 * BORDER;
  const digits = Math.max(...match.players.map((p) => String(p.points).length));
  const scoreSize = Math.min(32, Math.floor(column / (digits * DIGIT_WIDTH)));
  return (
    <Screen
      tone="black"
      overlay={<Callout callout={callout} />}
      hero={
        <>
          <Text style={styles.announce}>
            {announce(match, sides, (visit) => describeVisit(visit, sides, cricket.scoring, t), t)}
          </Text>
          {/* Une volée compte toujours trois fléchettes, sauf celle qui gagne la manche. */}
          <VisitSlots darts={current} previous={legStarted ? darts.slice(-3) : undefined} />
        </>
      }>
      <KeepAwake />
      <View style={styles.board}>
        {keysBelow && (
          <View aria-hidden style={[styles.keys, { width: keysWidth }]}>
            <View style={styles.header} />
            {CRICKET_TARGETS.map((segment) => (
              <View key={segment} style={[styles.cell, { height: rowHeight }]}>
                <Text variant="heading">{dartLabel({ segment, multiplier: 1 })}</Text>
              </View>
            ))}
          </View>
        )}
        {sides.map((side, i) => (
          <PlayerColumn
            key={side[0]}
            name={shortName(throwerOf(match, sides, i), t)}
            label={sideLabel(side)}
            player={match.players[i]}
            active={match.turn === i}
            rowHeight={rowHeight}
            scoreSize={withPoints ? scoreSize : null}
            legs={setup.legsToWin > 1 ? { won: match.wins[i], toWin: setup.legsToWin } : null}
            onLongPress={() => {
              const { average, darts } = statsOf(i);
              showSheet(
                sideSheet(
                  side,
                  membersOf(i),
                  [
                    { label: t.session.marksPerVisit, value: t.decimal(average) },
                    { label: t.dartsLabel, value: String(darts) },
                  ],
                  t,
                ),
              );
            }}
          />
        ))}
        {!keysBelow && (
          <View style={[styles.keys, { width: keysWidth }]}>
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
                      colors={zoneColors(dart)}
                      onPress={() => throwOne(dart)}
                    />
                  ) : (
                    <View key={multiplier} style={styles.noKey} />
                  );
                })}
              </View>
            ))}
          </View>
        )}
      </View>
      {keysBelow ? (
        <DartPad
          rows={PAD_ROWS}
          isUseless={(segment) =>
            !isUseful(
              cricket,
              match.players,
              match.turn,
              CRICKET_TARGETS.findIndex((target) => target === segment),
            )
          }
          onDart={throwOne}
          onUndo={undo}
          onUndoVisit={undoVisit}
          canUndo={darts.length > 0}
        />
      ) : (
        <View style={styles.keyRow}>
          <Key label={t.pad.missOrOther} onPress={() => throwOne(MISS)} />
          <Key
            label={t.undo}
            accessibilityHint={t.gestures.undoVisit}
            quiet
            disabled={darts.length === 0}
            onPress={undo}
            onLongPress={undoVisit}
          />
        </View>
      )}
    </Screen>
  );
}

/** « 4 touches, 20 points pour Léa et Sam ». Regroupe les camps qui reçoivent autant de points. */
function describeVisit({ marks, points }: CricketVisit, sides: string[][], scoring: CricketScoring, t: Texts): string {
  if (marks === 0) return t.match.nothing;
  const gifts = [...new Set(points)]
    .filter((value) => value > 0)
    .map((value) => {
      const receivers = sides
        .map((side, i) => (i === 0 ? t.match.you(whoIs(sides, 0, t)[1]) : sideLabel(side)))
        .filter((_, i) => points[i] === value);
      return scoring === 'cut-throat' ? t.match.pointsFor(t.points(value), t.list(receivers)) : t.points(value);
    });
  return [t.hits(marks), ...gifts].join(', ');
}

function PlayerColumn({
  name,
  label,
  player,
  active,
  rowHeight,
  scoreSize,
  legs,
  onLongPress,
}: {
  /** Qui lance, ou lancera au prochain tour. */
  name: string;
  /** Tout le camp. */
  label: string;
  player: CricketState;
  active: boolean;
  /** Chaque case fait face à sa rangée de touches. */
  rowHeight: number;
  /** null dans une partie sans points : l'en-tête affiche alors le nombre de cibles fermées. */
  scoreSize: number | null;
  /** null quand la partie se joue en une manche. */
  legs: { won: number; toWin: number } | null;
  onLongPress: () => void;
}) {
  const t = useTexts();
  const base = useTheme();
  const duration = useDuration();
  const theme = active ? Tones.green : base;
  const closed = CRICKET_TARGETS.filter((_, i) => isClosed(player, i)).length;
  const summary = scoreSize !== null ? t.points(player.points) : t.outOf(closed, CRICKET_TARGETS.length);

  return (
    <ToneContext value={theme}>
      <Animated.View
        style={[
          styles.player,
          {
            backgroundColor: active ? theme.background : theme.surface,
            borderColor: active ? Board.yellow : theme.surface,
            transitionProperty: ['backgroundColor', 'borderColor'],
            transitionDuration: duration(220),
          },
        ]}>
        <Touch
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${summary}${legs ? `, ${t.legs(legs.won)}` : ''}`}
          accessibilityHint={t.gestures.more}
          accessibilityState={{ selected: active }}
          onLongPress={onLongPress}
          style={styles.header}>
          {/* Colonne étroite : des points de suspension prendraient la place de deux lettres. */}
          <Text
            variant="caption"
            color={active ? 'text' : 'textSecondary'}
            numberOfLines={1}
            ellipsizeMode="clip"
            style={styles.name}>
            {name}
          </Text>
          {scoreSize !== null ? (
            <RollingNumber value={player.points} size={scoreSize} color={theme.text} />
          ) : (
            <Text variant="heading">{`${closed}/${CRICKET_TARGETS.length}`}</Text>
          )}
          {legs && (
            <Text variant="caption" color="accent" style={styles.legs}>
              {'●'.repeat(legs.won) + '○'.repeat(legs.toWin - legs.won)}
            </Text>
          )}
        </Touch>
        {CRICKET_TARGETS.map((segment, i) => (
          <View
            key={segment}
            accessible
            accessibilityLabel={`${label}, ${segment === 25 ? 'bull' : segment}, ${
              isClosed(player, i) ? t.match.closed : t.hits(player.marks[i])
            }`}
            style={[styles.cell, { height: rowHeight }]}>
            <Mark key={player.marks[i]} count={player.marks[i]} size={Math.min(34, rowHeight - 4)} />
          </View>
        ))}
      </Animated.View>
    </ToneContext>
  );
}

/** Notation habituelle du Cricket : une barre, une croix, puis une croix cerclée quand c'est fermé. */
function Mark({ count, size }: { count: number; size: number }) {
  const theme = useTheme();
  const still = useReducedMotion();
  if (count === 0) return null;
  const closed = count === 3;
  const line = { stroke: closed ? theme.background : theme.text, strokeWidth: 3.4, strokeLinecap: 'round' } as const;
  return (
    <Animated.View style={!still && drawn.mark}>
      <Svg width={size} height={size} viewBox="0 0 30 30">
        {closed && <Circle cx={15} cy={15} r={14} fill={theme.text} />}
        <Line x1={9.5} y1={20.5} x2={20.5} y2={9.5} {...line} />
        {count >= 2 && <Line x1={9.5} y1={9.5} x2={20.5} y2={20.5} {...line} />}
      </Svg>
    </Animated.View>
  );
}

const drawn = css.create({
  mark: {
    animationName: {
      from: { opacity: 0, transform: [{ scale: 2 }, { rotate: '-25deg' }] },
      '60%': { opacity: 1, transform: [{ scale: 0.85 }, { rotate: '4deg' }] },
      to: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
    },
    animationDuration: 280,
    animationTimingFunction: 'ease-out',
  },
});

const BORDER = 2.5;

const styles = StyleSheet.create({
  // Deux lignes réservées : le tableau ne bouge pas quand l'annonce est longue.
  announce: { textAlign: 'center', minHeight: 46 },
  board: { flexDirection: 'row', gap: Spacing.xs },
  player: { flex: 1, borderWidth: BORDER, borderRadius: Radius.md, gap: Spacing.xs, marginVertical: -BORDER },
  header: { height: 68, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: Fonts.strong },
  legs: { fontSize: 11, lineHeight: 14 },
  cell: { alignItems: 'center', justifyContent: 'center' },
  keys: { gap: Spacing.xs },
  keyRow: { flexDirection: 'row', gap: Spacing.xs },
  noKey: { flex: 1 },
});
