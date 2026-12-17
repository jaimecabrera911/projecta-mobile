// src/features/designs/utils/open-space-file.ts
// Abre o descarga un archivo del espacio (PDF, Excel, Word, video) respetando el JWT del backend.
import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { apiFetchBlob } from '@/lib/api-client';

const PROTECTED_PREFIXES = ['/designs/', '/crm/'];

export async function openSpaceFile(input: {
  uri: string;
  fileName: string;
  mimeType?: string;
}): Promise<void> {
  const protectedUri = PROTECTED_PREFIXES.some((p) => input.uri.startsWith(p));

  if (Platform.OS === 'web') {
    let url = input.uri;
    if (protectedUri) {
      const blob = await apiFetchBlob(input.uri);
      url = URL.createObjectURL(blob);
    }
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.download = input.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  let localUri = input.uri;
  if (protectedUri) {
    const blob = await apiFetchBlob(input.uri);
    const file = new File(Paths.cache, input.fileName.replace(/[^\w.\-]+/g, '_'));
    if (file.exists) file.delete();
    file.create();
    file.write(new Uint8Array(await blob.arrayBuffer()));
    localUri = file.uri;
  }
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('No hay una aplicación disponible para abrir este archivo.');
  }
  await Sharing.shareAsync(localUri, { mimeType: input.mimeType, dialogTitle: input.fileName });
}
