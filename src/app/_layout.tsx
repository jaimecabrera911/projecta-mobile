// src/app/_layout.tsx
// Raíz de navegación de ObraFlow Mobile (Expo Router).
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TamaguiProvider } from 'tamagui';
import tamaguiConfig from '@/theme/tamagui';
import { Colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useEffect(() => {
    // Esconder splash screen una vez montada la app
    SplashScreen.hideAsync().catch(() => {});

    // Inyectar reset CSS global y estilos de Zeego / Radix Menu en entorno web
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'obraflow-input-reset';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          /* Eliminación de focus rings y bordes negros del navegador */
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

          /* Estilos visuales para Zeego / Radix Context Menu y Dropdown Menu en Web */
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
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
      <GestureHandlerRootView style={styles.container}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="leads/new"
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="leads/[id]/visit"
            options={{
              presentation: 'card',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="expenses/new"
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="budgets/[id]"
            options={{
              presentation: 'card',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="change-orders/new"
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="proposals/[id]"
            options={{
              presentation: 'card',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="portal/[id]"
            options={{
              presentation: 'card',
              headerShown: false,
            }}
          />
        </Stack>
      </GestureHandlerRootView>
    </TamaguiProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
