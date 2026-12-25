import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';

import {
  type ThrowCoaching,
  type ThrowCoachingRequest,
  ThrowCoachingSchema,
} from '../../src/domain/coaching/contract';
import { DRILLS } from '../../src/domain/darts/drills';
import { type Language, TEXTS } from '../../src/domain/i18n';
import { THRESHOLDS } from '../../src/domain/throw/findings';

const WRITING: Record<Language, string> = {
  fr: 'en français, en le tutoyant',
  en: 'en anglais britannique (« treble », pas « triple »)',
};

const systemPrompt = (language: Language) => `Tu es coach de fléchettes. Tu reçois les mesures d'un joueur filmé de profil, calculées sur son téléphone par détection de posture. Tu lui écris un bilan ${WRITING[language]}, avec des mots simples et un ton direct et encourageant.

Ce que valent les mesures :
- Angles en degrés au coude, 180 = bras tendu. cockedAngle : flexion maximale. releaseAngle : au lâcher. followThroughAngle : en fin de geste.
- elbowDrift et bodySway : déplacement du coude et de l'épaule avant le lâcher, en % de la longueur de l'avant-bras.
- backswingMs et forwardMs : durées de l'armé et de la phase avant, en millisecondes.
- consistency.score : ressemblance entre les lancers, de 0 à 100. null s'il n'y a qu'un lancer.
- Le lâcher est estimé au pic de vitesse du poignet. Les doigts, la prise, les pieds et la trajectoire de la fléchette ne sont pas mesurés.
- average est la moyenne de points sur trois fléchettes, skills la réussite récente aux exercices (0 à 1). null veut dire non mesuré.

Repères utilisés par l'app, à titre indicatif : ${JSON.stringify(THRESHOLDS)}

Règles :
- Appuie-toi seulement sur les mesures reçues. Ne déduis rien de ce qui n'est pas mesuré.
- Le style varie d'un joueur à l'autre : la régularité compte plus que la ressemblance avec un modèle idéal.
- Avec l'avertissement low-fps ou stretched-time, ne commente ni les durées ni les vitesses.
- Avec un seul lancer, ne parle pas de régularité.
- Si tout va bien, dis-le et propose un seul axe pour progresser encore.
- Cite au plus un chiffre par phrase et n'emploie pas le nom technique des champs.

Exercices disponibles dans l'app :
${DRILLS.map(({ id }) => {
  const { name, howTo } = TEXTS[language].drills[id];
  return `- ${id} : ${name}. ${howTo}`;
}).join('\n')}`;

/** Le modèle n'a pas produit de conseils exploitables (refus, réponse coupée ou hors schéma). */
export class NoCoachingError extends Error {}

/** Deux décimales suffisent : au-delà, ce sont des chiffres sans signification. */
function roundNumbers(_key: string, value: unknown): unknown {
  return typeof value === 'number' ? Math.round(value * 100) / 100 : value;
}

export type Coach = (request: ThrowCoachingRequest) => Promise<ThrowCoaching>;

export function createCoach(model: string, client = new Anthropic({ timeout: 60_000, maxRetries: 1 })): Coach {
  return async ({ language, ...measures }) => {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 16_000,
      // Si le modèle décline à tort, l'API relance la demande sur un modèle de secours.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: systemPrompt(language),
      messages: [{ role: 'user', content: JSON.stringify(measures, roundNumbers) }],
      output_config: { effort: 'medium', format: betaZodOutputFormat(ThrowCoachingSchema) },
    });
    if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
      throw new NoCoachingError(`stop_reason: ${response.stop_reason}`);
    }
    return response.parsed_output;
  };
}
