import type { Skill } from '../darts/drills';

export type Level = 'beginner' | 'intermediate' | 'advanced';

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Confirmé',
};

/** Réussite visée par niveau. Valeurs de départ, à ajuster avec l'usage. */
export const TARGET_RATES: Record<Level, Record<Skill, number>> = {
  beginner: { singles: 0.35, doubles: 0.1, triples: 0.08 },
  intermediate: { singles: 0.55, doubles: 0.22, triples: 0.17 },
  advanced: { singles: 0.75, doubles: 0.35, triples: 0.3 },
};
