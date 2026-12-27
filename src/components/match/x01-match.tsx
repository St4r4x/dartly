import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CheckoutPath } from '@/components/checkout-path';
import { DartPad } from '@/components/dart-pad';
import { Callout, useCallout } from '@/components/effects/callout';
import { haptics } from '@/components/effects/haptics';
import { RollingNumber } from '@/components/effects/rolling-number';
import { matchCallout, x01Callout } from '@/components/effects/visit-effects';
import { KeepAwake } from '@/components/keep-awake';
import { useSheet } from '@/components/sheet';
import { Screen, Text, Touch } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Board, Radius, Spacing, Tones } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import {
  legStarter,
  type Member,
  playerLegs,
  replayMatch,
  splitSides,
  throwerOf,
  x01PlayerStats,
  x01Rules,
} from '@/domain/darts/match';
import type { Dart } from '@/domain/darts/scoring';
import { shortName, sideLabel, sideResult, sidesOf } from '@/domain/darts/sides';
import { useTexts } from '@/hooks/use-language';
import { useMatchDarts } from '@/hooks/use-match-darts';
import { useSaveSession } from '@/hooks/use-save-session';
import { useCompact } from '@/hooks/use-compact';
import { useDuration } from '@/hooks/use-duration';
import { ToneContext } from '@/hooks/use-theme';
import type { OngoingMatch } from '@/storage/ongoing-match';

import { announce } from './announce';
import { MatchEnd } from './match-end';
import { sideSheet } from './side-sheet';

