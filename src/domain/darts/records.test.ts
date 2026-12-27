import { describe, expect, it } from 'vitest';

import { getDrill } from './drills';
import { drillHistory, soloRecord } from './records';
import type { Session } from './sessions';

const base = { finishedAt: '2026-12-20T18:00:00.000Z', durationS: 300, planItemId: null };
const solo = (id: number, start: number, average: number, darts: number): Session => ({
  ...base, id, kind: 'x01', start, average, darts, checkoutAttempts: 3, match: null,
});
const drill = (id: number, drillId: string, hits: number): Session => ({
  ...base, id, kind: 'drill', drillId, hits, darts: 30, points: null,
});
const match: Session = {
  ...base, id: 9, kind: 'x01', start: 501, average: 90, darts: 12, checkoutAttempts: 1,
  match: { players: [{ name: 'Moi', legs: 1, average: 90 }, { name: 'Léa', legs: 0, average: 40 }] },
};

describe('bilans', () => {
  it('résume les parties en solo d’un même départ, sans celles à plusieurs', () => {
    const history = [match, solo(3, 501, 42, 39), solo(2, 301, 60, 18), solo(1, 501, 48, 45)];
    expect(soloRecord(501, history)).toEqual({ games: 2, bestAverage: 48, fewestDarts: 39 });
    expect(soloRecord(701, history)).toBeNull();
  });

  it('retrouve le dernier passage d’un exercice', () => {
    const history = [drill(3, 'clock', 20), drill(2, 't20-series', 6), drill(1, 't20-series', 9)];
    expect(drillHistory(getDrill('t20-series')!, history)).toMatchObject({ runs: 2, last: { id: 2, hits: 6 } });
    expect(drillHistory(getDrill('bobs-27')!, history)).toEqual({ runs: 0, last: null });
  });
});
