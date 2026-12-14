// src/providers/AppProviders.tsx
// Proveedores globales de la aplicación (Tamagui, GestureHandler, CSS web y bootstrap de sesión).
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TamaguiProvider } from 'tamagui';
import { SessionIdleGuard } from '@/features/auth/components/SessionIdleGuard';
import { useAuthStore } from '@/stores/auth-store';
import tamaguiConfig from '@/theme/tamagui';

SplashScreen.preventAutoHideAsync().catch(() => {});

const WEB_GLOBAL_CSS = `
  input, textarea, select, [contenteditable="true"] {
    outline: none !important;
    outline-style: none !important;
    box-shadow: none !important;
    -webkit-tap-highlight-color: transparent !important;
  }
  input:focus, textarea:focus, select:focus, [contenteditable="true"]:focus {
    outline: none !important;
    outline-style: none !important;
    box-shadow: none !important;
  }
  [data-radix-menu-content] {
    background-color: #ffffff !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 12px !important;
    padding: 6px !important;
    box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.15), 0 8px 10px -6px rgba(15, 23, 42, 0.1) !important;
    z-index: 99999 !important;
    min-width: 220px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 2px !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
    animation: radixMenuFadeIn 0.12s ease-out !important;
  }
  @keyframes radixMenuFadeIn {
    from { opacity: 0; transform: scale(0.96); }
    to { opacity: 1; transform: scale(1); }
  }
  [data-radix-collection-item] {
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
    padding: 10px 14px !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    color: #1e293b !important;
    border-radius: 8px !important;
    cursor: pointer !important;
    outline: none !important;
    user-select: none !important;
    transition: background-color 0.12s ease !important;
  }
  [data-radix-collection-item]:hover,
  [data-radix-collection-item][data-highlighted] {
    background-color: #f1f5f9 !important;
    color: #0f172a !important;
  }
  [data-radix-collection-item][data-destructive] {
    color: #dc2626 !important;
  }
  [data-radix-collection-item][data-destructive]:hover,
  [data-radix-collection-item][data-destructive][data-highlighted] {
    background-color: #fee2e2 !important;
    color: #b91c1c !important;
  }
  [data-radix-collection-item][data-disabled] {
    opacity: 0.45 !important;
    cursor: not-allowed !important;
    pointer-events: none !important;
  }
`;

export function AppProviders({ children }: { children: React.ReactNode }) {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const bootstrapSession = useAuthStore((s) => s.bootstrapSession);
  const hasBootstrappedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'obraflow-input-reset';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = WEB_GLOBAL_CSS;
        document.head.appendChild(style);
      }
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    SplashScreen.hideAsync().catch(() => {});
    if (!hasBootstrappedRef.current) {
      hasBootstrappedRef.current = true;
      bootstrapSession().catch(() => {});
    }
  }, [isHydrated, bootstrapSession]);

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
      <GestureHandlerRootView style={styles.root}>
        <SessionIdleGuard>{children}</SessionIdleGuard>
      </GestureHandlerRootView>
    </TamaguiProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
