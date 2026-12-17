// src/hooks/use-location-catalogs.ts
// Hook reutilizable para cargar tipos de documento, departamentos y ciudades reactivas.
import { useEffect, useState } from 'react';
import type { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import { authApi } from '@/lib/auth-api';

export interface UseLocationCatalogsOptions {
  departamentoId: string;
  enabled?: boolean;
}

export function useLocationCatalogs({
  departamentoId,
  enabled = true,
}: UseLocationCatalogsOptions) {
  const [documentTypes, setDocumentTypes] = useState<SearchableSelectOption[]>([]);
  const [departments, setDepartments] = useState<SearchableSelectOption[]>([]);
  const [cities, setCities] = useState<SearchableSelectOption[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    Promise.all([
      authApi.listPublicDocumentTypes().catch(() => []),
      authApi.listPublicDepartments().catch(() => []),
    ]).then(([docs, depts]) => {
      if (!active) return;
      setDocumentTypes(docs.map((d) => ({ value: d.code, label: d.name })));
      setDepartments(depts.map((d) => ({ value: d.id, label: d.name })));
    });

    return () => {
      active = false;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !departamentoId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
      setCities([]);
      return;
    }
    let active = true;
    setLoadingCities(true);
    authApi
      .listPublicCities(departamentoId)
      .then((list) => {
        if (!active) return;
        setCities(list.map((c) => ({ value: c.id, label: c.name })));
      })
      .catch(() => {
        if (active) setCities([]);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, departamentoId]);

  return {
    documentTypes,
    departments,
    cities,
    loadingCities,
  };
}
