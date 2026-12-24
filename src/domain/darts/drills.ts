import { listNames } from '../format';
import { BOARD_ORDER, type Dart, type Multiplier, dartLabel } from './scoring';

export type Skill = 'singles' | 'doubles' | 'triples';

export const SKILL_LABELS: Record<Skill, string> = {
  singles: 'Simples',
  doubles: 'Doubles',
  triples: 'Triples',
};

/** Palier de difficulté d'un exercice. */
export type Step = 1 | 2 | 3;

export const STEP_LABELS: Record<Step, string> = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };

export type Drill = {
  id: string;
  name: string;
  tagline: string;
  howTo: string;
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
    name: 'Autour du 20',
    tagline: 'Le 20 et ses deux voisins',
    howTo: 'Huit volées en visant le 20. Le 5 et le 1, juste à côté, comptent aussi. Cherche à grouper tes trois fléchettes.',
    skill: 'singles',
    step: 1,
    targets: repeat({ segment: 20, multiplier: 1 }, 8),
    counts: 'neighbours',
    minutes: 6,
    scoring: 'rate',
  },
  {
    id: 'half-clock',
    name: 'Petite horloge',
    tagline: 'Dix numéros, voisins compris',
    howTo: 'Le tour de la cible, un numéro sur deux. Les deux voisins comptent aussi. Idéal pour s’échauffer.',
    skill: 'singles',
    step: 1,
    targets: all(BOARD_ORDER.filter((_, i) => i % 2 === 0), 1),
    counts: 'neighbours',
    minutes: 7,
    scoring: 'rate',
  },
  {
    id: 's20-series',
    name: 'Série au 20',
    tagline: '10 volées sur le même numéro',
    howTo:
      'Dix volées sur le 20. Tout le numéro compte. Trois fléchettes dans le 20 valent déjà 60 points : c’est la base d’une bonne moyenne.',
    skill: 'singles',
    step: 2,
    targets: repeat({ segment: 20, multiplier: 1 }, 10),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'clock',
    name: 'Tour de l’horloge',
    tagline: 'Tous les numéros, de 1 à 20',
    howTo:
      'Trois fléchettes par numéro. Tout le numéro compte : simple, double ou triple. Idéal pour s’échauffer.',
    skill: 'singles',
    step: 2,
    targets: all(ONE_TO_TWENTY, 1),
    counts: 'target',
    minutes: 12,
    scoring: 'rate',
  },
  {
    id: 'near-doubles',
    name: 'Approche des doubles',
    tagline: 'Tout le numéro compte',
    howTo:
      'Deux volées sur chacun des quatre doubles les plus utiles pour finir une partie. Vise bien le double, mais tout le numéro compte.',
    skill: 'doubles',
    step: 1,
    targets: [20, 16, 10, 8].flatMap((n) => repeat({ segment: n, multiplier: 2 }, 2)),
    counts: 'number',
    minutes: 6,
    scoring: 'rate',
  },
  {
    id: 'finishing-doubles',
    name: 'Doubles de sortie',
    tagline: 'D20, D16, D10, D8',
    howTo: 'Trois volées de suite sur chacun des quatre doubles les plus utiles pour finir une partie.',
    skill: 'doubles',
    step: 2,
    targets: [20, 16, 10, 8].flatMap((n) => repeat({ segment: n, multiplier: 2 }, 3)),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'doubles-tour',
    name: 'Tour des doubles',
    tagline: 'Chaque double, puis le bull',
    howTo: 'Trois fléchettes sur chaque double, de 1 à 20, puis trois sur le bull rouge.',
    skill: 'doubles',
    step: 3,
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    counts: 'target',
    minutes: 15,
    scoring: 'rate',
  },
  {
    id: 'bobs-27',
    name: 'Bob’s 27',
    tagline: 'Les doubles sous pression',
    howTo:
      'Tu pars avec 27 points. Chaque double touché rapporte sa valeur. Si tu rates les trois, tu la perds. À zéro ou moins, c’est fini.',
    skill: 'doubles',
    step: 3,
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    counts: 'target',
    minutes: 15,
    scoring: 'bobs27',
  },
  {
    id: 'near-triples',
    name: 'Approche des triples',
    tagline: 'Tout le numéro compte',
    howTo:
      'Une volée sur le triple 20, le triple 19 puis le triple 18, trois fois de suite. Vise bien le triple, mais tout le numéro compte.',
    skill: 'triples',
    step: 1,
    targets: Array.from({ length: 3 }, () => all([20, 19, 18], 3)).flat(),
    counts: 'number',
    minutes: 7,
    scoring: 'rate',
  },
  {
    id: 't20-series',
    name: 'Série au triple 20',
    tagline: '10 volées au même endroit',
    howTo: 'Dix volées sur le triple 20. Cherche le même geste à chaque fléchette plutôt que la puissance.',
    skill: 'triples',
    step: 2,
    targets: repeat({ segment: 20, multiplier: 3 }, 10),
    counts: 'target',
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'triples-switch',
    name: 'Changement de triple',
    tagline: 'T20, T19, T18 en alternance',
    howTo: 'Une volée sur chaque triple, à tour de rôle, cinq fois de suite. Prends le temps de te réaligner.',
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
export function countQuestion(drill: Drill, target: Dart): string {
  if (drill.counts === 'target') return 'Combien de fléchettes touchées ?';
  return `Combien dans ${listNames(countedZones(drill, target).map((z) => `le ${dartLabel(z)}`), 'ou')} ?`;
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
