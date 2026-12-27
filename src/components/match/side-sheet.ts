import type { SheetContent } from '@/components/sheet';
import { sideLabel } from '@/domain/darts/sides';

/** Fiche d'un camp pendant la partie : ses chiffres, ou ceux de chaque joueur d'une équipe. */
export function sideSheet(
  side: readonly string[],
  members: readonly string[] | undefined,
  stats: SheetContent['stats'],
): SheetContent {
  return {
    title: sideLabel(side),
    stats,
    text: members?.map((result, i) => `${side[i]} : ${result}`).join('\n'),
    actions: [],
  };
}
