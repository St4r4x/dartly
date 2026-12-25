import { describe, expect, it } from 'vitest';

import { getDrill } from './drills';
import { dartLabel } from './scoring';
import { correctVolley, type DrillLog, numberStats } from './session-log';

const ones = (n: number) => Array.from({ length: n }, () => 1);

describe('correction d’une volée', () => {
  it('recalcule le résultat', () => {
    const corrected = correctVolley(getDrill('t20-series')!, ones(10), 3, 3);
    expect(corrected?.hits).toEqual([1, 1, 1, 3, 1, 1, 1, 1, 1, 1]);
    expect(corrected?.progress).toMatchObject({ hits: 12, attempts: 30, points: null });
  });

  it('recalcule les points du Bob’s 27', () => {
    const bobs = getDrill('bobs-27')!;
    // Le double 1 raté : 2 points perdus au lieu de 2 gagnés.
    expect(correctVolley(bobs, ones(21), 0, 1)!.progress.points! - correctVolley(bobs, ones(21), 0, 0)!.progress.points!).toBe(4);
  });

  it('refuse une correction qui change la fin du Bob’s 27', () => {
    const bobs = getDrill('bobs-27')!;
    // 27, puis 25, 21, 15, 7 et -3 : éliminé au double 5.
    const out = [0, 0, 0, 0, 0];
    expect(correctVolley(bobs, out, 4, 1)).toBeNull();
    // Éliminé quand même, mais avant la dernière volée notée.
    const late = [0, 1, 0, 0, 0, 0];
    expect(correctVolley(bobs, late, 1, 1)).not.toBeNull();
    expect(correctVolley(bobs, late, 1, 0)).toBeNull();
  });
});

describe('réussite par numéro', () => {
  const finishing = (hits: number[]): DrillLog => ({ drillId: 'finishing-doubles', hits });
  const labels = (logs: DrillLog[]) => numberStats(logs, 'doubles').map((s) => `${dartLabel(s.target)} ${s.hits}/${s.darts}`);

  it('classe les numéros du mieux au moins bien réussi', () => {
    expect(labels([finishing([0, 1, 0, 2, 2, 1, 1, 1, 1, 0, 0, 0])])).toEqual(['D16 5/9', 'D10 3/9', 'D20 1/9', 'D8 0/9']);
  });

  it('attend neuf fléchettes sur un numéro', () => {
    const tour: DrillLog = { drillId: 'doubles-tour', hits: ones(21) };
    expect(labels([tour, tour])).toEqual([]);
    expect(labels([tour, tour, tour])).toHaveLength(21);
  });

  it('ne laisse pas une petite série dépasser un numéro bien plus joué', () => {
    // D1 : 5 sur 9 ; D16 : 30 sur 60.
    const tours: DrillLog[] = [[2], [2], [1]].map((first) => ({ drillId: 'doubles-tour', hits: [...first, ...ones(20).map(() => 0)] }));
    const series = Array.from({ length: 7 }, () => finishing([0, 0, 0, 2, 2, 1, 0, 0, 0, 0, 0, 0]));
    expect(labels([...series, ...tours])[0]).toMatch(/^D16/);
  });

  it('oublie les résultats trop anciens, les autres compétences et les zones élargies', () => {
    const recent = Array.from({ length: 7 }, () => finishing(ones(12)));
    expect(labels([...recent, finishing(ones(12).map(() => 3))])[0]).toMatch(/\/60$/);
    expect(labels([...recent, finishing(ones(12).map(() => 3))]).every((l) => l.endsWith('20/60'))).toBe(true);
    expect(labels([{ drillId: 't20-series', hits: ones(10) }, { drillId: 'near-doubles', hits: ones(8) }, { drillId: 'disparu', hits: [1] }])).toEqual([]);
  });
});
