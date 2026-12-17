// src/app/invitaciones/index.tsx
// Ruta pública para aceptar una invitación ingresando el enlace o código manualmente.
import React from 'react';
import { AcceptInvitationView } from '@/features/auth/components/AcceptInvitationView';

export default function InvitacionesIndexScreen() {
  return <AcceptInvitationView testID="invitaciones-index-screen" />;
}
