// src/app/invitaciones/[token].tsx
// Ruta pública de enlace de invitación (/invitaciones/{token}) generado por el backend.
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { AcceptInvitationView } from '@/features/auth/components/AcceptInvitationView';

export default function InvitacionTokenScreen() {
  const { token } = useLocalSearchParams<{ token?: string | string[] }>();
  const resolvedToken = Array.isArray(token) ? token[0] : token || '';

  return (
    <AcceptInvitationView
      initialToken={resolvedToken}
      testID="invitaciones-token-screen"
    />
  );
}
