// RN-006: ninguna imagen sale del dispositivo con más de 800 KB.
import * as ImageManipulator from 'expo-image-manipulator';

export const MAX_IMAGE_BYTES = 800 * 1024;

const STEPS = [
  { scale: 1, quality: 0.7 },
  { scale: 0.85, quality: 0.6 },
  { scale: 0.7, quality: 0.5 },
  { scale: 0.5, quality: 0.4 },
];

/** Comprime en pasos hasta caber en el límite; lanza si no lo logra. */
export async function compressImage(uri: string, maxWidth: number, originalWidth?: number): Promise<string> {
  const base = originalWidth ? Math.min(originalWidth, maxWidth) : maxWidth;
  for (const step of STEPS) {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: Math.round(base * step.scale) } }],
      { compress: step.quality, format: ImageManipulator.SaveFormat.JPEG }
    );
    const blob = await (await fetch(result.uri)).blob();
    if (blob.size <= MAX_IMAGE_BYTES) return result.uri;
  }
  throw new Error('No se pudo reducir la imagen a menos de 800 KB.');
}
