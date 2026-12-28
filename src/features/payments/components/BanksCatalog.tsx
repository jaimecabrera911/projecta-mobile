// Catálogo de bancos del tenant en tabla, con búsqueda y paginación.
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { FormModal } from '@/components/ui/FormModal';
import { Input } from '@/components/ui/Input';
import { ListLayout } from '@/components/ui/ListLayout';
import { TableRowActionsMenu } from '@/components/ui/TableRowActionsMenu';
import { errorMessage } from '@/lib/error-message';
import { matchesSearch } from '@/lib/search';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { createBank, deleteBank, listBanks, updateBank } from '../api';
import type { Bank } from '../types';

export interface BanksCatalogProps {
  canManage: boolean;
  testID?: string;
  header?: React.ReactNode;
  fill?: boolean;
}

export function BanksCatalog({ canManage, testID = 'banks-catalog', header, fill }: BanksCatalogProps) {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Bank | null>(null);
  const [name, setName] = useState('');
  const [deleting, setDeleting] = useState<Bank | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      listBanks()
        .then(setBanks)
        .catch((err) => setError(errorMessage(err)))
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const found = banks.filter((bank) => matchesSearch(search, bank.name));
  const totalPages = Math.max(1, Math.ceil(found.length / limit));
  const safePage = Math.min(page, totalPages);

  const run = async (action: () => Promise<unknown>) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      setFormOpen(false);
      setDeleting(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openForm = (bank: Bank | null) => {
    setEditing(bank);
    setName(bank?.name ?? '');
    setError(null);
    setFormOpen(true);
  };

  const closeDialogs = () => {
    setFormOpen(false);
    setDeleting(null);
    setError(null);
  };

  const save = () => {
    const clean = name.trim();
    if (clean.length < 2) {
      setError('Escribe al menos 2 caracteres para el nombre del banco.');
      return;
    }
    void run(() => (editing ? updateBank(editing.id, { name: clean, isActive: editing.isActive }) : createBank(clean)));
  };

  const errorText = (id: string) => (error ? <Text style={styles.error} testID={id}>{error}</Text> : null);

  return (
    <ListLayout
      fill={fill}
      header={header}
      testID={testID}
      action={
        <View style={styles.toolbar}>
          <Input
            testID={`${testID}-search`}
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              setPage(1);
            }}
            placeholder="Buscar banco..."
            containerStyle={styles.search}
            leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
          />
          {canManage && (
            <Button
              label="Nuevo banco"
              size="md"
              icon={<Ionicons name="add" size={18} color={Colors.textInverse} />}
              onPress={() => openForm(null)}
              testID={`${testID}-new`}
            />
          )}
        </View>
      }
    >
      {!formOpen && !deleting && errorText(`${testID}-error`)}
      <View style={styles.table} testID={`${testID}-datatable`}>
        <View style={styles.headerRow}>
          <Text style={[styles.header, styles.colName]}>Banco</Text>
          <Text style={[styles.header, styles.colStatus]}>Estado</Text>
          {canManage && <Text style={[styles.header, styles.colActions]}>Acciones</Text>}
        </View>
        {loading && <ActivityIndicator style={styles.empty} color={Colors.primary} />}
        {found.slice((safePage - 1) * limit, safePage * limit).map((bank) => (
          <View key={bank.id} style={styles.row} testID={`${testID}-row-${bank.id}`}>
            <Text style={[styles.name, styles.colName]}>{bank.name}</Text>
            <View style={styles.colStatus}>
              <Badge label={bank.isActive ? 'Activo' : 'Inactivo'} variant={bank.isActive ? 'success' : 'danger'} size="sm" />
            </View>
            {canManage && (
              <View style={styles.colActions}>
                <TableRowActionsMenu
                  accessibilityLabel={`Acciones para ${bank.name}`}
                  testID={`${testID}-actions-${bank.id}`}
                  actions={[
                    { key: 'edit', label: 'Editar', icon: 'create-outline', onPress: () => openForm(bank) },
                    {
                      key: 'active',
                      label: bank.isActive ? 'Desactivar' : 'Activar',
                      icon: bank.isActive ? 'pause-circle-outline' : 'play-circle-outline',
                      onPress: () => void run(() => updateBank(bank.id, { name: bank.name, isActive: !bank.isActive })),
                    },
                    { key: 'delete', label: 'Eliminar', icon: 'trash-outline', destructive: true, onPress: () => setDeleting(bank) },
                  ]}
                />
              </View>
            )}
          </View>
        ))}
        {!loading && found.length === 0 && <Text style={styles.empty}>No hay resultados para tu búsqueda.</Text>}
        <DataTablePaginationFooter
          page={safePage}
          limit={limit}
          total={found.length}
          totalPages={totalPages}
          itemLabelSingular="banco"
          itemLabelPlural="bancos"
          testIDPrefix={testID}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
        />
      </View>

      <FormModal title={editing ? 'Editar banco' : 'Nuevo banco'} visible={formOpen} onClose={closeDialogs} testID={`${testID}-form`}>
        <Input
          label="Nombre del banco"
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (error) setError(null);
          }}
          placeholder="Ej. Banco de Bogotá"
          testID={`${testID}-new-input`}
        />
        {errorText(`${testID}-form-error`)}
        <View style={styles.actions}>
          <Button label="Cancelar" variant="outline" size="md" onPress={closeDialogs} testID={`${testID}-cancel`} />
          <Button label="Guardar banco" size="md" loading={saving} onPress={save} testID={`${testID}-new-submit`} />
        </View>
      </FormModal>

      <FormModal title="Eliminar banco" visible={Boolean(deleting)} onClose={closeDialogs} testID={`${testID}-delete`}>
        <Text style={styles.confirm}>¿Eliminar {deleting?.name}? No se puede si tiene abonos o cuentas asociadas.</Text>
        {errorText(`${testID}-delete-error`)}
        <View style={styles.actions}>
          <Button label="Cancelar" variant="outline" size="md" onPress={closeDialogs} testID={`${testID}-delete-cancel`} />
          <Button label="Eliminar" variant="danger" size="md" loading={saving} onPress={() => deleting && void run(() => deleteBank(deleting.id))} testID={`${testID}-delete-confirm`} />
        </View>
      </FormModal>
    </ListLayout>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  search: { flex: 1, minWidth: 200, marginBottom: 0 },
  table: { backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  headerRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: Spacing.md, backgroundColor: Colors.surfaceSubtle },
  header: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border },
  colName: { flex: 2 },
  colStatus: { flex: 1, alignItems: 'flex-start' },
  colActions: { width: 80, alignItems: 'flex-end' },
  name: { ...Typography.bodyBold, color: Colors.text },
  empty: { ...Typography.body, color: Colors.textMuted, padding: Spacing.lg, textAlign: 'center' },
  error: { ...Typography.caption, color: Colors.danger },
  confirm: { ...Typography.body, color: Colors.text, marginBottom: Spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
});
