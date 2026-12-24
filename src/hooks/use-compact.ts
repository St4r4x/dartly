import { useWindowDimensions } from 'react-native';

/** Hauteur à partir de laquelle un écran de jeu tient en entier avec les grandes tailles. */
const ROOMY = 820;

/** Vrai sur un écran bas : les écrans de jeu se resserrent pour que toutes les touches restent visibles. */
export function useCompact(): boolean {
  return useWindowDimensions().height < ROOMY;
}
