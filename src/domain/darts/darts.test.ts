import { describe, expect, it } from 'vitest';

import { suggestCheckout } from './checkout';
import { countedZones, countQuestion, drillAtStep, drillProgress, DRILLS, getDrill } from './drills';
import { fr } from '../i18n/fr';
import { type Dart, dartLabel, dartScore, isValidDart, MISS } from './scoring';
import { describeMatch, easySeries, matchRecord, metricSeries, recentAverage, type Session, skillStats } from './sessions';
import { replayX01, x01Stats } from './x01';

const T = (segment: number): Dart => ({ segment, multiplier: 3 });
const D = (segment: number): Dart => ({ segment, multiplier: 2 });
const S = (segment: number): Dart => ({ segment, multiplier: 1 });
const labels = (darts: Dart[] | null) => darts?.map(dartLabel).join(' ') ?? null;

describe('x01', () => {
  it('déroule un 501 parfait en 9 fléchettes', () => {
    const state = replayX01(501, [...Array(7).fill(T(20)), T(19), D(12)]);
    expect(state).toMatchObject({ finished: true, remaining: 0, checkoutAttempts: 1 });
    expect(state.visits.map((v) => v.scored)).toEqual([180, 180, 141]);
    expect(x01Stats(state)).toEqual({ darts: 9, average: 167, first9: 167, best: 180, checkoutRate: 1 });
  });

  it.each([
    ['dépasse le reste', [T(20)]],
    ['laisse 1 point', [S(19), S(20)]],
    ['tombe à zéro sans double', [S(20), S(20)]],
  ])('annule la volée quand elle %s', (_, last) => {
    const state = replayX01(40, last);
    expect(state.visits).toEqual([{ darts: last, scored: 0, bust: true, remainingAfter: 40 }]);
    expect(state.remaining).toBe(40);
  });

  it('repart du score de début de volée après un bust', () => {
    const state = replayX01(101, [S(20), S(20), S(1), T(20), D(20)]);
    expect(state.finished).toBe(false);
    expect(state.visits.map((v) => v.remainingAfter)).toEqual([60, 60]);
  });

  it('compte trois fléchettes pour un bust et une tentative par double possible', () => {
    const state = replayX01(40, [S(20), D(20), MISS, D(20)]);
    // S20 (40 restants), D20 (bust), raté (40), D20 gagnant : quatre tentatives.
    expect(state.finished).toBe(true);
    expect(state.checkoutAttempts).toBe(4);
    expect(x01Stats(state).darts).toBe(5);
    expect(x01Stats(state).checkoutRate).toBe(1 / 4);
  });

  it('gère une partie vide', () => {
    expect(x01Stats(replayX01(501, []))).toMatchObject({ darts: 0, average: 0, checkoutRate: null });
  });
});

describe('sorties conseillées', () => {
  it.each([
    [170, 'T20 T20 Bull'],
    [141, 'T20 T19 D12'],
    [100, 'T20 D20'],
    [40, 'D20'],
    [50, 'Bull'],
    [32, 'D16'],
  ])('%i → %s', (remaining, route) => {
    expect(labels(suggestCheckout(remaining, 3))).toBe(route);
  });

  it('renvoie null seulement pour les scores impossibles à finir', () => {
    const impossible = [];
    for (let n = 2; n <= 180; n++) {
      const route = suggestCheckout(n, 3);
      if (!route) {
        impossible.push(n);
        continue;
      }
      expect(route.every(isValidDart)).toBe(true);
      expect(route.reduce((s, d) => s + dartScore(d), 0)).toBe(n);
      expect(route.at(-1)!.multiplier).toBe(2);
    }
    expect(impossible.filter((n) => n <= 170)).toEqual([159, 162, 163, 165, 166, 168, 169]);
  });

  it('tient compte des fléchettes restantes', () => {
    expect(suggestCheckout(100, 1)).toBeNull();
    expect(suggestCheckout(170, 2)).toBeNull();
  });
});

