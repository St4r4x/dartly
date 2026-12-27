import { Board } from '@/constants/theme';
import type { Drill } from '@/domain/darts/drills';
import { BOARD_ORDER, type Dart, type Multiplier } from '@/domain/darts/scoring';

/** Rayons en millimètres. Les doubles et triples sont un peu élargis pour rester lisibles. */
export const R = {
  bull: 7,
  outerBull: 17,
  tripleIn: 95,
  tripleOut: 109,
  doubleIn: 156,
  doubleOut: 170,
  edge: 205,
} as const;

/** Portion d'anneau du `i`-ième numéro, 0 étant en haut. */
export function sector(i: number, inner: number, outer: number): string {
  const from = ((i * 18 - 9) * Math.PI) / 180;
  const to = ((i * 18 + 9) * Math.PI) / 180;
  const at = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
  return `M${at(inner, from)} L${at(outer, from)} A${outer} ${outer} 0 0 1 ${at(outer, to)} L${at(inner, to)} A${inner} ${inner} 0 0 0 ${at(inner, from)} Z`;
}

/** Numéro de la cible à ce point, 25 pour le bull, null en dehors. */
export function segmentAt(x: number, y: number): number | null {
  const radius = Math.hypot(x, y);
  if (radius > R.edge) return null;
  // Le bull est agrandi : sous un doigt, sa vraie taille serait trop petite.
  if (radius < 46) return 25;
  const turn = Math.round((Math.atan2(x, -y) * 180) / Math.PI / 18);
  return BOARD_ORDER[(turn + BOARD_ORDER.length) % BOARD_ORDER.length];
}

const sectors = (parity: 0 | 1, inner: number, outer: number) =>
  BOARD_ORDER.map((_, i) => (i % 2 === parity ? sector(i, inner, outer) : '')).join('');

/** Toute la cible en quatre tracés, un par couleur : bien plus léger que ses 80 zones. */
export const BOARD_PATHS = {
  black: sectors(0, R.outerBull, R.tripleIn) + sectors(0, R.tripleOut, R.doubleIn),
  sisal: sectors(1, R.outerBull, R.tripleIn) + sectors(1, R.tripleOut, R.doubleIn),
  red: sectors(0, R.tripleIn, R.tripleOut) + sectors(0, R.doubleIn, R.doubleOut),
  green: sectors(1, R.tripleIn, R.tripleOut) + sectors(1, R.doubleIn, R.doubleOut),
};

const RINGS: Record<Multiplier, [number, number]> = {
  1: [R.outerBull, R.doubleOut],
  2: [R.doubleIn, R.doubleOut],
  3: [R.tripleIn, R.tripleOut],
};

/** Tracé de la zone d'un numéro. Le bull se dessine avec un cercle. */
export function zonePath({ segment, multiplier }: Dart): string {
  return sector(BOARD_ORDER.findIndex((n) => n === segment), ...RINGS[multiplier]);
}

/** Point où planter la `i`-ième fléchette d'une volée dans la zone qui compte, ou juste à côté si elle manque. */
export function landingPoint(
  { segment, multiplier }: Dart,
  i: number,
  hit: boolean,
  counts: Drill['counts'],
): { x: number; y: number } {
  const spread = [-0.55, 0.5, 0.05][i % 3];
  if (segment === 25) {
    const r = hit ? 5 : 34;
    const angle = i * 2.2 + 0.6;
    return { x: r * Math.sin(angle), y: -r * Math.cos(angle) };
  }
  const [inner, outer] = multiplier === 1 ? [R.tripleOut, R.doubleIn] : RINGS[multiplier];
  const middle = (inner + outer) / 2;
  if (counts !== 'target') {
    // Zone élargie : les touches se dispersent autour du point visé, les ratés tombent sur les numéros d'après.
    const half = counts === 'neighbours' ? 27 : 9;
    const turn = hit ? spread * half * 1.4 : (i % 2 === 0 ? 1 : -1) * (half + 7 + i * 2);
    const angle = ((BOARD_ORDER.findIndex((n) => n === segment) * 18 + turn) * Math.PI) / 180;
    const r = middle - (hit ? 6 : 14) - i * 8;
    return { x: r * Math.sin(angle), y: -r * Math.cos(angle) };
  }
  const r = hit ? middle + spread * (multiplier === 1 ? 12 : 4) : middle - 24 - i * 7;
  const angle = ((BOARD_ORDER.findIndex((n) => n === segment) * 18 + spread * (hit ? 12 : 15)) * Math.PI) / 180;
  return { x: r * Math.sin(angle), y: -r * Math.cos(angle) };
}

/** Couleurs d'une zone sur la cible, pour les touches et les fléchettes lancées. */
export function zoneColors({ segment, multiplier }: Dart): { fill: string; ink: string } {
  if (segment === 0) return { fill: Board.wire, ink: Board.black };
  if (segment === 25) return { fill: multiplier === 2 ? Board.red : Board.green, ink: '#FFFFFF' };
  const even = BOARD_ORDER.findIndex((n) => n === segment) % 2 === 0;
  if (multiplier > 1) return { fill: even ? Board.red : Board.green, ink: '#FFFFFF' };
  return even ? { fill: Board.black, ink: '#FFFFFF' } : { fill: Board.sisal, ink: Board.black };
}
