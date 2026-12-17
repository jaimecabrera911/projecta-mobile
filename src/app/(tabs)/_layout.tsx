import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { canAccessAdminPanel, useAuthStore } from '@/stores/auth-store';

export default function TabsLayout() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const canSeeAdmin = canAccessAdminPanel(user, activeTenant);

  if (isHydrated && !isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => null}>
          <Tabs.Screen name="index" options={{ title: 'CRM' }} />
          <Tabs.Screen name="designs" options={{ title: 'Diseño' }} />
          <Tabs.Screen name="budgets" options={{ title: 'Presupuestos' }} />
          <Tabs.Screen name="costing" options={{ title: 'Costos' }} />
          <Tabs.Screen name="daily-logs" options={{ title: 'Bitácora' }} />
          <Tabs.Screen name="schedule" options={{ title: 'Cronograma' }} />
          <Tabs.Screen name="timeclock" options={{ title: 'Horas' }} />
          <Tabs.Screen name="platform" options={{ title: 'Admin', href: canSeeAdmin ? undefined : null }} />
    </Tabs>
  );
}
