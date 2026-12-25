import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CheckoutPath } from '@/components/checkout-path';
import { DartPad } from '@/components/dart-pad';
import { Callout, useCallout } from '@/components/effects/callout';
import { haptics } from '@/components/effects/haptics';
import { RollingNumber } from '@/components/effects/rolling-number';
import { matchCallout, x01Callout } from '@/components/effects/visit-effects';
import { KeepAwake } from '@/components/keep-awake';
import { Screen, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Board, Radius, Spacing, Tones } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import { displayNames, legStarter, playerLegs, replayMatch, x01PlayerStats, x01Rules } from '@/domain/darts/match';
import type { Dart } from '@/domain/darts/scoring';
import { useTexts } from '@/hooks/use-language';
import { useMatchDarts } from '@/hooks/use-match-darts';
import { useSaveSession } from '@/hooks/use-save-session';
import { useCompact } from '@/hooks/use-compact';
import { useDuration } from '@/hooks/use-duration';
import { ToneContext } from '@/hooks/use-theme';
import type { OngoingMatch } from '@/storage/ongoing-match';

import { announce } from './announce';
import { MatchEnd } from './match-end';

export function X01Match({ initial, onRematch }: { initial: OngoingMatch; onRematch: (starter: number) => void }) {
  const t = useTexts();
  const { setup, start } = initial;
  const names = displayNames(initial.names, t);
  const { darts, play, undo } = useMatchDarts(initial);
  const { save, saving } = useSaveSession(null);
  const { callout, show } = useCallout();
  const replay = (list: readonly Dart[]) => replayMatch(x01Rules(start), setup, list);
  const match = replay(darts);
  const stats = names.map((_, i) => x01PlayerStats(playerLegs(match, i)));

  if (match.winner !== null) {
    const nextStarter = legStarter(setup, match.legs.length);
    const result = {
      kind: 'x01' as const,
      start,
      darts: stats[0].darts,
      average: stats[0].average,
      checkoutAttempts: stats[0].checkoutAttempts,
      match: { players: names.map((name, i) => ({ name, legs: match.wins[i], average: stats[i].average })) },
    };
    return (
      <MatchEnd
        names={names}
        winner={match.winner}
        nextStarter={nextStarter}
        results={stats.map((s, i) => ({
          subtitle: t.match.legsAndBest(t.legs(match.wins[i]), s.best),
          value: t.match.shortAverage(s.average),
        }))}
        saving={saving}
        onUndo={undo}
        onSave={() => save(result)}
        onRematch={() => save(result, { onSaved: () => onRematch(nextStarter) })}
      />
    );
  }

  const throwOne = (dart: Dart) => {
    const content = matchCallout(match, replay([...darts, dart]), names, x01Callout, t);
    if (content) show(content);
    if (content?.title === 'Bust') haptics.fail();
    else if (content) haptics.success();
    else haptics.hit();
    play(dart);
  };

  const player = match.players[match.turn];
  const previous = match.players[(match.turn + names.length - 1) % names.length].visits.at(-1);
  const checkout = suggestCheckout(player.remaining, 3 - player.current.length);
  return (
    <Screen
      tone="black"
      overlay={<Callout callout={callout} />}
      hero={
        <>
          <View style={styles.board}>
            {names.map((name, i) => (
              <PlayerScore
                key={name}
                name={name}
                active={match.turn === i}
                crowded={names.length > 2}
                remaining={match.players[i].remaining}
                average={stats[i].average}
                legs={setup.legsToWin > 1 ? match.wins[i] : null}
              />
            ))}
          </View>
          <View style={styles.advice}>
            {checkout ? (
              <CheckoutPath darts={checkout} />
            ) : (
              <Text color="textSecondary">
                {announce(match, names, (v) => (v.bust ? t.match.busted : t.points(v.scored)), t)}
              </Text>
            )}
          </View>
          <VisitSlots darts={player.current} previous={previous?.darts} total />
        </>
      }>
      <KeepAwake />
      <DartPad onDart={throwOne} onUndo={undo} canUndo={darts.length > 0} />
    </Screen>
  );
}

/** Score d'un joueur. Celui qui lance prend plus de place et passe en vert. */
function PlayerScore({
  name,
  active,
  crowded,
  remaining,
  average,
  legs,
}: {
  name: string;
  active: boolean;
  /** Plus de deux joueurs : chiffres plus petits. */
  crowded: boolean;
  remaining: number;
  average: number;
  /** null quand la partie se joue en une manche. */
  legs: number | null;
}) {
  const t = useTexts();
  const theme = active ? Tones.green : Tones.black;
  const won = legs === null ? '' : t.legs(legs);
  const compact = useCompact();
  const slide = { transitionDuration: useDuration()(280), transitionTimingFunction: 'ease-out' } as const;
  const size = crowded ? 52 : compact ? 64 : 84;
  return (
    <ToneContext value={theme}>
      <Animated.View
        accessible
        accessibilityLabel={`${t.match.status(name, remaining, average)}${won && `, ${won}`}`}
        accessibilityState={{ selected: active }}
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
        <Text variant="strong" color={active ? 'text' : 'textSecondary'} numberOfLines={1}>
          {name}
        </Text>
        <Animated.View
          style={{ opacity: active ? 1 : 0.75, transitionProperty: 'opacity', ...slide }}>
          <RollingNumber value={remaining} size={size} color={theme.text} />
        </Animated.View>
        <Text variant="caption" numberOfLines={1}>
          {t.match.shortAverage(average)}
        </Text>
        {won !== '' && (
          <Text variant="caption" numberOfLines={1}>
            {won}
          </Text>
        )}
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
  // Hauteur fixe : le clavier ne bouge pas d'un tour à l'autre.
  advice: { height: 46, justifyContent: 'center' },
});
