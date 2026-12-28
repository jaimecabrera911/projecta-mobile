// Adjuntos del acta: fotos, PDF y DOCX.
import * as DocumentPicker from 'expo-document-picker';
import type { FileItem } from '@/components/ui/FileDropzone';
import { compressImage } from '@/lib/compress-image';
import { notify } from '@/lib/notify';

export const MAX_ACT_FILES = 10;
const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const ACT_FILE_HINT = 'JPG, PNG, PDF o DOCX · Máx. 15 MB por archivo';

/** Las imágenes se comprimen (RN-006); los documentos se validan por tipo y tamaño. */
export async function toActFile(uri: string, name: string, mimeType: string, size?: number): Promise<FileItem | null> {
  if (mimeType.startsWith('image/')) {
    return { uri: await compressImage(uri, 1200), name: name.replace(/\.\w+$/, '.jpg'), type: 'image/jpeg' };
  }
  const type = /\.docx$/i.test(name) ? DOCX : mimeType === 'application/pdf' || /\.pdf$/i.test(name) ? 'application/pdf' : '';
  if (!type) {
    notify(`"${name}" no es JPG, PNG, PDF ni DOCX.`, 'warning');
    return null;
  }
  if (size && size > MAX_DOCUMENT_BYTES) {
    notify(`"${name}" supera los 15 MB.`, 'warning');
    return null;
  }
  return { uri, name, type, size };
}

export async function pickActFiles(): Promise<FileItem[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/*', 'application/pdf', DOCX],
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return [];
  const files = await Promise.all(result.assets.map((a) => toActFile(a.uri, a.name, a.mimeType ?? '', a.size)));
  return files.filter((f): f is FileItem => f !== null);
}
