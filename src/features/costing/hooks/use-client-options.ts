import { useEffect, useMemo, useState } from 'react';
import type { SearchableSelectOption } from '@/components/ui/SearchableSelect';
import { crmApi } from '@/lib/crm-api';

/**
 * Clientes activos del CRM como opciones de un dropdown. Si el usuario no puede verlos (403) o falla
 * la carga, `available` es false y la pantalla cae al campo de texto libre.
 * Si `currentName` no está en la lista (p. ej. viene del presupuesto) se agrega como opción propia.
 */
export function useClientOptions(enabled: boolean, currentName: string) {
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    crmApi
      .listClients({ status: 'active', limit: 100 })
      .then((res) => {
        if (!alive) return;
        setClients(res.data.map((c) => ({ id: c.id, name: c.name })));
        setAvailable(true);
      })
      .catch(() => alive && setAvailable(false));
    return () => {
      alive = false;
    };
  }, [enabled]);

  return useMemo(() => {
    const options: SearchableSelectOption[] = clients.map((c) => ({ value: c.id, label: c.name }));
    const name = currentName.trim();
    let selected = options.find((o) => o.label.toLowerCase() === name.toLowerCase())?.value ?? '';
    if (name && !selected) {
      selected = `name:${name}`;
      options.unshift({ value: selected, label: name });
    }
    return { options, selected, available };
  }, [clients, currentName, available]);
}
