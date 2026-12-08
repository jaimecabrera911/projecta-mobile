// src/app/invitaciones/[token].tsx
// Ruta pública de enlace de invitación (/invitaciones/{token}) generado por el backend.
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { AcceptInvitationView } from '@/components/auth/AcceptInvitationView';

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
