// src/lib/image-utils.ts
// Captura y compresión automática de fotografías para obras (RN-006: < 800 KB).
import * as ImagePicker from 'expo-image-picker';
import { compressImage } from '@/lib/compress-image';
import { notify } from '@/lib/notify';

export interface PickPhotoOptions {
  source?: 'camera' | 'library';
  maxDimension?: number;
}

export async function captureOrPickPhoto(
  options: PickPhotoOptions = {}
): Promise<string | null> {
  const { source = 'camera', maxDimension = 1200 } = options;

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

    const asset = result.assets[0];
    return await compressImage(asset.uri, maxDimension, asset.width);
  } catch (error) {
    console.error('Error al capturar o comprimir fotografía:', error);
    notify('No se pudo procesar la foto. Intenta de nuevo.', 'danger');
    return null;
  }
}
