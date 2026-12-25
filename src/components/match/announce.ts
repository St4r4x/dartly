import type { MatchState, PlayerBase } from '@/domain/darts/match';
import type { Texts } from '@/domain/i18n';

/** Ce qui vient de se passer, puis à qui de jouer. */
export function announce<P extends PlayerBase>(
  match: MatchState<P>,
  names: readonly string[],
  describeVisit: (visit: P['visits'][number]) => string,
  { match: texts }: Texts,
): string {
  /** null pour le propriétaire du téléphone, à qui l'app parle. */
  const nameOf = (player: number) => (player === 0 ? null : names[player]);
  const next = texts.turn(nameOf(match.turn));
  if (match.players[match.turn].current.length > 0) return next;

  const legStarted = match.players.some((p) => p.visits.length > 0);
  if (!legStarted) {
    const last = match.legs.at(-1);
    if (!last) return next;
    return `${texts.legWon(nameOf(last.winner))}. ${next}`;
  }
  const previous = (match.turn + names.length - 1) % names.length;
  const visit = match.players[previous].visits.at(-1);
  return visit ? `${texts.visitOf(names[previous], describeVisit(visit))}. ${next}` : next;
}
