// Medios de pago de la empresa: crear, editar, desactivar y eliminar.
import { ListLayout } from '@/components/ui/ListLayout';
import { FormModal } from '@/components/ui/FormModal';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { errorMessage } from '@/lib/error-message';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { paymentMethodsApi, type PaymentMethod } from '../api';
import { TreasuryRow } from './TreasuryRow';

export function PaymentMethodsList({ canManage, header, fill }: { canManage: boolean; header?: React.ReactNode; fill?: boolean }) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [bank, setBank] = useState<'yes' | 'no'>('no');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () => paymentMethodsApi.list().then(setMethods).catch((e) => setError(errorMessage(e))),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const reset = () => {
    setFormOpen(false);
    setError(null);
    setEditingId(null);
    setName('');
    setBank('no');
  };

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      done?.();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    if (!name.trim()) {
      setError('Escribe el nombre del medio de pago.');
      return;
    }
    const body = { name: name.trim(), requiresBank: bank === 'yes' };
    void run(() => (editingId ? paymentMethodsApi.update(editingId, body) : paymentMethodsApi.create(body)), reset);
  };

  return (
    <ListLayout
      fill={fill}
      header={header}
      testID={"payment-methods"}
      action={canManage ? (
        <Button label="Nuevo medio de pago" size="md" onPress={() => setFormOpen(true)} testID="payment-method-new" />
      ) : null}
    >
      {methods.map((method) => (
        <TreasuryRow
          key={method.id}
          testID={`payment-method-row-${method.name}`}
          title={method.name}
          subtitle={method.requiresBank ? 'Pide banco y cuenta' : 'Sin banco'}
          active={method.isActive}
          onEdit={canManage ? () => {
            setFormOpen(true);
            setError(null);
            setEditingId(method.id);
            setName(method.name);
            setBank(method.requiresBank ? 'yes' : 'no');
          } : undefined}
          onToggle={canManage ? () => void run(() => paymentMethodsApi.update(method.id, { isActive: !method.isActive })) : undefined}
          onDelete={canManage ? () => void run(() => paymentMethodsApi.remove(method.id)) : undefined}
        />
      ))}
      {error && !formOpen && <Text style={styles.error} testID="payment-methods-error">{error}</Text>}
      <FormModal title={editingId ? 'Editar medio de pago' : 'Nuevo medio de pago'} visible={formOpen} onClose={reset} testID="payment-method-form">
          <Input label="Nombre" value={name} onChangeText={setName} maxLength={60} placeholder="Ej. PSE" testID="payment-method-name" />
          <SelectChip
            label="¿Pide banco y cuenta?"
            options={[{ value: 'yes', label: 'Sí' }, { value: 'no', label: 'No' }]}
            selectedValue={bank}
            onSelect={(v) => setBank(v as 'yes' | 'no')}
            testID="payment-method-bank"
          />
          {error && <Text style={styles.error} testID="payment-method-form-error">{error}</Text>}
          <View style={styles.actions}>
            <Button label="Cancelar" variant="outline" size="md" onPress={reset} testID="payment-method-cancel" />
            <Button label={editingId ? 'Guardar cambios' : 'Guardar medio'} size="md" loading={saving} onPress={save} testID="payment-method-save" />
          </View>
      </FormModal>
    </ListLayout>
  );
}

const styles = StyleSheet.create({
  error: { ...Typography.caption, color: Colors.danger },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
