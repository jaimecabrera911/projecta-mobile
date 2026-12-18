// src/hooks/use-pagination.ts
// Paginación en cliente para listas ya cargadas. Vuelve a la página 1 cuando cambia `resetKey`
// (búsqueda, filtros) y ajusta la página si el total se reduce.
import { useCallback, useMemo, useState } from 'react';

export interface UsePaginationResult<T> {
  pageItems: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
}

export function usePagination<T>(
  items: readonly T[],
  { initialLimit = 10, resetKey = '' }: { initialLimit?: number; resetKey?: string } = {}
): UsePaginationResult<T> {
  const [state, setState] = useState({ page: 1, limit: initialLimit, key: resetKey });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / state.limit));
  const requested = state.key === resetKey ? state.page : 1;
  const page = Math.min(Math.max(1, requested), totalPages);

  const pageItems = useMemo(
    () => items.slice((page - 1) * state.limit, page * state.limit),
    [items, page, state.limit]
  );

  const setPage = useCallback(
    (next: number) => setState((s) => ({ ...s, page: next, key: resetKey })),
    [resetKey]
  );
  const setLimit = useCallback(
    (next: number) => setState((s) => ({ ...s, limit: next, page: 1, key: resetKey })),
    [resetKey]
  );

  return { pageItems, page, limit: state.limit, total, totalPages, setPage, setLimit };
}
