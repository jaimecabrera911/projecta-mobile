// Notificaciones globales no bloqueantes: sustituyen a alert()/Alert.alert (regla del proyecto: sin diálogos nativos).
import { create } from 'zustand';
import type { ToastType } from '@/components/ui/Toast';

interface NotifyState {
  id: number;
  message: string;
  type: ToastType;
  visible: boolean;
  show: (message: string, type?: ToastType) => void;
  hide: () => void;
}

export const useNotifyStore = create<NotifyState>((set) => ({
  id: 0,
  message: '',
  type: 'info',
  visible: false,
  show: (message, type = 'info') => set((s) => ({ id: s.id + 1, message, type, visible: true })),
  hide: () => set({ visible: false }),
}));

/** `notify('Guardado', 'success')`. Úsalo en vez de alert(). */
export const notify = (message: string, type: ToastType = 'info') => useNotifyStore.getState().show(message, type);