describe('exercices', () => {
  it('a des cibles valides et des identifiants uniques', () => {
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
    for (const d of DRILLS) expect(d.targets.every(isValidDart)).toBe(true);
  });

  it('avance de cible en cible puis se termine', () => {
    const drill = getDrill('t20-series')!;
    expect(drillProgress(drill, [])).toMatchObject({ index: 0, done: false, hits: 0, attempts: 0 });
    expect(drillProgress(drill, [2, 0])).toMatchObject({ index: 2, hits: 2, attempts: 6, points: null });
    expect(drillProgress(drill, Array(10).fill(1))).toMatchObject({ done: true, target: null, attempts: 30 });
  });

  it("applique le barème du Bob's 27", () => {
    const bob = getDrill('bobs-27')!;
    expect(drillProgress(bob, [1]).points).toBe(29);
    expect(drillProgress(bob, [0]).points).toBe(25);
    // 27 − 2 − 4 − 6 − 8 − 10 = −3 : éliminé au cinquième double.
    expect(drillProgress(bob, [0, 0, 0, 0, 0, 3])).toMatchObject({ points: -3, done: true, index: 5 });
    expect(drillProgress(bob, Array(21).fill(3)).points).toBe(1437);
  });

  it('élargit la zone des exercices faciles', () => {
    const [around, half, near, exact] = ['around-20', 'half-clock', 'near-doubles', 'finishing-doubles'].map((id) => getDrill(id)!);
    expect(countedZones(around, S(20))).toEqual([S(5), S(20), S(1)]);
    expect(countQuestion(around, S(20), fr)).toBe('Combien dans le 5, le 20 ou le 1 ?');
    expect(countQuestion(near, D(16), fr)).toBe('Combien dans le 16 ?');
    expect(countedZones(exact, D(16))).toEqual([D(16)]);
    // Avec les voisins, la petite horloge couvre toute la cible.
    const covered = half.targets.flatMap((target) => countedZones(half, target).map((z) => z.segment));
    expect(new Set(covered).size).toBe(20);
  });

  it('propose la version voisine d’un exercice', () => {
    const next = (id: string, offset: -1 | 1) => drillAtStep(getDrill(id)!, offset)?.id;
    expect(next('clock', -1)).toBe('half-clock');
    expect(next('s20-series', -1)).toBe('around-20');
    expect(next('bobs-27', -1)).toBe('finishing-doubles');
    expect(next('near-triples', 1)).toBe('t20-series');
    expect(next('near-triples', -1)).toBeUndefined();
    expect(next('clock', 1)).toBeUndefined();
  });
});

describe('statistiques', () => {
  const base = { durationS: 60, planItemId: null };
  const sessions: Session[] = [
    { ...base, id: 3, kind: 'x01', finishedAt: '2026-01-03', darts: 30, start: 501, average: 60, checkoutAttempts: 2, match: null },
    { ...base, id: 2, kind: 'drill', finishedAt: '2026-01-02', darts: 30, drillId: 't20-series', hits: 6, points: null },
    { ...base, id: 1, kind: 'x01', finishedAt: '2026-01-01', darts: 60, start: 501, average: 30, checkoutAttempts: 1, match: null },
  ];

  it('calcule la réussite par compétence', () => {
    expect(skillStats(sessions)).toEqual({ singles: null, doubles: null, triples: { rate: 0.2, darts: 30 } });
    // Une zone élargie entraîne, mais ne compte pas dans la réussite aux triples.
    const near: Session = { ...sessions[1], id: 4, kind: 'drill', drillId: 'near-triples', darts: 27, hits: 20, points: null };
    expect(skillStats([near, ...sessions])).toEqual(skillStats(sessions));
    expect(metricSeries([near, ...sessions], 'triples')).toHaveLength(1);
  });

  it('pondère la moyenne par le nombre de fléchettes', () => {
    expect(recentAverage(sessions)).toBe(40);
    expect(recentAverage([])).toBeNull();
  });

  it('trie les points par date', () => {
    expect(metricSeries(sessions, 'average').map((p) => p.value)).toEqual([30, 60]);
  });

  it('sépare les exercices faciles et le Cricket', () => {
    const near: Session = { ...sessions[1], id: 4, kind: 'drill', drillId: 'near-triples', darts: 30, hits: 15, points: null };
    const cricket: Session = {
      ...base, id: 5, kind: 'cricket', finishedAt: '2026-01-04', darts: 45, average: 1.8,
      match: { players: [{ name: 'Moi', legs: 1, average: 1.8 }, { name: 'Léa', legs: 0, average: 1.2 }] },
    };
    const all = [cricket, ...sessions, near];
    expect(easySeries(all, 'triples').map((p) => p.value)).toEqual([0.5]);
    expect(easySeries(all, 'doubles')).toEqual([]);
    expect(metricSeries(all, 'cricket').map((p) => p.value)).toEqual([1.8]);
    expect(metricSeries(all, 'average')).toHaveLength(2);
    expect(metricSeries(all, 'triples')).toHaveLength(1);
  });

  it('compte les victoires d’un jeu', () => {
    const versus = (mine: number, theirs: number, kind: 'x01' | 'cricket' = 'x01') =>
      ({
        ...sessions[0], kind,
        match: { players: [{ name: 'Moi', legs: mine, average: 50 }, { name: 'Léa', legs: theirs, average: 50 }] },
      }) as Session;
    const all = [versus(2, 1), versus(0, 1), versus(1, 0, 'cricket'), ...sessions];
    expect(matchRecord(all, 'x01')).toEqual({ played: 2, won: 1 });
    expect(matchRecord(all, 'cricket')).toEqual({ played: 1, won: 1 });
    expect(matchRecord(sessions, 'x01')).toEqual({ played: 0, won: 0 });
  });

  it('résume une partie à plusieurs', () => {
    const player = (name: string, legs: number) => ({ name, legs, average: 50 });
    expect(describeMatch({ players: [player('Moi', 2), player('Léa', 1)] }, fr)).toEqual({
      opponents: 'Léa',
      result: 'gagné 2 à 1',
    });
    expect(describeMatch({ players: [player('Moi', 0), player('Léa', 1)] }, fr).result).toBe('perdu');
    expect(describeMatch({ players: [player('Moi', 1), player('Léa', 2), player('Sam', 0)] }, fr)).toEqual({
      opponents: 'Léa et Sam',
      result: 'perdu',
    });
  });
});
