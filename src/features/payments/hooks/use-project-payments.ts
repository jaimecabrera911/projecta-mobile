import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getProjectPaymentsDetail } from '../api';
import type { PaymentsProjectDetail } from '../types';

export function useProjectPayments(projectId?: string) {
  const [detail, setDetail] = useState<PaymentsProjectDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    if (!projectId) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await getProjectPaymentsDetail(projectId);
      if (requestId.current === id) setDetail(res);
    } catch (err) {
      if (requestId.current === id) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar el detalle de cobros');
      }
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, [projectId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { detail, loading, error, reload };
}
