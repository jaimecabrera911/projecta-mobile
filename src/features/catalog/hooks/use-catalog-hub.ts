// src/features/catalog/hooks/use-catalog-hub.ts
// Estado y carga del catálogo unificado: filtros en servidor (tipo, proveedor, disponibilidad, búsqueda)
// y filtro de grupo en cliente para que los chips de grupo no desaparezcan al elegir uno.
import type { CatalogCategory } from '@/stores/catalog-store';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  catalogEntriesApi,
  catalogGroupsApi,
  type CatalogEntry,
  type CatalogGroup,
  type CatalogKind,
  type OfferAvailability,
} from '@/lib/catalog-api';
import { descendantIds } from '../catalog-hub';

export interface CatalogHubFilters {
  kind: CatalogKind | 'all';
  category: CatalogCategory | 'all';
  /** Nodo del árbol de grupos (incluye subgrupos); vacío = todos. */
  groupId: string;
  supplierId: string;
  availability: OfferAvailability | 'all';
  search: string;
}

export const EMPTY_FILTERS: CatalogHubFilters = {
  kind: 'all',
  category: 'all',
  groupId: '',
  supplierId: '',
  availability: 'all',
  search: '',
};

export function useCatalogHub() {
  const [filters, setFilters] = useState<CatalogHubFilters>(EMPTY_FILTERS);
  const [entries, setEntries] = useState<CatalogEntry[]>([]);
  const [groups, setGroups] = useState<CatalogGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { kind, supplierId, availability, search } = filters;

  useEffect(() => {
    let cancelled = false;
    // La búsqueda espera 300 ms para no pedir en cada tecla.
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await catalogEntriesApi.list({
            kind: kind === 'all' ? undefined : kind,
            supplierId: supplierId || undefined,
            availability: availability === 'all' ? undefined : availability,
            search,
          });
          if (cancelled) return;
          setEntries(data);
          // Total del catálogo: se conoce cuando la consulta va sin filtros del servidor.
          if (kind === 'all' && !supplierId && availability === 'all' && !search) setTotal(data.length);
        } catch (err) {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo');
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      },
      search ? 300 : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [kind, supplierId, availability, search, reloadKey]);

  // Los grupos se cargan aparte; un fallo aquí no debe tumbar el listado.
  useEffect(() => {
    let cancelled = false;
    catalogGroupsApi
      .list()
      .then((data) => !cancelled && setGroups(data))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const visible = useMemo(() => {
    const byCategory =
      filters.category === 'all' ? entries : entries.filter((e) => e.category === filters.category);
    if (!filters.groupId) return byCategory;
    const ids = descendantIds(groups, filters.groupId);
    return byCategory.filter((e) => e.groupId && ids.has(e.groupId));
  }, [entries, groups, filters.groupId, filters.category]);

  const patchFilters = useCallback(
    (patch: Partial<CatalogHubFilters>) => setFilters((f) => ({ ...f, ...patch })),
    []
  );
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);
  const hasActiveFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS);

  return {
    filters,
    patchFilters,
    clearFilters,
    hasActiveFilters,
    entries: visible,
    groups,
    total,
    loading,
    error,
    reload,
  };
}
