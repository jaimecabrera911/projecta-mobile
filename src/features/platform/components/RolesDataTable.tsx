// Roles de la empresa en tabla, con búsqueda, estado y usuarios asignados.
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TableRowActionsMenu } from '@/components/ui/TableRowActionsMenu';
import { RoleUsersModal } from './RoleUsersModal';
import { visibleModules } from '@/features/platform/role-modules';
import type { TenantRole } from '@/lib/platform-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const typeLabel = (r: TenantRole) => (r.isSystem ? 'Sistema' : 'Personalizado');
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

interface Props {
  roles: TenantRole[];
  canManage: boolean;
  onEdit: (role: TenantRole) => void;
  onDuplicate: (role: TenantRole) => void;
  onDelete: (role: TenantRole) => void;
  onSetActive: (role: TenantRole, active: boolean) => void;
}

export function RolesDataTable({ roles, canManage, onEdit, onDuplicate, onDelete, onSetActive }: Props) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [usersOf, setUsersOf] = useState<TenantRole | null>(null);
  const [deactivating, setDeactivating] = useState<TenantRole | null>(null);
  const query = plain(search.trim());
  const found = roles.filter((r) => plain(`${r.name} ${r.description ?? ''} ${visibleModules(r.permissions).join(' ')}`).includes(query));
  const totalPages = Math.max(1, Math.ceil(found.length / limit));
  const safePage = Math.min(page, totalPages);

  const row = (role: TenantRole) => {
    const inactive = role.active === false;
    // Ver usuarios siempre; los roles del sistema no se editan ni desactivan y un rol con miembros no se elimina.
    const actions = [
      { key: 'users', label: 'Ver usuarios', icon: 'people-outline' as const, onPress: () => setUsersOf(role) },
      ...(canManage && !role.isSystem ? [{ key: 'edit', label: 'Editar', icon: 'create-outline' as const, onPress: () => onEdit(role) }] : []),
      ...(canManage ? [{ key: 'duplicate', label: 'Duplicar', icon: 'copy-outline' as const, onPress: () => onDuplicate(role) }] : []),
      ...(canManage && !role.isSystem
        ? [{ key: 'active', label: inactive ? 'Reactivar' : 'Desactivar', icon: inactive ? ('play-circle-outline' as const) : ('pause-circle-outline' as const), onPress: () => (inactive ? onSetActive(role, true) : setDeactivating(role)) }]
        : []),
      ...(canManage && !role.isSystem && role.memberCount === 0
        ? [{ key: 'delete', label: 'Eliminar', icon: 'trash-outline' as const, destructive: true, onPress: () => onDelete(role) }]
        : []),
    ];
    return (
      <View key={role.id} style={styles.row} testID={`role-row-${role.id}`}>
        <View style={[styles.cell, styles.colRole]}>
          <Text style={[styles.name, role.isSystem && styles.systemName]}>{role.name}</Text>
          {role.description ? <Text style={styles.sub} numberOfLines={2}>{role.description}</Text> : null}
        </View>
        <View style={[styles.cell, styles.colModules]}>
          <Text style={styles.text}>{visibleModules(role.permissions).join(', ') || 'Ninguno'}</Text>
        </View>
        <View style={[styles.cell, styles.colNumber]}>
          <Text style={styles.text}>{role.permissions.length}</Text>
        </View>
        <View style={[styles.cell, styles.colNumber]}>
          <Text style={styles.text}>{role.memberCount}</Text>
        </View>
        <View style={[styles.cell, styles.colType]}>
          <Badge label={typeLabel(role)} variant={role.isSystem ? 'secondary' : 'primary'} size="sm" />
        </View>
        <View style={[styles.cell, styles.colType]}>
          <Badge label={inactive ? 'Inactivo' : 'Activo'} variant={inactive ? 'danger' : 'success'} size="sm" />
        </View>
        <View style={[styles.cell, styles.colActions]}>
          <TableRowActionsMenu actions={actions} accessibilityLabel={`Acciones para el rol ${role.name}`} testID={`role-row-actions-${role.id}`} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.wrap} testID="roles-datatable">
      <View style={styles.toolbar}>
        <Input
          testID="roles-search"
          value={search}
          onChangeText={(text) => {
            setSearch(text);
            setPage(1);
          }}
          placeholder="Buscar rol por nombre, descripción o módulo..."
          containerStyle={styles.search}
          leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
        />
      </View>
      <ScrollView horizontal contentContainerStyle={styles.scroll}>
        <View style={styles.table}>
          <View style={styles.headerRow}>
            {(
              [
                ['Rol', styles.colRole],
                ['Módulos que ve', styles.colModules],
                ['Permisos', styles.colNumber],
                ['Miembros', styles.colNumber],
                ['Tipo', styles.colType],
                ['Estado', styles.colType],
                ['Acciones', styles.colActions],
              ] as const
            ).map(([label, column]) => (
              <View key={label} style={[styles.cell, column]}>
                <Text style={styles.header}>{label}</Text>
              </View>
            ))}
          </View>
          {found.slice((safePage - 1) * limit, safePage * limit).map(row)}
          {found.length === 0 && <Text style={[styles.sub, styles.empty]}>No hay resultados para tu búsqueda.</Text>}
        </View>
      </ScrollView>
      <DataTablePaginationFooter
        page={safePage}
        limit={limit}
        total={found.length}
        totalPages={totalPages}
        itemLabelSingular="rol"
        itemLabelPlural="roles"
        testIDPrefix="roles"
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />
      {usersOf && <RoleUsersModal role={usersOf} onClose={() => setUsersOf(null)} />}
      {deactivating && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setDeactivating(null)}>
          <View style={styles.backdrop}>
            <View style={styles.confirm} testID="role-deactivate-confirm">
              <Text style={styles.name}>Desactivar el rol {deactivating.name}</Text>
              <Text style={styles.text}>
                {deactivating.memberCount === 0
                  ? 'Ningún usuario lo tiene. No se podrá asignar hasta reactivarlo.'
                  : `${deactivating.memberCount} ${deactivating.memberCount === 1 ? 'usuario quedará' : 'usuarios quedarán'} sin acceso a ningún módulo hasta que lo reactives.`}
              </Text>
              <Button
                testID="role-deactivate-accept"
                label="Desactivar"
                variant="danger"
                onPress={() => {
                  onSetActive(deactivating, false);
                  setDeactivating(null);
                }}
              />
              <Button testID="role-deactivate-cancel" label="Cancelar" variant="ghost" onPress={() => setDeactivating(null)} />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  search: { flex: 1, marginBottom: 0 },
  empty: { padding: Spacing.md },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.md, backgroundColor: Colors.backdrop },
  confirm: { width: '100%', maxWidth: 440, padding: Spacing.lg, gap: Spacing.md, borderRadius: Radii.lg, backgroundColor: Colors.surface },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm },
  scroll: { flexGrow: 1 },
  table: { width: '100%', minWidth: 900 },
  headerRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: Spacing.sm, backgroundColor: Colors.surfaceSubtle },
  header: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderTopWidth: 1, borderTopColor: Colors.border },
  cell: { paddingHorizontal: Spacing.xs, justifyContent: 'center', alignItems: 'flex-start' },
  colRole: { flex: 2 },
  colModules: { flex: 2.4 },
  colNumber: { flex: 0.7 },
  colType: { flex: 1 },
  colActions: { flex: 0.6, minWidth: 70 },
  name: { ...Typography.bodyBold, color: Colors.text },
  // Los roles del sistema llegan en minúscula.
  systemName: { textTransform: 'capitalize' },
  text: { ...Typography.caption, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
});
