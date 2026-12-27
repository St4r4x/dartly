import type { Dart } from './scoring';

/**
 * Nombre de fléchettes à garder pour effacer la dernière volée : celle en cours, ou la précédente si aucune n'est commencée.
 * `isMidVisit` dit si une volée est entamée après ces fléchettes.
 */
export function lengthWithoutLastVisit(
  darts: readonly Dart[],
  isMidVisit: (darts: readonly Dart[]) => boolean,
): number {
  let length = Math.max(0, darts.length - 1);
  while (length > 0 && isMidVisit(darts.slice(0, length))) length -= 1;
  return length;
}
