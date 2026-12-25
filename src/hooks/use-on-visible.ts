import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';

/**
 * Lance `action` chaque fois que l'écran s'affiche, et quand on revient dans l'app sur cet écran.
 * Sans ça, une app laissée ouverte garderait le programme de la semaine d'avant.
 * `action` doit être stable, comme pour `useFocusEffect`.
 */
export function useOnVisible(action: () => unknown) {
  useFocusEffect(
    useCallback(() => {
      void action();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void action();
      });
      return () => subscription.remove();
    }, [action]),
  );
}
