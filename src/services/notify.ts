import { Alert } from 'react-native';

/** Message que le joueur doit voir tout de suite. */
export const notify = (title: string, message: string): void => Alert.alert(title, message);
