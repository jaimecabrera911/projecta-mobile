// GPS de mejor esfuerzo: nunca bloquea una marca (sin permiso, sin señal o con demora devuelve vacío).
import * as Location from 'expo-location';

/** Tiempo máximo afinando la posición antes de usar la mejor lectura obtenida. */
const TIMEOUT_MS = 12000;
/** Con este margen (metros) la lectura ya es suficiente para una obra. */
const GOOD_ENOUGH_M = 25;

export interface Coords {
  lat?: number;
  lng?: number;
  /** Margen de error en metros que reporta el dispositivo. No se envía al servidor. */
  accuracy?: number;
  /** El usuario negó el permiso de ubicación (para avisarle que la marca irá sin GPS). */
  denied?: boolean;
}

/** Las primeras lecturas suelen ser aproximadas (antenas o Wi-Fi): se escucha hasta que mejoran. */
function bestPosition(): Promise<Location.LocationObject | null> {
  return new Promise((resolve, reject) => {
    let best: Location.LocationObject | null = null;
    let subscription: Location.LocationSubscription | undefined;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      subscription?.remove();
      resolve(best);
    };
    const timer = setTimeout(finish, TIMEOUT_MS);
    Location.watchPositionAsync({ accuracy: Location.Accuracy.Highest, timeInterval: 500, distanceInterval: 0 }, (position) => {
      const margin = position.coords.accuracy ?? Infinity;
      if (!best || margin <= (best.coords.accuracy ?? Infinity)) best = position;
      if (margin <= GOOD_ENOUGH_M) finish();
    }).then(
      (next) => {
        if (done) next.remove();
        else subscription = next;
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function currentCoords(): Promise<Coords> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { denied: true };
    const pos = await bestPosition();
    if (!pos) return {};
    const { latitude, longitude, accuracy } = pos.coords;
    return { lat: latitude, lng: longitude, ...(accuracy ? { accuracy: Math.round(accuracy) } : {}) };
  } catch {
    return {};
  }
}
