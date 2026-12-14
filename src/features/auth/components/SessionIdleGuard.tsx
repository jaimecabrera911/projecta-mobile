// src/features/auth/components/SessionIdleGuard.tsx
// Registra la interacción táctil del usuario y cierra la sesión tras el tiempo de inactividad definido en session-policy.
import React, { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { isSessionIdle } from '@/lib/session-policy';
import { useAuthStore } from '@/stores/auth-store';

const IDLE_CHECK_INTERVAL_MS = 30 * 1000;

export function SessionIdleGuard({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const touchActivity = useAuthStore((s) => s.touchActivity);
  const expireIdleSession = useAuthStore((s) => s.expireIdleSession);

  useEffect(() => {
    if (!isAuthenticated) return;

    const checkIdle = () => {
      const { isAuthenticated: stillAuthenticated, lastActivityAt } = useAuthStore.getState();
      if (stillAuthenticated && isSessionIdle(lastActivityAt)) {
        void expireIdleSession();
      }
    };

    // Al volver a primer plano se verifica de inmediato: el tiempo en segundo plano cuenta como inactividad.
    const interval = setInterval(checkIdle, IDLE_CHECK_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkIdle();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isAuthenticated, expireIdleSession]);

  return (
    <View
      style={styles.root}
      testID="session-idle-guard"
      onStartShouldSetResponderCapture={() => {
        touchActivity();
        // false: no reclama el gesto, así que los controles hijos siguen recibiendo los toques.
        return false;
      }}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
