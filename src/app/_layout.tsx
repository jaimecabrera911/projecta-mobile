// src/app/_layout.tsx
// Raíz de navegación de ObraFlow Mobile (Expo Router SDK 58) con protección de dashboard por JWT.
import { NewProjectTeamPrompt } from '@/features/projects/components/NewProjectTeamPrompt';
import { ExpenseQueueSync } from '@/features/costing/offline/ExpenseQueueSync';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { NavigationSidebar } from '@/components/NavigationSidebar';
import { AuthLoadingView, useAuthStore } from '@/features/auth';
import { GlobalNotifier } from '@/components/ui/GlobalNotifier';
import { AppProviders } from '@/providers';
import { Colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const isPublicRoute = ['/login', '/portal', '/cotizar', '/invitaciones'].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
  const hasNavigation = isAuthenticated && !isPublicRoute;

  return (
    <AppProviders>
      <StatusBar style={isHydrated && !isAuthenticated ? 'light' : 'dark'} />
      <GlobalNotifier />
      <ExpenseQueueSync />
      <NewProjectTeamPrompt />
      {!isHydrated ? (
        <AuthLoadingView message="Iniciando ObraFlow..." testID="root-hydration-loading" />
      ) : (
        <View style={styles.navigationContainer}>
          {hasNavigation && width >= 768 && <NavigationSidebar />}
          <View style={styles.content}>
            {hasNavigation && <AppHeader showNavigationMenu={width < 768} />}
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.background },
              }}
            >
              {/* Rutas públicas de autenticación */}
              <Stack.Protected guard={!isAuthenticated} redirectTo="/(tabs)">
                <Stack.Screen name="login" options={{ headerShown: false }} />
              </Stack.Protected>

              {/* Rutas protegidas del Dashboard y Módulos Operativos */}
              <Stack.Protected guard={isAuthenticated} redirectTo="/login">
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="leads/new"
                  options={{
                    presentation: Platform.select({ web: 'transparentModal', default: 'modal' }),
                    animation: Platform.select({ web: 'none', default: undefined }),
                    headerShown: false,
                    contentStyle: { backgroundColor: 'transparent' },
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
                    presentation: Platform.select({ web: 'transparentModal', default: 'modal' }),
                    animation: Platform.select({ web: 'none', default: undefined }),
                    headerShown: false,
                    contentStyle: { backgroundColor: 'transparent' },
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
                    presentation: Platform.select({ web: 'transparentModal', default: 'modal' }),
                    animation: Platform.select({ web: 'none', default: undefined }),
                    headerShown: false,
                    contentStyle: { backgroundColor: 'transparent' },
                  }}
                />
                <Stack.Screen
                  name="proposals/[id]"
                  options={{
                    presentation: 'card',
                    headerShown: false,
                  }}
                />
                <Stack.Screen name="projects/index" options={{ headerShown: false }} />
                <Stack.Screen name="projects/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="designs/index" options={{ headerShown: false }} />
                <Stack.Screen name="designs/catalog" options={{ headerShown: false }} />
                <Stack.Screen name="designs/[id]/index" options={{ headerShown: false }} />
                <Stack.Screen name="designs/[id]/approval" options={{ headerShown: false }} />
                <Stack.Screen name="designs/[id]/space/[spaceId]" options={{ headerShown: false }} />
                <Stack.Screen name="clients/index" options={{ headerShown: false }} />
                <Stack.Screen name="clients/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="payments/index" options={{ headerShown: false }} />
                <Stack.Screen name="payments/[projectId]" options={{ headerShown: false }} />
                <Stack.Screen name="treasury/[section]" options={{ headerShown: false }} />
                <Stack.Screen name="delivery/[projectId]" options={{ headerShown: false }} />
              </Stack.Protected>

              {/* Portal público del cliente sin contraseña (RN-007) */}
              <Stack.Screen name="cotizar/[code]" options={{ headerShown: false }} />
              <Stack.Screen
                name="portal/[token]"
                options={{
                  presentation: 'card',
                  headerShown: false,
                }}
              />

              {/* Rutas públicas para aceptar invitaciones (nuevo usuario o usuario existente) */}
              <Stack.Screen
                name="invitaciones/index"
                options={{
                  presentation: 'card',
                  headerShown: false,
                }}
              />
              <Stack.Screen
                name="invitaciones/[token]"
                options={{
                  presentation: 'card',
                  headerShown: false,
                }}
              />
            </Stack>
          </View>
        </View>
      )}
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  navigationContainer: { flex: 1, flexDirection: 'row' },
  content: { flex: 1, minWidth: 0 },
});
