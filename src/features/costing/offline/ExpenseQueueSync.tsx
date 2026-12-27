// Envía los gastos pendientes al iniciar sesión, al volver a la app y cada minuto mientras haya cola.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '@/stores/auth-store';
import { useExpenseQueue } from './expense-queue';

const RETRY_MS = 60_000;

export function useExpenseOwner(): string | null {
  return useAuthStore((s) => (s.isAuthenticated && s.user && s.activeTenant ? `${s.activeTenant.id}:${s.user.id}` : null));
}

export function ExpenseQueueSync() {
  const owner = useExpenseOwner();
  const pending = useExpenseQueue((s) => s.items.filter((i) => i.owner === owner && !i.rejected).length);
  const flush = useExpenseQueue((s) => s.flush);

  useEffect(() => {
    if (!owner || pending === 0) return;
    const run = () => void flush(owner);
    run();
    const timer = setInterval(run, RETRY_MS);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [owner, pending, flush]);

  return null;
}
