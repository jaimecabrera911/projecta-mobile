// Selector de medio de pago: solo ofrece los activos de la empresa.
import React, { useEffect, useState } from 'react';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { paymentMethodsApi, type PaymentMethod } from '../api';

interface Props {
  /** Qué identifica la elección: el nombre (cobros y gastos) o el id (proveedor). */
  by?: 'name' | 'id';
  value: string;
  onChange: (value: string, method?: PaymentMethod) => void;
  onLoaded?: (methods: PaymentMethod[]) => void;
  label?: string;
  testID: string;
}

export function PaymentMethodSelect({ by = 'name', value, onChange, onLoaded, label = 'Medio de pago', testID }: Props) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);

  useEffect(() => {
    let alive = true;
    paymentMethodsApi
      .list()
      .then((list) => {
        if (!alive) return;
        setMethods(list);
        onLoaded?.(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // Se carga una vez al abrir el formulario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const options = methods.filter((m) => m.isActive || m[by] === value).map((m) => ({ value: m[by], label: m.name }));

  return (
    <SearchableSelect
      label={label}
      placeholder="Sin especificar"
      options={value ? [{ value: '', label: 'Sin especificar' }, ...options] : options}
      value={value}
      onChange={(next) => onChange(next, methods.find((m) => m[by] === next))}
      testID={testID}
    />
  );
}
