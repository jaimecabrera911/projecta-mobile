// Adjuntos de un gasto: el primero es el comprobante (RN-003); el resto son soportes adicionales.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { apiFetchBlob } from '@/lib/api-client';
import { compressImage } from '@/lib/compress-image';
import { notify } from '@/lib/notify';
import { costingApi } from './api';

export const MAX_ATTACHMENTS = 10;

export interface Attachment {
  /** Ruta protegida del servidor (`/crm/...`) o archivo local pendiente de subir. */
  uri: string;
  name: string;
  type: string;
}

export const isRemote = (a: Attachment) => a.uri.startsWith('/');
export const isPdf = (a: Attachment) => a.type === 'application/pdf';

export const photoAttachment = (uri: string): Attachment => ({ uri, name: `foto-${Date.now()}.jpg`, type: 'image/jpeg' });

export async function pickFiles(): Promise<Attachment[]> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], multiple: true, copyToCacheDirectory: true });
  if (result.canceled) return [];
  return Promise.all(
    result.assets.map(async (asset) => {
      // RN-006: las imágenes se comprimen aunque lleguen como archivo.
      if (asset.mimeType?.startsWith('image/')) {
        return { uri: await compressImage(asset.uri, 1200), name: asset.name.replace(/\.\w+$/, '.jpg'), type: 'image/jpeg' };
      }
      return { uri: asset.uri, name: asset.name, type: 'application/pdf' };
    }),
  );
}

/** Sube lo que aún es local y devuelve las rutas en el mismo orden. */
export async function uploadAttachments(projectId: string, items: Attachment[]): Promise<string[]> {
  const urls: string[] = [];
  for (const item of items) {
    if (isRemote(item)) urls.push(item.uri);
    else urls.push((await costingApi.uploadExpenseReceipt(projectId, { uri: item.uri, fileName: item.name, mimeType: item.type })).url);
  }
  return urls;
}

const toBytes = (blob: Blob) =>
  new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(Uint8Array.from(atob(String(reader.result).split(',')[1] ?? ''), (c) => c.charCodeAt(0)));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Abre un adjunto que no se puede mostrar como imagen (PDF). */
export async function openFile(item: Attachment): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      const blob = isRemote(item) ? await apiFetchBlob(item.uri) : await (await fetch(item.uri)).blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }
    let uri = item.uri;
    if (isRemote(item)) {
      const file = new File(Paths.cache, item.name.replace(/[^\w.-]+/g, '_'));
      file.create({ overwrite: true });
      file.write(await toBytes(await apiFetchBlob(item.uri)));
      uri = file.uri;
    }
    await Sharing.shareAsync(uri, { mimeType: item.type });
  } catch {
    notify('No se pudo abrir el archivo.', 'danger');
  }
}
