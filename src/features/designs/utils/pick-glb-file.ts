// src/features/designs/utils/pick-glb-file.ts
// Selector de archivos 3D en formato .glb (hasta 15 MB).
import { Platform } from 'react-native';

export const MAX_GLB_FILE_BYTES = 15 * 1024 * 1024;

export interface PickedGlbFile {
  uri: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export async function pickGlbFile(): Promise<PickedGlbFile | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    throw new Error('La carga de renders .glb está disponible desde la versión web.');
  }

  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.glb,model/gltf-binary';
    input.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      if (!file.name.toLowerCase().endsWith('.glb')) {
        reject(new Error('Solo se permiten renders en formato .glb.'));
        return;
      }
      if (file.size === 0) {
        reject(new Error('El archivo .glb está vacío.'));
        return;
      }
      if (file.size > MAX_GLB_FILE_BYTES) {
        reject(new Error('El render .glb no puede superar 15 MB.'));
        return;
      }
      resolve({
        uri: URL.createObjectURL(file),
        fileName: file.name,
        mimeType: 'model/gltf-binary',
        size: file.size,
      });
    };

    const handleWindowFocus = () => {
      setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          settled = true;
          cleanup();
          resolve(null);
        }
        window.removeEventListener('focus', handleWindowFocus);
      }, 400);
    };
    window.addEventListener('focus', handleWindowFocus);

    document.body.appendChild(input);
    input.click();
  });
}
