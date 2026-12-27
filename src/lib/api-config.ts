// src/lib/api-config.ts
// Resolución de la URL base de la API de ObraFlow.
//
// Prioridad:
//   1. EXPO_PUBLIC_API_URL (variable de entorno; gana siempre, por plataforma).
//   2. Anfitrión del servidor de desarrollo de Expo (Expo Go) -> IP LAN del equipo.
//   3. Fallback por plataforma: emulador Android (10.0.2.2), iOS simulator / web (localhost).

import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_API_PORT = '3000';
const DEFAULT_API_PATH = '/api/v1';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function getLanHostFromHostUri(hostUri?: string): string | null {
  if (!hostUri) {
    return null;
  }

  const host = hostUri.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '').split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }

  return host;
}

function resolveDevServerHost(): string | null {
  const expoConfig = Constants.expoConfig;
  const goConfig = Constants.expoGoConfig as { debuggerHost?: string } | null;

  return (
    getLanHostFromHostUri(expoConfig?.hostUri) ?? getLanHostFromHostUri(goConfig?.debuggerHost)
  );
}

function resolveDefaultBaseUrl(): string {
  if (Platform.OS === 'android') {
    // El emulador de Android alcanza al host de la máquina en 10.0.2.2.
    return `http://10.0.2.2:${DEFAULT_API_PORT}${DEFAULT_API_PATH}`;
  }

  return `http://localhost:${DEFAULT_API_PORT}${DEFAULT_API_PATH}`;
}

function resolveApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) {
    return stripTrailingSlash(fromEnv);
  }

  const lanHost = resolveDevServerHost();
  if (lanHost) {
    return `http://${lanHost}:${DEFAULT_API_PORT}${DEFAULT_API_PATH}`;
  }

  return resolveDefaultBaseUrl();
}

export const API_BASE_URL = resolveApiBaseUrl();

/**
 * Base del sitio web público de ObraFlow (formulario de captación).
 * Se usa para construir los enlaces que se comparten con prospectos; nunca es
 * la URL de la API.
 */
export const PUBLIC_WEB_URL = stripTrailingSlash(
  process.env.EXPO_PUBLIC_WEB_URL?.trim() || 'https://obraflow.app'
);

/**
 * Construye el enlace público de cotización de una sucursal.
 * El slug identificaba antes a una sucursal fija; ahora se deriva del código
 * real de la sucursal activa.
 */
export function buildPublicQuoteLink(branchCode?: string | null): string {
  const slug = (branchCode || 'principal')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${PUBLIC_WEB_URL}/cotizar/${slug || 'principal'}`;
}

/** Enlace que abre el cliente para ver y firmar sin contraseña. */
export function buildPortalLink(token: string): string {
  return `${PUBLIC_WEB_URL}/portal/${encodeURIComponent(token)}`;
}

export default API_BASE_URL;
