import { useReducedMotion } from 'react-native-reanimated';

/**
 * Durée d'une transition, nulle quand le téléphone réduit les animations.
 * Reanimated n'applique pas ce réglage aux transitions déclarées dans les styles.
 */
export function useDuration(): (ms: number) => number {
  const still = useReducedMotion();
  return (ms) => (still ? 0 : ms);
}
