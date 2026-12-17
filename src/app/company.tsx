// src/app/company.tsx
// Pantalla fina: Datos de la empresa (lógica en features/company).
import React from 'react';
import { Redirect } from 'expo-router';
import { CompanyProfileScreen } from '@/features/company/components/CompanyProfileScreen';
import { useAuthStore } from '@/stores/auth-store';

export default function CompanyRoute() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (isHydrated && !isAuthenticated) return <Redirect href="/login" />;
  return <CompanyProfileScreen />;
}
