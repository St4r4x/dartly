import type { MatchState, PlayerBase } from '@/domain/darts/match';
import { throwerOf } from '@/domain/darts/match';
import { throwerName, whoIs } from '@/domain/darts/sides';
import type { Texts } from '@/domain/i18n';

/** Ce qui vient de se passer, puis à qui de jouer. */
export function announce<P extends PlayerBase>(
  match: MatchState<P>,
  sides: readonly string[][],
  describeVisit: (visit: P['visits'][number]) => string,
  t: Texts,
): string {
  const { match: texts } = t;
  const next = texts.turn(throwerName(match, sides, match.turn));
  if (match.players[match.turn].current.length > 0) return next;

  const legStarted = match.players.some((p) => p.visits.length > 0);
  if (!legStarted) {
    const last = match.legs.at(-1);
    if (!last) return next;
    return `${texts.legWon(...whoIs(sides, last.winner, t))}. ${next}`;
  }
  const previous = (match.turn + sides.length - 1) % sides.length;
  const visit = match.players[previous].visits.at(-1);
  if (!visit) return next;
  const thrower = throwerOf({ turns: match.turns.map((n) => n - 1) }, sides, previous);
  return `${texts.visitOf(thrower, describeVisit(visit))}. ${next}`;
}
