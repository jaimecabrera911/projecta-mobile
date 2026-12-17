// Selecciona una imagen de la galería y la reduce a <= 512 px (PNG conserva transparencia, < 1 MB).
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

export async function pickLogo(): Promise<{ contentType: string; dataBase64: string } | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
  });
  if (result.canceled || !result.assets?.[0]) return null;

  const out = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 512 } }], {
    compress: 0.9,
    format: ImageManipulator.SaveFormat.PNG,
    base64: true,
  });
  if (!out.base64) throw new Error('No se pudo leer la imagen seleccionada.');
  return { contentType: 'image/png', dataBase64: out.base64 };
}
