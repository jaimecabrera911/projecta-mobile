// src/app/invitaciones/index.tsx
// Ruta pública para aceptar una invitación ingresando el enlace o código manualmente.
import React from 'react';
import { AcceptInvitationView } from '@/components/auth/AcceptInvitationView';

export default function InvitacionesIndexScreen() {
  return <AcceptInvitationView testID="invitaciones-index-screen" />;
}
