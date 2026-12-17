// src/features/designs/utils/space-files.ts
// Clasificación y límites de los archivos de un espacio (planos): imágenes, PDF, Excel, Word, video y GLB.
import type { DesignPhoto } from '@/stores/design-store';

export type SpaceFileKind = 'image' | 'pdf' | 'excel' | 'word' | 'video' | 'model';

export const MAX_SPACE_IMAGE_BYTES = 2 * 1024 * 1024; // tras compresión RN-006 queda < 800 KB
export const MAX_SPACE_FILE_BYTES = 25 * 1024 * 1024;

const EXTENSION_KIND: Record<string, SpaceFileKind> = {
  jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', heic: 'image', heif: 'image',
  pdf: 'pdf',
  xls: 'excel', xlsx: 'excel',
  doc: 'word', docx: 'word',
  mp4: 'video', mov: 'video', webm: 'video',
  glb: 'model',
};

/** Tipos MIME que se piden al selector del sistema (el filtro real es por extensión y por el backend). */
export const SPACE_FILE_PICKER_TYPES = [
  'image/*',
  'video/*',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'model/gltf-binary',
  'application/octet-stream', // .glb en varios sistemas llega como octet-stream
];

export const SPACE_FILE_FORMATS_HINT =
  'PDF, Excel, Word, imágenes, videos (MP4, MOV, WebM) y renders 3D (.glb) — máx. 25 MB';

export function fileExtension(name: string): string {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i + 1).toLowerCase();
}

export function classifySpaceFile(fileName: string, mimeType?: string | null): SpaceFileKind | null {
  const byExt = EXTENSION_KIND[fileExtension(fileName)];
  if (byExt) return byExt;
  if (mimeType?.startsWith('image/')) return 'image';
  if (mimeType?.startsWith('video/')) return 'video';
  return null;
}

export const SPACE_FILE_PHOTO_TYPE: Record<SpaceFileKind, DesignPhoto['type']> = {
  image: 'image',
  pdf: 'document',
  excel: 'document',
  word: 'document',
  video: 'video',
  model: 'render_3d',
};

export const SPACE_FILE_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  glb: 'model/gltf-binary',
};

/** Tipo visual de una tarjeta ya guardada (usa el nombre de archivo si existe; las antiguas son imágenes). */
export function photoKind(photo: Pick<DesignPhoto, 'type' | 'fileName' | 'title'>): SpaceFileKind {
  if (photo.type === 'render_3d') return 'model';
  if (photo.type === 'video') return 'video';
  if (photo.type === 'document') {
    const kind = classifySpaceFile(photo.fileName || photo.title || '');
    return kind === 'excel' || kind === 'word' ? kind : 'pdf';
  }
  return 'image';
}
