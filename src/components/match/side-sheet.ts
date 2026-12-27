import type { SheetContent } from '@/components/sheet';
import { sideLabel } from '@/domain/darts/sides';
import type { Texts } from '@/domain/i18n';

/** Fiche d'un camp pendant la partie : ses chiffres, ou ceux de chaque joueur d'une équipe. */
export function sideSheet(
  side: readonly string[],
  members: readonly string[] | undefined,
  stats: SheetContent['stats'],
  { match }: Texts,
): SheetContent {
  return {
    title: sideLabel(side),
    stats,
    text: members?.map((result, i) => match.memberResult(side[i], result)).join('\n'),
    actions: [],
  };
}
