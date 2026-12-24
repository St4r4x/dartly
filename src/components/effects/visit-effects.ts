import type { CricketVisit } from '@/domain/darts/cricket';
import type { MatchState, PlayerBase } from '@/domain/darts/match';
import type { Visit } from '@/domain/darts/x01';

import type { CalloutContent } from './callout';

/** Annonce d'une volée de 301, 501 ou 701, null si elle n'a rien de marquant. */
export function x01Callout({ scored, bust }: Visit): CalloutContent | null {
  if (bust) return { title: 'Bust', subtitle: 'Trop de points, la volée est annulée', tone: 'red' };
  if (scored === 180) return { title: '180', subtitle: 'Cent quatre-vingts !', tone: 'red' };
  if (scored >= 100) return { title: String(scored), subtitle: 'Belle volée', tone: 'green' };
  return null;
}

const MANY_MARKS = 5;

export function cricketCallout({ marks }: CricketVisit): CalloutContent | null {
  if (marks < MANY_MARKS) return null;
  return { title: String(marks), subtitle: 'touches en une volée', tone: marks === 9 ? 'red' : 'green' };
}

/** Ce que la dernière fléchette vient de terminer : une manche, une volée, ou rien. */
export function matchCallout<P extends PlayerBase>(
  before: MatchState<P>,
  after: MatchState<P>,
  names: readonly string[],
  describeVisit: (visit: P['visits'][number]) => CalloutContent | null,
): CalloutContent | null {
  // L'écran de fin a ses propres effets.
  if (after.winner !== null) return null;
  if (after.legs.length > before.legs.length) {
    const { winner } = after.legs[after.legs.length - 1];
    return {
      title: 'Manche',
      subtitle: winner === 0 ? 'Elle est pour toi' : `Elle est pour ${names[winner]}`,
      tone: winner === 0 ? 'green' : 'red',
    };
  }
  const visits = after.players[before.turn].visits;
  return visits.length > before.players[before.turn].visits.length ? describeVisit(visits[visits.length - 1]) : null;
}
