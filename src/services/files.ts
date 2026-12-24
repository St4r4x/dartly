import { File, Paths } from 'expo-file-system';
import { ResultCode, startActivityAsync } from 'expo-intent-launcher';
import { Platform, Share } from 'react-native';

/** Laisse choisir où enregistrer un fichier. Renvoie faux si l'utilisateur annule. */
export async function saveFile(name: string, bytes: Uint8Array): Promise<boolean> {
  if (Platform.OS === 'android') {
    const { resultCode, data } = await startActivityAsync('android.intent.action.CREATE_DOCUMENT', {
      category: 'android.intent.category.OPENABLE',
      type: 'application/octet-stream',
      extra: { 'android.intent.extra.TITLE': name },
    });
    if (resultCode !== ResultCode.Success || !data) return false;
    new File(data).write(bytes);
    return true;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(bytes);
  return (await Share.share({ url: file.uri })).action === Share.sharedAction;
}

/** Ouvre le sélecteur de fichiers. Renvoie null si l'utilisateur annule. */
export async function pickFile(): Promise<Uint8Array | null> {
  const picked = await File.pickFileAsync();
  return picked.canceled ? null : picked.result.bytes();
}
