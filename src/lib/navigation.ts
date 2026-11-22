// src/lib/navigation.ts
// Utilidades de navegación segura para ObraFlow Mobile con Expo Router.
// Evita la advertencia de desarrollo "The action 'GO_BACK' was not handled by any navigator".

import { router, type Href } from 'expo-router';

/**
 * Navega hacia atrás de forma segura.
 * Si el historial en memoria contiene pantallas previas, hace pop con router.back().
 * Si la pantalla fue abierta directamente por URL, recarga o deep link,
 * redirige a la ruta fallback especificada (por defecto `/(tabs)`).
 */
export function safeBack(fallback: Href = '/(tabs)') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