export function X01Match({ initial, onRematch }: { initial: OngoingMatch; onRematch: (starter: number) => void }) {
  const t = useTexts();
  const { setup, start } = initial;
  const { save, saving } = useSaveSession(null);
  const { callout, show } = useCallout();
  const showSheet = useSheet();
  const compact = useCompact();
  const sides = sidesOf(initial, t);
  const replay = (list: readonly Dart[]) => replayMatch(x01Rules(start), setup, list);
  const { darts, play, undo, undoVisit } = useMatchDarts(initial, (list) =>
    replay(list).players.some((p) => p.current.length > 0),
  );
  const match = replay(darts);
  const statsOf = (side: number, member?: Member) => x01PlayerStats(playerLegs(match, side), member);
  const stats = sides.map((_, i) => statsOf(i));
  const membersOf = (side: number) =>
    sides[side].length > 1
      ? sides[side].map((_, at) => t.match.shortAverage(statsOf(side, { at, of: sides[side].length }).average))
      : undefined;

  if (match.winner !== null) {
    const nextStarter = legStarter(setup, match.legs.length);
    // Seules ses propres fléchettes comptent dans les progrès du propriétaire du téléphone.
    const mine = statsOf(0, { at: 0, of: sides[0].length });
    const result = {
      kind: 'x01' as const,
      start,
      darts: mine.darts,
      average: mine.average,
      checkoutAttempts: mine.checkoutAttempts,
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
          subtitle: t.match.legsAndBest(t.legs(match.wins[i]), s.best),
          value: t.match.shortAverage(s.average),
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
    const content = matchCallout(match, replay([...darts, dart]), sides, x01Callout, t);
    if (content) show(content);
    if (content?.title === 'Bust') haptics.fail();
    else if (content) haptics.success();
    else haptics.hit();
    play(dart);
  };

  const player = match.players[match.turn];
  const previous = match.players[(match.turn + sides.length - 1) % sides.length].visits.at(-1);
  // Au-delà de quatre camps, deux rangées aux chiffres plus petits.
  const perRow = sides.length > 4 ? Math.ceil(sides.length / 2) : sides.length;
  const rows = splitSides([...sides.keys()], [perRow, sides.length - perRow]).filter((row) => row.length > 0);
  const checkout = suggestCheckout(player.remaining, 3 - player.current.length);
  return (
    <Screen
      tone="black"
      overlay={<Callout callout={callout} />}
      hero={
        <>
          {rows.map((row) => (
            <View key={row[0]} style={styles.board}>
              {row.map((i) => (
                <PlayerScore
                  key={i}
                  name={shortName(throwerOf(match, sides, i), t)}
                  team={sides[i].length > 1 ? sideLabel(sides[i]) : null}
                  active={match.turn === i}
                  size={rows.length > 1 ? 36 : sides.length > 2 ? 52 : compact ? 64 : 84}
                  withAverage={rows.length === 1}
                  remaining={match.players[i].remaining}
                  average={stats[i].average}
                  legs={setup.legsToWin > 1 ? match.wins[i] : null}
                  onLongPress={() =>
                    showSheet(
                      sideSheet(
                        sides[i],
                        membersOf(i),
                        [
                          { label: t.averageLabel, value: t.decimal(stats[i].average) },
                          { label: t.x01.best, value: String(stats[i].best) },
                          { label: t.dartsLabel, value: String(stats[i].darts) },
                        ],
                        t,
                      ),
                    )
                  }
                />
              ))}
            </View>
          ))}
          <View style={styles.advice}>
            {checkout ? (
              <CheckoutPath darts={checkout} />
            ) : (
              <Text color="textSecondary">
                {announce(match, sides, (v) => (v.bust ? t.match.busted : t.points(v.scored)), t)}
              </Text>
            )}
          </View>
          <VisitSlots darts={player.current} previous={previous?.darts} total />
        </>
      }>
      <KeepAwake />
      <DartPad onDart={throwOne} onUndo={undo} onUndoVisit={undoVisit} canUndo={darts.length > 0} />
    </Screen>
  );
}

/** Score d'un joueur. Celui qui lance prend plus de place et passe en vert. */
function PlayerScore({
  name,
  team,
  active,
  size,
  withAverage,
  remaining,
  average,
  legs,
  onLongPress,
}: {
  /** Qui lance, ou lancera au prochain tour. */
  name: string;
  /** Toute l'équipe, null pour un joueur seul. */
  team: string | null;
  active: boolean;
  /** Taille des chiffres. */
  size: number;
  withAverage: boolean;
  remaining: number;
  average: number;
  /** null quand la partie se joue en une manche. */
  legs: number | null;
  onLongPress: () => void;
}) {
  const t = useTexts();
  const theme = active ? Tones.green : Tones.black;
  const won = legs === null ? '' : t.legs(legs);
  const slide = { transitionDuration: useDuration()(280), transitionTimingFunction: 'ease-out' } as const;
  return (
    <ToneContext value={theme}>
      <Animated.View
        style={[
          styles.player,
          {
            flexGrow: active ? 1.5 : 1,
            backgroundColor: active ? theme.background : theme.surface,
            borderColor: active ? Board.yellow : theme.surface,
            transitionProperty: ['flexGrow', 'backgroundColor', 'borderColor'],
            ...slide,
          },
        ]}>
        <Touch
          accessibilityRole="button"
          accessibilityLabel={`${t.match.status(team ?? name, remaining, average)}${won && `, ${won}`}`}
          accessibilityHint={t.gestures.more}
          accessibilityState={{ selected: active }}
          onLongPress={onLongPress}
          style={styles.face}>
          <Text variant="strong" color={active ? 'text' : 'textSecondary'} numberOfLines={1}>
            {name}
          </Text>
          <Animated.View style={{ opacity: active ? 1 : 0.75, transitionProperty: 'opacity', ...slide }}>
            <RollingNumber value={remaining} size={size} color={theme.text} />
          </Animated.View>
          {withAverage && (
            <Text variant="caption" numberOfLines={1}>
              {t.match.shortAverage(average)}
            </Text>
          )}
          {won !== '' && (
            <Text variant="caption" numberOfLines={1}>
              {won}
            </Text>
          )}
          {team && (
            <Text variant="caption" numberOfLines={1}>
              {team}
            </Text>
          )}
        </Touch>
      </Animated.View>
    </ToneContext>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', gap: Spacing.sm },
  player: {
    flexBasis: 0,
    minWidth: 0,
    borderWidth: 2.5,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    overflow: 'hidden',
  },
  face: { width: '100%', alignItems: 'center' },
  // Hauteur fixe : le clavier ne bouge pas d'un tour à l'autre.
  advice: { height: 46, justifyContent: 'center' },
});
