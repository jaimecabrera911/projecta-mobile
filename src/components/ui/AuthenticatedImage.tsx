// src/components/ui/AuthenticatedImage.tsx
// Componente de imagen que descarga binarios protegidos por JWT Bearer (Web, iOS y Android) con caché en memoria.
import React, { useEffect, useState } from 'react';
import {
  Image,
  View,
  ActivityIndicator,
  StyleSheet,
  Platform,
  type ImageStyle,
  type ImageResizeMode,
  type StyleProp,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetchBlob, apiFetchPublicBlob } from '@/lib/api-client';
import { Colors } from '@/theme/tokens';

const resolvedUriCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string>>();

function isDirectRenderableUri(uri: string): boolean {
  return (
    uri.startsWith('data:') ||
    uri.startsWith('blob:') ||
    uri.startsWith('file:') ||
    uri.startsWith('asset:') ||
    uri.startsWith('ph:') ||
    uri.startsWith('content:') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://')
  );
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo el binario de imagen'));
    reader.readAsDataURL(blob);
  });
}

async function resolveProtectedUri(
  endpointOrUrl: string,
  publicAccess: boolean
): Promise<string> {
  const cacheKey = `${publicAccess ? 'public' : 'auth'}:${endpointOrUrl}`;
  const cached = resolvedUriCache.get(cacheKey);
  if (cached) return cached;

  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const blob = publicAccess
      ? await apiFetchPublicBlob(endpointOrUrl)
      : await apiFetchBlob(endpointOrUrl);
    const localUri =
      Platform.OS === 'web' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(blob)
        : await blobToDataUri(blob);
    resolvedUriCache.set(cacheKey, localUri);
    return localUri;
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

export interface AuthenticatedImageProps {
  uri: string;
  requiresAuth?: boolean;
  // Fuerza la descarga del binario sin JWT (rutas públicas del portal del cliente).
  publicAccess?: boolean;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  testID?: string;
}

export function AuthenticatedImage({
  uri,
  requiresAuth = false,
  publicAccess = false,
  style,
  resizeMode = 'cover',
  testID,
}: AuthenticatedImageProps) {
  const cacheKey = `${publicAccess ? 'public' : 'auth'}:${uri}`;
  const shouldFetch = !isDirectRenderableUri(uri) && (publicAccess || requiresAuth);
  const direct = !shouldFetch;
  const cachedUri = direct ? uri : resolvedUriCache.get(cacheKey) ?? null;

  const [asyncState, setAsyncState] = useState<{
    key: string;
    resolvedUri: string | null;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    if (direct || cachedUri) return;
    let active = true;

    resolveProtectedUri(uri, publicAccess)
      .then((next) => {
        if (active) {
          setAsyncState({ key: cacheKey, resolvedUri: next, failed: false });
        }
      })
      .catch(() => {
        if (active) {
          setAsyncState({ key: cacheKey, resolvedUri: null, failed: true });
        }
      });

    return () => {
      active = false;
    };
  }, [uri, direct, cachedUri, publicAccess, cacheKey]);

  const activeAsync = asyncState?.key === cacheKey ? asyncState : null;
  const finalUri = cachedUri ?? activeAsync?.resolvedUri ?? null;
  const failed = !cachedUri && Boolean(activeAsync?.failed);

  if (failed) {
    return (
      <View style={[styles.fallbackBox, style]} testID={testID ? `${testID}-error` : undefined}>
        <Ionicons name="image-outline" size={24} color={Colors.textMuted} />
      </View>
    );
  }

  if (!finalUri) {
    return (
      <View style={[styles.fallbackBox, style]} testID={testID ? `${testID}-loading` : undefined}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: finalUri }}
      style={style}
      resizeMode={resizeMode}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  fallbackBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
  },
});
