// src/app/(tabs)/_layout.tsx
// Barra de navegación inferior principal de ObraFlow (protegida por sesión autenticada).
import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { AppHeader } from '@/components/AppHeader';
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
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'CRM',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'people' : 'people-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="designs"
        options={{
          title: 'Diseño',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'shapes' : 'shapes-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="budgets"
        options={{
          title: 'Presupuestos',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'calculator' : 'calculator-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="costing"
        options={{
          title: 'Costos',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'business' : 'business-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="daily-logs"
        options={{
          title: 'Bitácora',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'camera' : 'camera-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Cronograma',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="platform"
        options={{
          title: 'Admin',
          href: canSeeAdmin ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'shield-checkmark' : 'shield-checkmark-outline'} size={21} color={(color as string) || Colors.primary} />
          ),
        }}
      />
    </Tabs>
  );
}
