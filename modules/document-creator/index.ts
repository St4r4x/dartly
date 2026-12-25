import { type NativeModule, requireOptionalNativeModule } from 'expo';

declare class DocumentCreatorNativeModule extends NativeModule {
  createDocumentAsync(name: string): Promise<string | null>;
}

/** Android seulement. Absent dans Expo Go. */
const native = requireOptionalNativeModule<DocumentCreatorNativeModule>('DocumentCreator');

/**
 * Laisse choisir où créer un fichier, et renvoie son adresse, ou null si l'utilisateur annule.
 * `expo-intent-launcher` ne suffit pas : il ne renvoie pas l'adresse du fichier créé.
 */
export async function createDocument(name: string): Promise<string | null> {
  if (!native) throw new Error('DocumentCreator native module is not available in this build');
  return native.createDocumentAsync(name);
}
