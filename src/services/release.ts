import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';

import { newerRelease, type Release } from '@/domain/release';

const LATEST_URL = 'https://api.github.com/repos/St4r4x/dartly/releases/latest';
export const DOWNLOAD_PAGE = 'https://github.com/St4r4x/dartly/releases/latest';
export const APK_URL = `${DOWNLOAD_PAGE}/download/dartly.apk`;
const TIMEOUT_MS = 10_000;
/** Laisse l'installateur d'Android lire le fichier (Intent.FLAG_GRANT_READ_URI_PERMISSION). */
const GRANT_READ = 1;

export const VERSION = Constants.expoConfig?.version;
/** Rempli par la publication (.github/workflows/release.yml). Une version compilée à la main n'en a pas. */
const BUILD = Constants.expoConfig?.android?.versionCode;

/** Cherche une version plus récente. Sans réseau ou sans réponse claire, on n'en parle pas. */
export async function findRelease(): Promise<Release | null> {
  if (Platform.OS !== 'android' || BUILD === undefined) return null;
  try {
    const response = await fetch(LATEST_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return response.ok ? newerRelease(await response.json(), BUILD) : null;
  } catch {
    return null;
  }
}

/**
 * Télécharge la version puis ouvre l'installateur d'Android, qui demande confirmation.
 * Android refuse un fichier qui n'est pas signé avec la même clé que l'app installée.
 */
export async function installRelease({ url }: Release, onProgress: (ratio: number) => void): Promise<void> {
  const apk = new File(Paths.cache, 'dartly.apk');
  if (apk.exists) apk.delete();
  const task = File.createDownloadTask(url, apk, {
    onProgress: ({ bytesWritten, totalBytes }) => totalBytes > 0 && onProgress(bytesWritten / totalBytes),
  });
  await task.downloadAsync();
  await startActivityAsync('android.intent.action.VIEW', {
    data: apk.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: GRANT_READ,
  });
}
