// src/app/index.tsx
// Redirección inicial protegida según estado de autenticación.
import React from 'react';
import { Redirect } from 'expo-router';
import { AuthLoadingView } from '@/features/auth/components/AuthLoadingView';
import { useAuthStore } from '@/stores/auth-store';

export default function Index() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isHydrated) {
    return <AuthLoadingView />;
  }

  return <Redirect href={isAuthenticated ? '/(tabs)' : '/login'} />;
}
