/**
 * Contrat entre l'app et le serveur (`server/`), importé des deux côtés.
 * Seules des mesures agrégées transitent : ni vidéo, ni image, ni pose.
 */
import { z } from 'zod';

import { DRILLS } from '../darts/drills';

const drillIds = DRILLS.map((d) => d.id) as [string, ...string[]];

const finite = z.number().finite();
const rate = z.number().min(0).max(1);

export const ThrowCoachingRequestSchema = z.object({
  language: z.enum(['fr', 'en']),
  hand: z.enum(['right', 'left']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  throwCount: z.number().int().min(1).max(50),
  fps: finite.positive(),
  mean: z.object({
    backswingMs: finite,
    forwardMs: finite,
    cockedAngle: finite,
    releaseAngle: finite,
    followThroughAngle: finite,
    peakElbowSpeed: finite,
    elbowDrift: finite,
    bodySway: finite,
  }),
  consistency: z
    .object({
      score: finite,
      releaseAngleSd: finite,
      cockedAngleSd: finite,
      forwardMsCv: finite.nullable(),
    })
    .nullable(),
  warnings: z.array(z.enum(['low-fps', 'stretched-time', 'single-throw'])),
  findings: z.array(
    z.object({
      id: z.enum(['elbow', 'body', 'follow-through', 'consistency']),
      level: z.enum(['good', 'watch', 'fix']),
    }),
  ),
  skills: z.object({
    singles: rate.nullable(),
    doubles: rate.nullable(),
    triples: rate.nullable(),
  }),
  average: finite.nullable(),
});
export type ThrowCoachingRequest = z.infer<typeof ThrowCoachingRequestSchema>;

export const ThrowCoachingSchema = z.object({
  summary: z.string().describe('Bilan en deux phrases maximum.'),
  strengths: z.array(z.string()).describe('Un à trois points forts, une phrase courte chacun.'),
  priorities: z
    .array(
      z.object({
        title: z.string().describe('Quelques mots, à l’infinitif.'),
        why: z.string().describe('Ce que montrent les mesures et l’effet sur la fléchette.'),
        exercise: z.string().describe('Un exercice concret, faisable devant la cible.'),
        drillId: z
          .enum(drillIds)
          .nullable()
          .describe('Exercice de l’app qui s’y prête, ou null si aucun ne convient.'),
      }),
    )
    .describe('Un à deux axes de travail, le plus important d’abord.'),
});
export type ThrowCoaching = z.infer<typeof ThrowCoachingSchema>;
