import { useKeepAwake } from 'expo-keep-awake';

/** Garde l'écran allumé tant qu'il est affiché : pendant une partie, le téléphone reste posé entre deux volées. */
export function KeepAwake() {
  // Un navigateur peut refuser, par exemple en économie d'énergie : la partie continue normalement.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}
