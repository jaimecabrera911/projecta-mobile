import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { listPaymentsOverview } from '../api';
import type { PaymentsOverviewItem } from '../types';

export function usePaymentsOverview() {
  const [items, setItems] = useState<PaymentsOverviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await listPaymentsOverview();
      if (requestId.current === id) setItems(res.items ?? []);
    } catch (err) {
      if (requestId.current === id) {
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los cobros');
      }
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { items, loading, error, reload };
}
