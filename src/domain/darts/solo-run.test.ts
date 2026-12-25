import { describe, expect, it } from 'vitest';

import type { Dart } from './scoring';
import { describeSoloRun, drillRunId, x01RunId } from './solo-run';

const darts = (...list: [segment: number, multiplier: Dart['multiplier']][]): Dart[] =>
  list.map(([segment, multiplier]) => ({ segment, multiplier }));

describe('partie laissée en cours', () => {
  it('dit où en est une partie', () => {
    const run = { id: x01RunId(301), planItemId: null, entries: darts([20, 3], [20, 3], [5, 1], [1, 1]) };
    expect(describeSoloRun(run)).toEqual({
      game: { kind: 'x01', start: 301 },
      title: '301',
      value: '175',
      caption: 'à marquer, après 4 fléchettes',
      finished: false,
    });
  });

  it('repère une partie finie mais pas enregistrée', () => {
    const entries = darts([20, 3], [20, 3], [20, 3], [19, 3], [20, 2], [12, 2]);
    expect(describeSoloRun({ id: x01RunId(301), planItemId: null, entries })).toMatchObject({ value: '0', finished: true });
  });

  it('dit où en est un exercice', () => {
    const run = (entries: number[]) => ({ id: drillRunId('t20-series'), planItemId: null, entries });
    expect(describeSoloRun(run([1, 0, 2]))).toMatchObject({
      game: { kind: 'drill', drillId: 't20-series' }, value: '3/10', caption: 'volées notées', finished: false,
    });
    expect(describeSoloRun(run(Array(10).fill(1)))).toMatchObject({ finished: true });
    // Au Bob's 27, on peut être éliminé avant la fin.
    expect(describeSoloRun({ id: drillRunId('bobs-27'), planItemId: null, entries: [0, 0, 0, 0, 0] })?.finished).toBe(true);
    expect(describeSoloRun({ id: drillRunId('disparu'), planItemId: null, entries: [1] })).toBeNull();
  });
});
