import type { Texts } from '../i18n';
import { BOARD_ORDER, type Dart, type Multiplier, dartLabel } from './scoring';

export type Skill = 'singles' | 'doubles' | 'triples';

/** Palier de difficulté d'un exercice. */
export type Step = 1 | 2 | 3;

/** Le nom et les consignes sont dans `i18n`. */
export type DrillId = keyof Texts['drills'];

export type Drill = {
  id: DrillId;
  skill: Skill;
  step: Step;
  targets: Dart[];
  /**
   * Ce qui compte comme une touche : la zone visée, tout son numéro, ou son numéro et les deux voisins.
   * Seuls les exercices en `target` mesurent la compétence.
   */
  counts: 'target' | 'number' | 'neighbours';
  minutes: number;
  /** `rate` : pourcentage de réussite. `bobs27` : barème du Bob's 27. */
  scoring: 'rate' | 'bobs27';
};

export const DARTS_PER_TARGET = 3;

const ONE_TO_TWENTY = Array.from({ length: 20 }, (_, i) => i + 1);
const all = (segments: number[], multiplier: Multiplier): Dart[] =>
  segments.map((segment) => ({ segment, multiplier }));
const repeat = (dart: Dart, times: number): Dart[] => Array.from({ length: times }, () => dart);
const BULL: Dart = { segment: 25, multiplier: 2 };

export const DRILLS: readonly Drill[] = [
  {
    id: 'around-20',
    skill: 'singles',
    step: 1,
    targets: repeat({ segment: 20, multiplier: 1 }, 8),
    counts: 'neighbours',
    minutes: 6,
    scoring: 'rate',
  },
  {
    id: 'half-clock',
    skill: 'singles',
    step: 1,
    targets: all(BOARD_ORDER.filter((_, i) => i % 2 === 0), 1),
    counts: 'neighbours',
    minutes: 7,
    scoring: 'rate',
  },
  {
    id: 's20-series',
    skill: 'singles',
    step: 2,
    targets: repeat({ segment: 20, multiplier: 1 }, 10),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'clock',
    skill: 'singles',
    step: 2,
    targets: all(ONE_TO_TWENTY, 1),
    counts: 'target',
    minutes: 12,
    scoring: 'rate',
  },
  {
    id: 'near-doubles',
    skill: 'doubles',
    step: 1,
    targets: [20, 16, 10, 8].flatMap((n) => repeat({ segment: n, multiplier: 2 }, 2)),
    counts: 'number',
    minutes: 6,
    scoring: 'rate',
  },
  {
    id: 'finishing-doubles',
    skill: 'doubles',
    step: 2,
    targets: [20, 16, 10, 8].flatMap((n) => repeat({ segment: n, multiplier: 2 }, 3)),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'doubles-tour',
    skill: 'doubles',
    step: 3,
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    counts: 'target',
    minutes: 15,
    scoring: 'rate',
  },
  {
    id: 'bobs-27',
    skill: 'doubles',
    step: 3,
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    counts: 'target',
    minutes: 15,
    scoring: 'bobs27',
  },
  {
    id: 'near-triples',
    skill: 'triples',
    step: 1,
    targets: Array.from({ length: 3 }, () => all([20, 19, 18], 3)).flat(),
    counts: 'number',
    minutes: 7,
    scoring: 'rate',
  },
  {
    id: 't20-series',
    skill: 'triples',
    step: 2,
    targets: repeat({ segment: 20, multiplier: 3 }, 10),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'triples-switch',
    skill: 'triples',
    step: 3,
    targets: Array.from({ length: 5 }, () => all([20, 19, 18], 3)).flat(),
    counts: 'target',
    minutes: 12,
    scoring: 'rate',
  },
];

export function getDrill(id: string): Drill | undefined {
  return DRILLS.find((d) => d.id === id);
}

/** Libellé de la zone visée. Pour un simple, c'est le numéro entier qui compte. */
export function targetLabel(target: Dart): string {
  return dartLabel(target);
}

/** Zones qui comptent comme une touche. */
export function countedZones(drill: Drill, target: Dart): Dart[] {
  if (drill.counts === 'target') return [target];
  if (drill.counts === 'number') return [{ segment: target.segment, multiplier: 1 }];
  const i = BOARD_ORDER.findIndex((n) => n === target.segment);
  return [-1, 0, 1].map((offset) => ({ segment: BOARD_ORDER.at((i + offset) % 20)!, multiplier: 1 }));
}

/** « Combien dans le 5, le 20 ou le 1 ? » */
export function countQuestion(drill: Drill, target: Dart, t: Texts): string {
  return drill.counts === 'target' ? t.run.howMany : t.run.howManyIn(countedZones(drill, target).map(dartLabel));
}

/** Exercice le plus proche au palier voisin, s'il existe. Dans `DRILLS`, les versions d'un même exercice ont le même rang. */
export function drillAtStep(drill: Drill, offset: -1 | 1): Drill | undefined {
  const at = (step: number) => DRILLS.filter((d) => d.skill === drill.skill && d.step === step);
  const options = at(drill.step + offset);
  return options[at(drill.step).indexOf(drill)] ?? options.at(-1);
}

export type DrillProgress = {
  /** Cible en cours, null quand l'exercice est terminé. */
  target: Dart | null;
  index: number;
  done: boolean;
  hits: number;
  attempts: number;
  /** Points au Bob's 27, null pour les autres exercices. */
  points: number | null;
};

/** `hitsPerTarget[i]` = nombre de fléchettes réussies (0 à 3) sur la cible `i`. */
export function drillProgress(drill: Drill, hitsPerTarget: readonly number[]): DrillProgress {
  let points = 27;
  let index = 0;
  let hits = 0;
  let busted = false;

  for (const h of hitsPerTarget.slice(0, drill.targets.length)) {
    if (busted) break;
    const target = drill.targets[index];
    const value = target.segment * target.multiplier;
    points += h > 0 ? h * value : -value;
    hits += h;
    index += 1;
    busted = drill.scoring === 'bobs27' && points <= 0;
  }

  const done = busted || index === drill.targets.length;
  return {
    target: done ? null : drill.targets[index],
    index,
    done,
    hits,
    attempts: index * DARTS_PER_TARGET,
    points: drill.scoring === 'bobs27' ? points : null,
  };
}
