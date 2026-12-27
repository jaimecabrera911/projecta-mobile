// Buscador de proveedores por razón social o nombre comercial, con alta en el mismo lugar.
import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { SearchableSelect, type SearchableSelectAction } from '@/components/ui/SearchableSelect';
import { useAuthStore } from '@/stores/auth-store';
import { useSupplierStore } from '@/stores/supplier-store';
import { SupplierFormModal } from './SupplierFormModal';

interface Props {
  supplierId: string | null;
  /** Nombre que queda en el gasto, haya o no proveedor registrado. */
  vendor: string;
  onChange: (supplierId: string | null, vendor: string) => void;
  testID: string;
}

export function SupplierSelect({ supplierId, vendor, onChange, testID }: Props) {
  const canView = useAuthStore((s) => s.hasPermission('suppliers.view'));
  const canCreate = useAuthStore((s) => s.hasPermission('suppliers.manage'));
  const { suppliers, fetchSuppliers, createSupplier } = useSupplierStore();
  const [creating, setCreating] = useState<string | null>(null);

  useEffect(() => {
    if (canView) void fetchSuppliers();
  }, [canView, fetchSuppliers]);

  if (!canView) {
    return <Input testID={testID} label="Proveedor" value={vendor} onChangeText={(text) => onChange(null, text)} placeholder="Ej: Ferretería El Punto" />;
  }

  const actions: SearchableSelectAction[] = [
    ...(canCreate
      ? [{ key: 'create', icon: 'add-circle-outline' as const, label: (q: string) => (q ? `Crear proveedor «${q}»` : 'Crear proveedor nuevo'), onPress: (q: string) => setCreating(q) }]
      : []),
    {
      key: 'free',
      icon: 'create-outline' as const,
      label: (q) => (q ? `Usar «${q}» sin registrarlo` : 'Dejar sin proveedor'),
      onPress: (q) => onChange(null, q),
    },
  ];

  return (
    <>
      <SearchableSelect
        testID={testID}
        label="Proveedor"
        placeholder="Buscar por razón social o nombre comercial"
        searchPlaceholder="Razón social, nombre comercial o NIT"
        options={suppliers.map((s) => ({
          value: s.id,
          label: s.name,
          description: [s.tradeName, s.taxId].filter(Boolean).join(' · ') || undefined,
        }))}
        value={supplierId ?? vendor}
        onChange={(id) => onChange(id, suppliers.find((s) => s.id === id)?.name ?? '')}
        actions={actions}
      />
      {creating !== null && (
        <SupplierFormModal
          visible
          quickMode
          initialName={creating}
          canManageFinancials={false}
          onClose={() => setCreating(null)}
          onSubmit={async (payload) => {
            const created = await createSupplier(payload);
            onChange(created.id, created.name);
          }}
        />
      )}
    </>
  );
}
