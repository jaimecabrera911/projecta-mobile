// Cuentas bancarias de la empresa o de un proveedor: banco, ahorros o corriente y número.
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SelectChip } from '@/components/ui/SelectChip';
import { listBanks } from '@/features/payments/api';
import type { Bank } from '@/features/payments/types';
import { errorMessage } from '@/lib/error-message';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { ACCOUNT_TYPES, accountTitle, bankAccountsApi, type AccountType, type BankAccount } from '../api';
import { TreasuryRow } from './TreasuryRow';

interface Props {
  supplierId?: string;
  canManage: boolean;
  testID: string;
}

export function BankAccountsSection({ supplierId, canManage, testID }: Props) {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bankId, setBankId] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('savings');
  const [accountNumber, setAccountNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () => bankAccountsApi(supplierId).list().then(setAccounts).catch((e) => setError(errorMessage(e))),
    [supplierId],
  );

  useEffect(() => {
    void load();
    if (canManage) listBanks().then(setBanks).catch(() => setError('No se pudieron cargar los bancos.'));
  }, [load, canManage]);

  const reset = () => {
    setEditingId(null);
    setBankId('');
    setAccountType('savings');
    setAccountNumber('');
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
    if (!bankId || !accountNumber.trim()) {
      setError('Elige el banco y escribe el número de cuenta.');
      return;
    }
    const body = { bankId, accountType, accountNumber: accountNumber.trim() };
    const api = bankAccountsApi(supplierId);
    void run(() => (editingId ? api.update(editingId, body) : api.create(body)), reset);
  };

  return (
    <View style={styles.wrap} testID={testID}>
      {accounts.length === 0 && <Text style={styles.empty}>No hay cuentas registradas.</Text>}
      {accounts.map((account) => (
        <TreasuryRow
          key={account.id}
          testID={`${testID}-row-${account.id}`}
          title={accountTitle(account)}
          subtitle={supplierId ? 'Cuenta del proveedor' : 'Cuenta de la empresa'}
          active={account.isActive}
          onEdit={canManage ? () => {
            setEditingId(account.id);
            setBankId(account.bankId);
            setAccountType(account.accountType);
            setAccountNumber(account.accountNumber);
          } : undefined}
          onToggle={canManage ? () => void run(() => bankAccountsApi(supplierId).update(account.id, { isActive: !account.isActive })) : undefined}
          onDelete={canManage ? () => void run(() => bankAccountsApi(supplierId).remove(account.id)) : undefined}
        />
      ))}
      {error && <Text style={styles.error} testID={`${testID}-error`}>{error}</Text>}
      {canManage && (
        <View>
          <Text style={styles.heading}>{editingId ? 'Editar cuenta' : 'Agregar cuenta'}</Text>
          <SearchableSelect
            label="Banco"
            placeholder="Buscar banco"
            options={banks.filter((b) => b.isActive || b.id === bankId).map((b) => ({ value: b.id, label: b.name }))}
            value={bankId}
            onChange={setBankId}
            testID={`${testID}-bank`}
          />
          <SelectChip label="Tipo de cuenta" options={ACCOUNT_TYPES} selectedValue={accountType} onSelect={(v) => setAccountType(v as AccountType)} testID={`${testID}-type`} />
          <Input
            label="Número de cuenta"
            value={accountNumber}
            onChangeText={(t) => setAccountNumber(t.replace(/[^\d\s-]/g, ''))}
            keyboardType="numbers-and-punctuation"
            maxLength={40}
            placeholder="Ej. 123-456789-00"
            testID={`${testID}-number`}
          />
          <View style={styles.actions}>
            {editingId && <Button label="Cancelar" variant="outline" size="md" onPress={reset} testID={`${testID}-cancel`} />}
            <Button label={editingId ? 'Guardar cambios' : 'Agregar cuenta'} size="md" loading={saving} onPress={save} testID={`${testID}-save`} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  heading: { ...Typography.bodyBold, color: Colors.text, marginVertical: Spacing.sm },
  empty: { ...Typography.body, color: Colors.textMuted },
  error: { ...Typography.caption, color: Colors.danger },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
