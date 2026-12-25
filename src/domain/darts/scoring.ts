/** Un segment de la cible. 25 = bull, 0 = hors cible. */
export type Segment = number;
export type Multiplier = 1 | 2 | 3;

export type Dart = { segment: Segment; multiplier: Multiplier };

export const MISS: Dart = { segment: 0, multiplier: 1 };

/** Ordre des numéros autour de la cible, dans le sens horaire depuis le haut. */
export const BOARD_ORDER = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;

export function isValidDart({ segment, multiplier }: Dart): boolean {
  if (segment === 0) return multiplier === 1;
  if (segment === 25) return multiplier === 1 || multiplier === 2;
  return Number.isInteger(segment) && segment >= 1 && segment <= 20;
}

export function dartScore(dart: Dart): number {
  return dart.segment * dart.multiplier;
}

/** Notation d'une fléchette : « T20 », « D16 », « Bull ». Pour écrire aussi une fléchette ratée, voir `dart` dans `i18n`. */
export function dartLabel({ segment, multiplier }: Dart): string {
  if (segment === 25) return multiplier === 2 ? 'Bull' : '25';
  return `${multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : ''}${segment}`;
}

/** Vrai s'il est possible de finir en une seule fléchette (sortie double). */
export function isOneDartFinish(remaining: number): boolean {
  return remaining === 50 || (remaining >= 2 && remaining <= 40 && remaining % 2 === 0);
}
