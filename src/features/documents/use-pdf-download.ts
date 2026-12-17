import { useCallback, useState } from 'react';
import type { ToastType } from '@/components/ui/Toast';

/** Ejecuta una descarga de PDF con estado de carga y mensaje para el Toast (sin alert nativo). */
export function usePdfDownload() {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ visible: boolean; message: string; type: ToastType }>({
    visible: false,
    message: '',
    type: 'success',
  });

  const run = useCallback(async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
      setToast({ visible: true, message: 'PDF generado correctamente', type: 'success' });
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : 'No se pudo generar el PDF';
      setToast({ visible: true, message, type: 'danger' });
    } finally {
      setBusy(false);
    }
  }, []);

  const dismiss = useCallback(() => setToast((t) => ({ ...t, visible: false })), []);

  return { busy, toast, run, dismiss };
}
