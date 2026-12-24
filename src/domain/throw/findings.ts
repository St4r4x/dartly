import type { AnalysisFailure, ThrowAnalysis, Warning } from './types';

export type FindingLevel = 'good' | 'watch' | 'fix';

export type Finding = {
  id: 'elbow' | 'body' | 'follow-through' | 'consistency';
  level: FindingLevel;
  title: string;
  detail: string;
};

/**
 * Seuils [bon, à corriger] : entre les deux, le point est « à surveiller ».
 * Ce sont des valeurs de départ, à recaler sur de vrais lancers.
 */
export const THRESHOLDS = {
  elbowDrift: { good: 12, fix: 25 },
  bodySway: { good: 8, fix: 18 },
  followThroughAngle: { good: 155, fix: 140 },
  consistency: { good: 75, fix: 50 },
} as const;

const LEVEL_ORDER: Record<FindingLevel, number> = { fix: 0, watch: 1, good: 2 };

function level(value: number, { good, fix }: { good: number; fix: number }): FindingLevel {
  const higherIsBetter = good > fix;
  if (higherIsBetter ? value >= good : value <= good) return 'good';
  if (higherIsBetter ? value < fix : value > fix) return 'fix';
  return 'watch';
}

/** Constats calculés sur le téléphone, du plus important au moins important. */
export function throwFindings({ mean, consistency }: ThrowAnalysis): Finding[] {
  const drift = Math.round(mean.elbowDrift);
  const sway = Math.round(mean.bodySway);
  const finish = Math.round(mean.followThroughAngle);

  const findings: Finding[] = [
    {
      id: 'elbow',
      ...pick(level(mean.elbowDrift, THRESHOLDS.elbowDrift), {
        good: ['Coude stable', `Il ne bouge que de ${drift} % de l’avant-bras avant le lâcher.`],
        watch: ['Coude un peu mobile', `Il se déplace de ${drift} % de l’avant-bras avant le lâcher.`],
        fix: [
          'Coude qui part vers l’avant',
          `Il se déplace de ${drift} % de l’avant-bras avant le lâcher. Garde-le comme un pivot fixe.`,
        ],
      }),
    },
    {
      id: 'body',
      ...pick(level(mean.bodySway, THRESHOLDS.bodySway), {
        good: ['Corps immobile', `L’épaule bouge de ${sway} % de l’avant-bras seulement.`],
        watch: ['Léger balancement', `L’épaule bouge de ${sway} % de l’avant-bras pendant le geste.`],
        fix: [
          'Corps qui accompagne le lancer',
          `L’épaule bouge de ${sway} % de l’avant-bras. Ancre ton pied avant et laisse travailler le bras seul.`,
        ],
      }),
    },
    {
      id: 'follow-through',
      ...pick(level(mean.followThroughAngle, THRESHOLDS.followThroughAngle), {
        good: ['Geste terminé', `Le bras finit presque tendu, à ${finish}°.`],
        watch: ['Fin de geste un peu courte', `Le bras s’arrête à ${finish}°. Vise 155° ou plus.`],
        fix: [
          'Geste coupé',
          `Le bras s’arrête à ${finish}°. Laisse la main finir sa course vers la cible.`,
        ],
      }),
    },
  ];

  if (consistency) {
    const sd = consistency.releaseAngleSd.toFixed(1).replace('.', ',');
    findings.push({
      id: 'consistency',
      ...pick(level(consistency.score, THRESHOLDS.consistency), {
        good: ['Lancers réguliers', `Ton angle de lâcher varie de ${sd}° d’un lancer à l’autre.`],
        watch: ['Régularité moyenne', `Ton angle de lâcher varie de ${sd}° d’un lancer à l’autre.`],
        fix: [
          'Lancers irréguliers',
          `Ton angle de lâcher varie de ${sd}° d’un lancer à l’autre. Ralentis et refais le même armé.`,
        ],
      }),
    });
  }
  return findings.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}

function pick(
  lvl: FindingLevel,
  texts: Record<FindingLevel, [title: string, detail: string]>,
): Pick<Finding, 'level' | 'title' | 'detail'> {
  const [title, detail] = texts[lvl];
  return { level: lvl, title, detail };
}

export const WARNING_TEXT: Record<Warning, string> = {
  'low-fps':
    'Vidéo à moins de 100 images par seconde : les durées et l’instant du lâcher sont approximatifs. Filme en mode ralenti.',
  'stretched-time':
    'Le geste paraît trop lent pour être réel. La vidéo a sans doute été exportée au ralenti : les durées sont faussées.',
  'single-throw': 'Un seul lancer détecté. Filme trois fléchettes d’affilée pour mesurer ta régularité.',
};

export const FAILURE_TEXT: Record<AnalysisFailure, { title: string; detail: string }> = {
  'arm-not-visible': {
    title: 'Bras lanceur mal visible',
    detail:
      'Place le téléphone de profil, du côté de ton bras lanceur, à hauteur d’épaule et à environ 2 mètres. Vérifie aussi ta main dans les réglages.',
  },
  'no-throw': {
    title: 'Aucun lancer détecté',
    detail: 'Garde une seconde avant et après chaque lancer, et filme bien de profil.',
  },
  'video-too-short': {
    title: 'Vidéo trop courte',
    detail: 'Filme au moins un lancer complet, de la visée à la fin du geste.',
  },
};
