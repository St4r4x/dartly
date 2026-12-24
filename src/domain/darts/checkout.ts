import { type Dart, dartScore } from './scoring';

/** Plus le coût est bas, plus le double est confortable (D20, D16 et D8 pardonnent mieux). */
const DOUBLE_COST: Record<number, number> = { 20: 0, 16: 0, 8: 0.3, 18: 0.4, 12: 0.4, 10: 0.4, 4: 0.6 };
const BULL_FINISH_COST = 2.5;

type Setup = { dart: Dart; cost: number };

const SETUPS: Setup[] = [
  ...segments().map((n) => ({
    dart: { segment: n, multiplier: 3 as const },
    // Les triples 20 et 19 sont les plus travaillés : on les privilégie.
    cost: 2 + (20 - n) * 0.05,
  })),
  ...segments().map((n) => ({ dart: { segment: n, multiplier: 1 as const }, cost: 1 + (20 - n) * 0.02 })),
  { dart: { segment: 25, multiplier: 1 }, cost: 2.5 },
  { dart: { segment: 25, multiplier: 2 }, cost: 3.5 },
];

/** Segments de 20 à 1 : à coût égal, on propose le plus gros score d'abord. */
function segments(): number[] {
  return Array.from({ length: 20 }, (_, i) => 20 - i);
}

function finishingDouble(remaining: number): Setup | null {
  if (remaining === 50) return { dart: { segment: 25, multiplier: 2 }, cost: BULL_FINISH_COST };
  if (remaining >= 2 && remaining <= 40 && remaining % 2 === 0) {
    const segment = remaining / 2;
    return { dart: { segment, multiplier: 2 }, cost: DOUBLE_COST[segment] ?? 1 };
  }
  return null;
}

function cheapest(remaining: number, dartsLeft: number): { route: Dart[]; cost: number } | null {
  if (dartsLeft === 1) {
    const last = finishingDouble(remaining);
    return last && { route: [last.dart], cost: last.cost };
  }
  let best: { route: Dart[]; cost: number } | null = null;
  for (const setup of SETUPS) {
    const rest = remaining - dartScore(setup.dart);
    if (rest < 2) continue;
    const tail = cheapest(rest, dartsLeft - 1);
    if (!tail) continue;
    const cost = setup.cost + tail.cost;
    if (!best || cost < best.cost) best = { route: [setup.dart, ...tail.route], cost };
  }
  return best;
}

/** Propose une sortie double avec le moins de fléchettes possible, ou null si c'est impossible. */
export function suggestCheckout(remaining: number, dartsLeft: number): Dart[] | null {
  if (remaining > 170 || remaining < 2) return null;
  for (let n = 1; n <= dartsLeft; n++) {
    const found = cheapest(remaining, n);
    if (found) return found.route;
  }
  return null;
}
