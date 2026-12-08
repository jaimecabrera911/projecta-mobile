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
import { apiFetchBlob } from '@/lib/api-client';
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
    uri.startsWith('content:')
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

async function resolveProtectedUri(endpointOrUrl: string): Promise<string> {
  const cached = resolvedUriCache.get(endpointOrUrl);
  if (cached) return cached;

  const existing = inFlightRequests.get(endpointOrUrl);
  if (existing) return existing;

  const promise = (async () => {
    const blob = await apiFetchBlob(endpointOrUrl);
    const localUri =
      Platform.OS === 'web' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(blob)
        : await blobToDataUri(blob);
    resolvedUriCache.set(endpointOrUrl, localUri);
    return localUri;
  })().finally(() => {
    inFlightRequests.delete(endpointOrUrl);
  });

  inFlightRequests.set(endpointOrUrl, promise);
  return promise;
}

export interface AuthenticatedImageProps {
  uri: string;
  requiresAuth?: boolean;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  testID?: string;
}

export function AuthenticatedImage({
  uri,
  requiresAuth = false,
  style,
  resizeMode = 'cover',
  testID,
}: AuthenticatedImageProps) {
  const direct = !requiresAuth || isDirectRenderableUri(uri);
  const cachedUri = direct ? uri : resolvedUriCache.get(uri) ?? null;

  const [asyncState, setAsyncState] = useState<{
    key: string;
    resolvedUri: string | null;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    if (direct || cachedUri) return;
    let active = true;

    resolveProtectedUri(uri)
      .then((next) => {
        if (active) {
          setAsyncState({ key: uri, resolvedUri: next, failed: false });
        }
      })
      .catch(() => {
        if (active) {
          setAsyncState({ key: uri, resolvedUri: null, failed: true });
        }
      });

    return () => {
      active = false;
    };
  }, [uri, direct, cachedUri]);

  const activeAsync = asyncState?.key === uri ? asyncState : null;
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
