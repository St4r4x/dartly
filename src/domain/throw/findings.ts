import type { ThrowAnalysis } from './types';

export type FindingLevel = 'good' | 'watch' | 'fix';

export type Finding = {
  id: 'elbow' | 'body' | 'follow-through' | 'consistency';
  level: FindingLevel;
  /** Mesure qui explique le constat : en % de l'avant-bras, ou en degrés. Son texte est dans `i18n`. */
  value: number;
};

/**
 * Seuils [bon, à corriger] : entre les deux, le point est « à surveiller ».
 * Ce sont des valeurs de départ, à recaler sur de vrais lancers.
 */
export const THRESHOLDS = {
  elbowDrift: { good: 12, fix: 25 },
  bodySway: { good: 8, fix: 18 },
  followThroughAngle: { good: 155, fix: 140 },
  consistency: { good: 75, fix: 50 },
} as const;

const LEVEL_ORDER: Record<FindingLevel, number> = { fix: 0, watch: 1, good: 2 };

function level(value: number, { good, fix }: { good: number; fix: number }): FindingLevel {
  const higherIsBetter = good > fix;
  if (higherIsBetter ? value >= good : value <= good) return 'good';
  if (higherIsBetter ? value < fix : value > fix) return 'fix';
  return 'watch';
}

/** Constats calculés sur le téléphone, du plus important au moins important. */
export function throwFindings({ mean, consistency }: ThrowAnalysis): Finding[] {
  const findings: Finding[] = [
    { id: 'elbow', level: level(mean.elbowDrift, THRESHOLDS.elbowDrift), value: Math.round(mean.elbowDrift) },
    { id: 'body', level: level(mean.bodySway, THRESHOLDS.bodySway), value: Math.round(mean.bodySway) },
    {
      id: 'follow-through',
      level: level(mean.followThroughAngle, THRESHOLDS.followThroughAngle),
      value: Math.round(mean.followThroughAngle),
    },
  ];
  if (consistency) {
    findings.push({
      id: 'consistency',
      level: level(consistency.score, THRESHOLDS.consistency),
      value: consistency.releaseAngleSd,
    });
  }
  return findings.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}
