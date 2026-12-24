import type { Skill } from '../darts/drills';

export type Level = 'beginner' | 'intermediate' | 'advanced';

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Confirmé',
};

/**
 * Réussite visée par niveau : celle d'un joueur à 30, 45 ou 60 de moyenne.
 * Calculée en simulant des lancers dispersés autour du point visé (loi normale) sur une cible réglementaire.
 */
export const TARGET_RATES: Record<Level, Record<Skill, number>> = {
  beginner: { singles: 0.45, doubles: 0.08, triples: 0.06 },
  intermediate: { singles: 0.7, doubles: 0.14, triples: 0.1 },
  advanced: { singles: 0.85, doubles: 0.2, triples: 0.16 },
};
