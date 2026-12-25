import { Fragment } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/** Sur le web, Expo Router compte des marges nulles : sans cette mesure, l'app passe sous l'encoche des iPhone. */
export const SafeAreas = process.env.EXPO_OS === 'web' ? SafeAreaProvider : Fragment;
