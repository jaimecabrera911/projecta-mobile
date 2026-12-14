// src/types/assets.d.ts
// Tipos para imágenes importadas desde assets/ (Metro devuelve un identificador numérico de asset).
declare module '*.webp' {
  import type { ImageSource } from 'expo-image';
  const source: ImageSource;
  export default source;
}
