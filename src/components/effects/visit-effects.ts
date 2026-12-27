import type { CricketVisit } from '@/domain/darts/cricket';
import type { MatchState, PlayerBase } from '@/domain/darts/match';
import { whoIs } from '@/domain/darts/sides';
import type { Visit } from '@/domain/darts/x01';
import type { Texts } from '@/domain/i18n';

import type { CalloutContent } from './callout';

/** Annonce d'une volée de 301, 501 ou 701, null si elle n'a rien de marquant. */
export function x01Callout({ scored, bust }: Visit, { callouts }: Texts): CalloutContent | null {
  if (bust) return { title: 'Bust', subtitle: callouts.bust, tone: 'red' };
  if (scored === 180) return { title: '180', subtitle: callouts.max, tone: 'red' };
  if (scored >= 100) return { title: String(scored), subtitle: callouts.big, tone: 'green' };
  return null;
}

const MANY_MARKS = 5;

export function cricketCallout({ marks }: CricketVisit, { callouts }: Texts): CalloutContent | null {
  if (marks < MANY_MARKS) return null;
  return { title: String(marks), subtitle: callouts.marks, tone: marks === 9 ? 'red' : 'green' };
}

/** Ce que la dernière fléchette vient de terminer : une manche, une volée, ou rien. */
export function matchCallout<P extends PlayerBase>(
  before: MatchState<P>,
  after: MatchState<P>,
  sides: readonly string[][],
  describeVisit: (visit: P['visits'][number], t: Texts) => CalloutContent | null,
  t: Texts,
): CalloutContent | null {
  // L'écran de fin a ses propres effets.
  if (after.winner !== null) return null;
  if (after.legs.length > before.legs.length) {
    const { winner } = after.legs[after.legs.length - 1];
    return {
      title: t.callouts.leg,
      subtitle: t.callouts.legFor(...whoIs(sides, winner, t)),
      tone: winner === 0 ? 'green' : 'red',
    };
  }
  const visits = after.players[before.turn].visits;
  return visits.length > before.players[before.turn].visits.length ? describeVisit(visits[visits.length - 1], t) : null;
}
