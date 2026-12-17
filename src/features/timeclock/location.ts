// GPS de mejor esfuerzo: nunca bloquea una marca (sin permiso, sin señal o con demora devuelve vacío).
import * as Location from 'expo-location';

const TIMEOUT_MS = 8000;

export interface Coords {
  lat?: number;
  lng?: number;
  /** El usuario negó el permiso de ubicación (para avisarle que la marca irá sin GPS). */
  denied?: boolean;
}

export async function currentCoords(): Promise<Coords> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { denied: true };
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
    ]);
    return pos ? { lat: pos.coords.latitude, lng: pos.coords.longitude } : {};
  } catch {
    return {};
  }
}
