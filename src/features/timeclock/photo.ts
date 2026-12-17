// Foto de evidencia de la marca: cámara, reducida (RN-006, bien por debajo de 800 KB) y en base64 para el API.
import * as ImageManipulator from 'expo-image-manipulator';
import { captureOrPickPhoto } from '@/lib/image-utils';

export interface MarkPhoto {
  uri: string;
  base64: string;
}

export async function captureMarkPhoto(): Promise<MarkPhoto | null> {
  const uri = await captureOrPickPhoto({ source: 'camera', maxDimension: 1024, quality: 0.6 });
  if (!uri) return null;
  const out = await ImageManipulator.manipulateAsync(uri, [], {
    compress: 1,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  return out.base64 ? { uri: out.uri, base64: out.base64 } : null;
}
