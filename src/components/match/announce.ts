import type { MatchState, PlayerBase } from '@/domain/darts/match';

/** Ce qui vient de se passer, puis à qui de jouer. */
export function announce<P extends PlayerBase>(
  match: MatchState<P>,
  names: readonly string[],
  describeVisit: (visit: P['visits'][number]) => string,
): string {
  const next = match.turn === 0 ? 'À toi de jouer' : `À ${names[match.turn]} de jouer`;
  if (match.players[match.turn].current.length > 0) return next;

  const legStarted = match.players.some((p) => p.visits.length > 0);
  if (!legStarted) {
    const last = match.legs.at(-1);
    if (!last) return next;
    return `${last.winner === 0 ? 'Tu gagnes la manche' : `${names[last.winner]} gagne la manche`}. ${next}`;
  }
  const previous = (match.turn + names.length - 1) % names.length;
  const visit = match.players[previous].visits.at(-1);
  return visit ? `${names[previous]} : ${describeVisit(visit)}. ${next}` : next;
}
