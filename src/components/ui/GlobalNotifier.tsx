// Se monta una sola vez en el layout raíz; muestra las notificaciones de lib/notify.
import React from 'react';
import { Toast } from '@/components/ui/Toast';
import { useNotifyStore } from '@/lib/notify';

export function GlobalNotifier() {
  const { id, message, type, visible, hide } = useNotifyStore();
  return <Toast key={id} visible={visible} message={message} type={type} onDismiss={hide} duration={4200} testID="global-notifier" />;
}
