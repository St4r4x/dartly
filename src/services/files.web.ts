import { isIPhone } from './browser.web';

/** Laisse choisir où enregistrer un fichier. Renvoie faux si l'utilisateur annule. */
export async function saveFile(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const file = new File([bytes], name, { type: 'application/octet-stream' });
  // Installée sur iPhone, l'app ne sait pas télécharger : la feuille de partage propose « Enregistrer dans Fichiers ».
  if (isIPhone() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      throw error;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  // Safari lit le fichier après le clic.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return true;
}

export function pickFile(): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.hidden = true;
    // Hors de la page, Safari peut oublier le champ avant que le fichier soit choisi.
    document.body.append(input);
    const finish = (file: Uint8Array | null) => {
      input.remove();
      resolve(file);
    };
    input.onchange = async () => finish(input.files?.[0] ? new Uint8Array(await input.files[0].arrayBuffer()) : null);
    input.oncancel = () => finish(null);
    input.click();
  });
}
