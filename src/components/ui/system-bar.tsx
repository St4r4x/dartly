import { StatusBar } from 'expo-status-bar';

/** Accorde la barre d'état du téléphone au haut de la page : `light` si ce haut est clair. */
export function SystemBar({ light }: { light: boolean; color: string }) {
  return <StatusBar style={light ? 'dark' : 'light'} />;
}
