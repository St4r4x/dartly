import { type Dart, type Multiplier, dartLabel } from './scoring';

export type Skill = 'singles' | 'doubles' | 'triples';

export const SKILL_LABELS: Record<Skill, string> = {
  singles: 'Simples',
  doubles: 'Doubles',
  triples: 'Triples',
};

export type Drill = {
  id: string;
  name: string;
  tagline: string;
  howTo: string;
  skill: Skill;
  targets: Dart[];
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
    id: 'clock',
    name: 'Tour de l’horloge',
    tagline: 'Tous les numéros, de 1 à 20',
    howTo:
      'Trois fléchettes par numéro. Tout le numéro compte : simple, double ou triple. Idéal pour s’échauffer.',
    skill: 'singles',
    targets: all(ONE_TO_TWENTY, 1),
    minutes: 12,
    scoring: 'rate',
  },
  {
    id: 's20-series',
    name: 'Série au 20',
    tagline: '10 volées sur le même numéro',
    howTo:
      'Dix volées sur le 20. Tout le numéro compte. Trois fléchettes dans le 20 valent déjà 60 points : c’est la base d’une bonne moyenne.',
    skill: 'singles',
    targets: repeat({ segment: 20, multiplier: 1 }, 10),
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'doubles-tour',
    name: 'Tour des doubles',
    tagline: 'Chaque double, puis le bull',
    howTo: 'Trois fléchettes sur chaque double, de 1 à 20, puis trois sur le bull rouge.',
    skill: 'doubles',
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    minutes: 15,
    scoring: 'rate',
  },
  {
    id: 'finishing-doubles',
    name: 'Doubles de sortie',
    tagline: 'D20, D16, D10, D8',
    howTo: 'Trois volées de suite sur chacun des quatre doubles les plus utiles pour finir une partie.',
    skill: 'doubles',
    targets: [20, 16, 10, 8].flatMap((n) => repeat({ segment: n, multiplier: 2 }, 3)),
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'bobs-27',
    name: 'Bob’s 27',
    tagline: 'Les doubles sous pression',
    howTo:
      'Tu pars avec 27 points. Chaque double touché rapporte sa valeur. Si tu rates les trois, tu la perds. À zéro ou moins, c’est fini.',
    skill: 'doubles',
    targets: [...all(ONE_TO_TWENTY, 2), BULL],
    minutes: 15,
    scoring: 'bobs27',
  },
  {
    id: 't20-series',
    name: 'Série au triple 20',
    tagline: '10 volées au même endroit',
    howTo: 'Dix volées sur le triple 20. Cherche le même geste à chaque fléchette plutôt que la puissance.',
    skill: 'triples',
    targets: repeat({ segment: 20, multiplier: 3 }, 10),
    minutes: 8,
    scoring: 'rate',
  },
  {
    id: 'triples-switch',
    name: 'Changement de triple',
    tagline: 'T20, T19, T18 en alternance',
    howTo: 'Une volée sur chaque triple, à tour de rôle, cinq fois de suite. Prends le temps de te réaligner.',
    skill: 'triples',
    targets: Array.from({ length: 5 }, () => all([20, 19, 18], 3)).flat(),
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
