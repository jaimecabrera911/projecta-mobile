// Entrega un archivo ya descargado al usuario: descarga directa en web, hoja de compartir en nativo.
import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

export async function deliverBlob(blob: Blob, fileName: string, mimeType?: string): Promise<void> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return;
  }

  const file = new File(Paths.cache, fileName.replace(/[^\w.\-]+/g, '_'));
  if (file.exists) file.delete();
  file.create();
  file.write(new Uint8Array(await blob.arrayBuffer()));
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('No hay una aplicación disponible para abrir este archivo.');
  }
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}
