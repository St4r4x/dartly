import { type ThrowCoaching, type ThrowCoachingRequest, ThrowCoachingSchema } from '@/domain/coaching/contract';

const BASE_URL = process.env.EXPO_PUBLIC_COACH_URL;
const TOKEN = process.env.EXPO_PUBLIC_COACH_TOKEN;
const TIMEOUT_MS = 90_000;

export const isCoachConfigured = Boolean(BASE_URL && TOKEN);

export type CoachFailure = 'unreachable' | 'rate-limited' | 'unauthorized' | 'unavailable';

export const COACH_FAILURE_TEXT: Record<CoachFailure, string> = {
  unreachable: 'Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.',
  'rate-limited': 'Trop de demandes en ce moment. Réessaie dans une heure.',
  unauthorized: 'Le serveur refuse le jeton de l’app. Vérifie EXPO_PUBLIC_COACH_TOKEN.',
  unavailable: 'Le coach IA n’a pas pu répondre. Réessaie dans un instant.',
};

export class CoachError extends Error {
  constructor(readonly reason: CoachFailure) {
    super(reason);
  }
}

/** Envoie les mesures (jamais la vidéo) et renvoie les conseils rédigés par l'IA. */
export async function requestThrowCoaching(request: ThrowCoachingRequest): Promise<ThrowCoaching> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(`${BASE_URL}/v1/throw-coaching`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
    } catch {
      throw new CoachError('unreachable');
    }
    if (response.status === 401) throw new CoachError('unauthorized');
    if (response.status === 429) throw new CoachError('rate-limited');
    if (!response.ok) throw new CoachError('unavailable');

    const coaching = ThrowCoachingSchema.safeParse(await response.json().catch(() => null));
    if (!coaching.success) throw new CoachError('unavailable');
    return coaching.data;
  } finally {
    clearTimeout(timer);
  }
}
