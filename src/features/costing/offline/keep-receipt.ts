// La foto de la cámara vive en caché; se copia a documentos para que sobreviva hasta sincronizar.
import { Directory, File, Paths } from 'expo-file-system';

export async function keepReceipt(uri: string, id: string, extension = 'jpg'): Promise<string> {
  const folder = new Directory(Paths.document, 'pending-receipts');
  folder.create({ idempotent: true, intermediates: true });
  const target = new File(folder, `${id}.${extension}`);
  await new File(uri).copy(target);
  return target.uri;
}

export function dropReceipt(uri: string): void {
  const file = new File(uri);
  if (file.exists) file.delete();
}
