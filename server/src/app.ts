import { createHash, timingSafeEqual } from 'node:crypto';

import Anthropic from '@anthropic-ai/sdk';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';

import { ThrowCoachingRequestSchema } from '../../src/domain/coaching/contract';
import { type Coach, NoCoachingError } from './coach';

type Options = {
  coach: Coach;
  token: string;
  /** Demandes acceptées par heure, tous joueurs confondus : borne le coût si le jeton fuit. */
  hourlyLimit?: number;
  now?: () => number;
};

const HOUR_MS = 3_600_000;

export function createApp({ coach, token, hourlyLimit = 60, now = Date.now }: Options) {
  const app = new Hono();
  let recent: number[] = [];

  app.get('/health', (c) => c.json({ ok: true }));

  app.post('/v1/throw-coaching', bodyLimit({ maxSize: 20_000 }), async (c) => {
    if (!sameSecret(c.req.header('authorization') ?? '', `Bearer ${token}`)) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    const body = ThrowCoachingRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: 'invalid_request' }, 400);

    recent = recent.filter((t) => now() - t < HOUR_MS);
    if (recent.length >= hourlyLimit) return c.json({ error: 'rate_limited' }, 429);
    recent.push(now());

    try {
      return c.json(await coach(body.data));
    } catch (error) {
      console.error('throw-coaching failed:', describe(error));
      if (error instanceof Anthropic.RateLimitError) return c.json({ error: 'rate_limited' }, 429);
      return c.json({ error: 'coach_unavailable' }, 502);
    }
  });

  return app;
}

function sameSecret(a: string, b: string): boolean {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

function describe(error: unknown): string {
  if (error instanceof NoCoachingError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) return 'clé API Claude refusée';
  if (error instanceof Anthropic.APIError) return `API Claude ${error.status ?? 'injoignable'} : ${error.message}`;
  return error instanceof Error ? (error.stack ?? error.message) : String(error);
}
