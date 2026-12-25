import { File, Paths } from 'expo-file-system';
import { Platform, Share } from 'react-native';

import { createDocument } from '../../modules/document-creator';

/** Laisse choisir où enregistrer un fichier. Renvoie faux si l'utilisateur annule. */
export async function saveFile(name: string, bytes: Uint8Array): Promise<boolean> {
  if (Platform.OS === 'android') {
    const uri = await createDocument(name);
    if (uri === null) return false;
    const file = new File(uri);
    await file.write(bytes);
    // Une sauvegarde annoncée doit exister : on la relit avant de dire que c'est fait.
    if ((await file.bytes()).length !== bytes.length) throw new Error('Fichier incomplet');
    return true;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(bytes);
  return (await Share.share({ url: file.uri })).action === Share.sharedAction;
}

/** Ouvre le sélecteur de fichiers. Renvoie null si l'utilisateur annule. */
export async function pickFile(): Promise<Uint8Array | null> {
  const picked = await File.pickFileAsync();
  return picked.canceled ? null : picked.result.bytes();
}
