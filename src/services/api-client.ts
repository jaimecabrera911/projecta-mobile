// src/lib/api-client.ts
// Cliente HTTP centralizado para ObraFlow API (/api/v1) con manejo de errores estandarizados y refresh JWT deduplicado.

import { API_BASE_URL } from './api-config';

export { API_BASE_URL };

export interface ApiErrorDetail {
  message: string;
  path?: string;
}

export interface ApiErrorPayload {
  statusCode: number;
  error: string;
  message: string;
  details?: ApiErrorDetail[] | { retryAfter?: number } | Record<string, unknown>;
}

export class ApiError extends Error {
  statusCode: number;
  errorCode: string;
  details?: ApiErrorPayload['details'];

  constructor(payload: ApiErrorPayload) {
    super(payload.message || 'Error en la solicitud al servidor');
    this.name = 'ApiError';
    this.statusCode = payload.statusCode;
    this.errorCode = payload.error || 'UNKNOWN_ERROR';
    this.details = payload.details;
  }
}

export interface TokenAccessor {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  refreshSession: () => Promise<string | null>;
  onUnauthorized: () => void;
}

let tokenAccessor: TokenAccessor | null = null;

export function registerApiTokenAccessor(accessor: TokenAccessor) {
  tokenAccessor = accessor;
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  requiresAuth?: boolean;
  skipRefreshRetry?: boolean;
  overrideAccessToken?: string;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return undefined;
    }
  }
  const text = await response.text();
  return text || undefined;
}

function normalizeApiError(statusCode: number, data: unknown): ApiError {
  if (data && typeof data === 'object') {
    const record = data as Partial<ApiErrorPayload>;
    return new ApiError({
      statusCode: typeof record.statusCode === 'number' ? record.statusCode : statusCode,
      error: typeof record.error === 'string' ? record.error : 'API_ERROR',
      message:
        typeof record.message === 'string'
          ? record.message
          : 'Ocurrió un error al comunicarse con ObraFlow API.',
      details: record.details,
    });
  }

  return new ApiError({
    statusCode,
    error: 'API_ERROR',
    message:
      typeof data === 'string' && data.trim().length > 0
        ? data
        : `Error HTTP ${statusCode} del servidor.`,
  });
}

async function fetchWithAuthRetry(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<Response> {
  const {
    body,
    requiresAuth = false,
    skipRefreshRetry = false,
    overrideAccessToken,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedEndpoint}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    const token = overrideAccessToken ?? tokenAccessor?.getAccessToken() ?? null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
          ? body
          : JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      statusCode: 0,
      error: 'NETWORK_ERROR',
      message: `No se pudo conectar con el servidor (${API_BASE_URL}). Verifica tu conexión o que la API esté activa.`,
    });
  }

  // Manejo automático de expiración de accessToken (401) con refresh token rotativo
  if (
    response.status === 401 &&
    requiresAuth &&
    !skipRefreshRetry &&
    tokenAccessor?.getRefreshToken()
  ) {
    // refreshSession limpia la sesión solo si el backend rechaza el refresh token.
    // Un fallo de red no cierra la sesión: la petición original sigue su curso con el 401.
    const newAccessToken = await tokenAccessor.refreshSession();
    if (newAccessToken) {
      return fetchWithAuthRetry(endpoint, {
        ...options,
        overrideAccessToken: newAccessToken,
        skipRefreshRetry: true,
      });
    }
  }

  return response;
}

export async function apiFetchBlob(endpoint: string): Promise<Blob> {
  const response = await fetchWithAuthRetry(endpoint, {
    method: 'GET',
    requiresAuth: true,
    headers: { Accept: 'image/*,application/octet-stream' },
  });

  if (!response.ok) {
    const parsedData = await parseResponseBody(response);
    const apiErr = normalizeApiError(response.status, parsedData);
    if (response.status === 401 && tokenAccessor) {
      tokenAccessor.onUnauthorized();
    }
    throw apiErr;
  }

  return response.blob();
}

/** Pide un binario (p. ej. PDF) con JWT; admite POST con cuerpo JSON. */
export async function apiRequestBlob(
  endpoint: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; accept?: string } = {},
): Promise<Blob> {
  const response = await fetchWithAuthRetry(endpoint, {
    method: options.method ?? 'GET',
    body: options.body,
    requiresAuth: true,
    headers: { Accept: options.accept ?? 'application/pdf' },
  });

  if (!response.ok) {
    const parsedData = await parseResponseBody(response);
    const apiErr = normalizeApiError(response.status, parsedData);
    if (response.status === 401 && tokenAccessor) {
      tokenAccessor.onUnauthorized();
    }
    throw apiErr;
  }

  return response.blob();
}

// Descarga binarios de rutas públicas (portal del cliente) sin adjuntar el JWT.
export async function apiFetchPublicBlob(endpoint: string): Promise<Blob> {
  const response = await fetchWithAuthRetry(endpoint, {
    method: 'GET',
    requiresAuth: false,
    headers: { Accept: 'image/*,application/octet-stream' },
  });

  if (!response.ok) {
    const parsedData = await parseResponseBody(response);
    throw normalizeApiError(response.status, parsedData);
  }

  return response.blob();
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { requiresAuth = false, skipRefreshRetry = false } = options;
  const response = await fetchWithAuthRetry(endpoint, options);
  const parsedData = await parseResponseBody(response);

  if (!response.ok) {
    const apiErr = normalizeApiError(response.status, parsedData);
    if (
      response.status === 401 &&
      requiresAuth &&
      skipRefreshRetry &&
      tokenAccessor
    ) {
      tokenAccessor.onUnauthorized();
    }
    throw apiErr;
  }

  return parsedData as T;
}
