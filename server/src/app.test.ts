import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';

import type { ThrowCoaching, ThrowCoachingRequest } from '../../src/domain/coaching/contract';
import { TEXTS } from '../../src/domain/i18n';
import { createApp } from './app';
import { createCoach, NoCoachingError } from './coach';

const request: ThrowCoachingRequest = {
  language: 'fr',
  hand: 'right',
  level: 'intermediate',
  throwCount: 3,
  fps: 240,
  mean: {
    backswingMs: 480,
    forwardMs: 70,
    cockedAngle: 46,
    releaseAngle: 105,
    followThroughAngle: 162,
    peakElbowSpeed: 1300,
    elbowDrift: 28,
    bodySway: 5,
  },
  consistency: { score: 82, releaseAngleSd: 2.4, cockedAngleSd: 1.9, forwardMsCv: 0.05 },
  warnings: [],
  findings: [{ id: 'elbow', level: 'fix' }],
  skills: { singles: null, doubles: 0.1, triples: null },
  average: 41.2,
};
const coaching: ThrowCoaching = {
  summary: 'Bon geste, coude à stabiliser.',
  strengths: ['Corps immobile.'],
  priorities: [{ title: 'Fixer le coude', why: 'Il avance.', exercise: 'Lance au ralenti.', drillId: 't20-series' }],
};

const post = (app: ReturnType<typeof createApp>, body: unknown, token = 'secret') =>
  app.request('/v1/throw-coaching', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST /v1/throw-coaching', () => {
  it('transmet les mesures au coach et renvoie ses conseils', async () => {
    const coach = vi.fn().mockResolvedValue(coaching);
    const response = await post(createApp({ coach, token: 'secret' }), request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(coaching);
    expect(coach).toHaveBeenCalledWith(request);
  });

  it('refuse un mauvais jeton ou une demande invalide sans appeler le coach', async () => {
    const coach = vi.fn();
    const app = createApp({ coach, token: 'secret' });
    expect((await post(app, request, 'autre')).status).toBe(401);
    expect((await post(app, { ...request, fps: 'vite' })).status).toBe(400);
    expect((await post(app, { ...request, extra: 'x'.repeat(30_000) })).status).toBe(413);
    expect(coach).not.toHaveBeenCalled();
  });

  it('limite le nombre de demandes par heure', async () => {
    let time = 0;
    const app = createApp({ coach: async () => coaching, token: 'secret', hourlyLimit: 2, now: () => time });
    expect((await post(app, request)).status).toBe(200);
    expect((await post(app, request)).status).toBe(200);
    expect((await post(app, request)).status).toBe(429);
    time = 3_600_001;
    expect((await post(app, request)).status).toBe(200);
  });

  it('répond 502 quand le coach échoue', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const coach = vi.fn().mockRejectedValue(new NoCoachingError('stop_reason: refusal'));
    expect((await post(createApp({ coach, token: 'secret' }), request)).status).toBe(502);
    expect(log).toHaveBeenCalled();
  });
});

describe('createCoach', () => {
  const reply = (stop_reason: string, text: string) => {
    const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) =>
      Response.json({
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'test-model',
        content: [{ type: 'text', text }],
        stop_reason,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
    );
    const client = new Anthropic({ apiKey: 'test', fetch, maxRetries: 0 });
    return { fetch, coach: createCoach('test-model', client) };
  };

  it('demande une sortie structurée et la valide', async () => {
    const { fetch, coach } = reply('end_turn', JSON.stringify(coaching));
    expect(await coach(request)).toEqual(coaching);
    const body = JSON.parse(String(fetch.mock.calls[0][1]?.body));
    expect(body.output_config.format.type).toBe('json_schema');
    const { language, ...measures } = request;
    expect(JSON.parse(body.messages[0].content)).toEqual(measures);
    expect(body.system).toContain('en français');
    expect(body.system).toContain(TEXTS[language].drills['t20-series'].name);
  });

  it('répond dans la langue du joueur', async () => {
    const { fetch, coach } = reply('end_turn', JSON.stringify(coaching));
    await coach({ ...request, language: 'en' });
    const { system } = JSON.parse(String(fetch.mock.calls[0][1]?.body));
    expect(system).toContain('en anglais');
    expect(system).toContain(TEXTS.en.drills['t20-series'].name);
  });

  it('signale un refus', async () => {
    await expect(reply('refusal', '').coach(request)).rejects.toThrow();
  });
});
