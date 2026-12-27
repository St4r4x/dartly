import type { ViewProps } from 'react-native';

/** Rien à faire dans l'app installée : un geste reconnu y arrête déjà le défilement. */
export function useScrollLock(): { area: ViewProps; lock: (locked: boolean) => void } {
  return { area: {}, lock: () => {} };
}
