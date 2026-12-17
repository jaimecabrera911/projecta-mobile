// src/lib/image-utils.ts
// Captura y compresión automática de fotografías para obras (RN-006: < 800 KB).
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { notify } from '@/lib/notify';

export interface PickPhotoOptions {
  source?: 'camera' | 'library';
  maxDimension?: number;
  quality?: number;
}

export async function captureOrPickPhoto(
  options: PickPhotoOptions = {}
): Promise<string | null> {
  const { source = 'camera', maxDimension = 1200, quality = 0.7 } = options;

  try {
    let result: ImagePicker.ImagePickerResult;

    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        notify('Se requiere permiso para acceder a la cámara en obra.', 'warning');
        return null;
      }
      result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 1,
      });
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        notify('Se requiere permiso para acceder a la galería de fotos.', 'warning');
        return null;
      }
      result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        quality: 1,
      });
    }

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const rawUri = result.assets[0].uri;

    // Compresión automática forzada (RN-006: Garantizar < 800 KB)
    const manipResult = await ImageManipulator.manipulateAsync(
      rawUri,
      [{ resize: { width: maxDimension } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
    );

    return manipResult.uri;
  } catch (error) {
    console.error('Error al capturar o comprimir fotografía:', error);
    return null;
  }
}
