export async function saveFile(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([bytes]));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
  return true;
}

export function pickFile(): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = async () => resolve(input.files?.[0] ? new Uint8Array(await input.files[0].arrayBuffer()) : null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
