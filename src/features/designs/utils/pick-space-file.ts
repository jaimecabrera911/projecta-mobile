// src/features/designs/utils/pick-space-file.ts
// Selector único de archivos del espacio. Las imágenes se comprimen en cliente (RN-006, < 800 KB).
import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  MAX_SPACE_FILE_BYTES,
  SPACE_FILE_MIME,
  SPACE_FILE_PICKER_TYPES,
  classifySpaceFile,
  fileExtension,
  type SpaceFileKind,
} from './space-files';

export interface PickedSpaceFile {
  uri: string;
  fileName: string;
  mimeType: string;
  kind: SpaceFileKind;
}

export async function pickSpaceFile(): Promise<PickedSpaceFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: SPACE_FILE_PICKER_TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  const fileName = asset.name || `archivo-${Date.now()}`;
  const kind = classifySpaceFile(fileName, asset.mimeType);
  if (!kind) {
    throw new Error('Formato no permitido. Usa PDF, Excel, Word, imagen, video o .glb.');
  }
  if (asset.size === 0) throw new Error('El archivo está vacío.');
  if (asset.size !== undefined && asset.size > MAX_SPACE_FILE_BYTES) {
    throw new Error('El archivo no puede superar 25 MB.');
  }

  if (kind === 'image') {
    const compressed = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: 1600 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
    );
    return {
      uri: compressed.uri,
      fileName: fileName.replace(/\.[^.]+$/, '') + '.jpg',
      mimeType: 'image/jpeg',
      kind,
    };
  }

  return {
    uri: asset.uri,
    fileName,
    mimeType: SPACE_FILE_MIME[fileExtension(fileName)] || asset.mimeType || 'application/octet-stream',
    kind,
  };
}
