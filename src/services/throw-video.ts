import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { analyzeThrows } from '@/domain/throw/analyze';
import type { AnalysisResult, Hand } from '@/domain/throw/types';

import { detectPoses } from '../../modules/pose-detector';

export { isPoseDetectorAvailable } from '../../modules/pose-detector';

/** Ouvre la vidéothèque ou l'appareil photo. Renvoie null si l'utilisateur annule. */
export async function pickThrowVideo(source: 'library' | 'camera'): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['videos'],
    // Garde le fichier d'origine : une conversion ferait perdre les images du ralenti.
    preferredAssetRepresentationMode:
      ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
    videoMaxDuration: 15,
  };
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new MediaPermissionError();
    const result = await ImagePicker.launchCameraAsync(options);
    return result.canceled ? null : result.assets[0].uri;
  }
  // iOS exige cet accès pour lire le fichier d'origine. Android ouvre son sélecteur sans permission.
  if (Platform.OS === 'ios') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new MediaPermissionError();
  }
  const result = await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : result.assets[0].uri;
}

/** Accès à l'appareil photo ou à la vidéothèque refusé. */
export class MediaPermissionError extends Error {}

export async function analyzeThrowVideo(
  uri: string,
  hand: Hand,
  onProgress: (progress: number) => void,
): Promise<AnalysisResult> {
  return analyzeThrows(await detectPoses(uri, onProgress), hand);
}
