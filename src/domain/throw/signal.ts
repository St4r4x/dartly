import type { Point } from './types';

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Angle au sommet `b`, en degrés (0 à 180). */
export function jointAngle(a: Point, b: Point, c: Point): number {
  const u = { x: a.x - b.x, y: a.y - b.y };
  const v = { x: c.x - b.x, y: c.y - b.y };
  const cross = u.x * v.y - u.y * v.x;
  const dot = u.x * v.x + u.y * v.y;
  return (Math.abs(Math.atan2(cross, dot)) * 180) / Math.PI;
}

export function mean(values: readonly number[]): number {
  return values.reduce((s, v) => s + v, 0) / values.length;
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Écart-type d'échantillon (n − 1). */
export function standardDeviation(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / (values.length - 1));
}

/** Lissage gaussien selon le temps : correct même si des images manquent. */
export function smooth(times: readonly number[], values: readonly number[], sigmaMs: number): number[] {
  const reach = sigmaMs * 3;
  let from = 0;
  return values.map((_, i) => {
    while (times[i] - times[from] > reach) from += 1;
    let sum = 0;
    let weight = 0;
    for (let j = from; j < values.length && times[j] - times[i] <= reach; j++) {
      const w = Math.exp(-0.5 * ((times[j] - times[i]) / sigmaMs) ** 2);
      sum += w * values[j];
      weight += w;
    }
    return sum / weight;
  });
}

/** Dérivée par différences centrées, en unités par seconde (`times` en millisecondes). */
export function derivative(times: readonly number[], values: readonly number[]): number[] {
  const last = values.length - 1;
  return values.map((_, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(last, i + 1);
    return ((values[b] - values[a]) / (times[b] - times[a])) * 1000;
  });
}
