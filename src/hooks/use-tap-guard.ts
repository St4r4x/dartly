import { useEffect, useRef } from 'react';

const DOUBLE_TAP_MS = 350;

/**
 * Renvoie une fonction qui dit si un appui compte. Juste après l'apparition de `step`, il ne compte pas :
 * c'est la fin d'un double appui sur l'écran d'avant.
 */
export function useTapGuard(step?: unknown): () => boolean {
  // Pas Date.now() : l'heure du téléphone peut reculer, et bloquerait la saisie.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, [step]);
  return () => performance.now() - shownAt.current > DOUBLE_TAP_MS;
}
