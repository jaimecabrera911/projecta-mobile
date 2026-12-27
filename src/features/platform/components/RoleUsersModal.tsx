// Usuarios que tienen asignado un rol: tabla con búsqueda y paginación.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { Input } from '@/components/ui/Input';
import { errorMessage } from '@/lib/error-message';
import { platformApi, type TenantMember, type TenantRole } from '@/lib/platform-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function RoleUsersModal({ role, onClose }: { role: TenantRole; onClose: () => void }) {
  const [members, setMembers] = useState<TenantMember[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    platformApi.listMembers({ page: 1, limit: 100 }).then(
      (res) => setMembers(res.data.filter((m) => m.role.id === role.id)),
      (err) => setError(errorMessage(err)),
    );
  }, [role.id]);

  const query = plain(search.trim());
  const found = (members ?? []).filter((m) =>
    plain(`${m.name} ${m.email ?? ''} ${m.numeroDocumento ?? ''} ${m.telefono ?? ''}`).includes(query),
  );
  const totalPages = Math.max(1, Math.ceil(found.length / limit));
  const safePage = Math.min(page, totalPages);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="role-users-modal">
          <Text style={styles.title}>
            Usuarios con el rol {role.name}
            {members ? ` (${members.length})` : ''}
          </Text>
          <Input
            testID="role-users-search"
            value={search}
            onChangeText={(text) => {
              setSearch(text);
              setPage(1);
            }}
            placeholder="Buscar por nombre, correo, documento o celular..."
            containerStyle={styles.search}
            leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
          />
          {error ? <Text style={styles.sub}>{error}</Text> : null}
          {!members && !error ? <ActivityIndicator color={Colors.primary} /> : null}
          {members && (
            <View style={styles.tableWrap} testID="role-users-table">
              <ScrollView horizontal contentContainerStyle={styles.scroll}>
                <View style={styles.table}>
                  <View style={styles.headerRow}>
                    <Text style={[styles.header, styles.colUser]}>Usuario</Text>
                    <Text style={[styles.header, styles.colDoc]}>Documento / Celular</Text>
                    <Text style={[styles.header, styles.colStatus]}>Estado</Text>
                  </View>
                  <ScrollView style={styles.rows}>
                    {found.slice((safePage - 1) * limit, safePage * limit).map((m) => (
                      <View key={m.userId} style={styles.row} testID={`role-user-${m.userId}`}>
                        <View style={styles.colUser}>
                          <Text style={styles.name} numberOfLines={1}>{m.name}</Text>
                          <Text style={styles.sub} numberOfLines={1}>{m.email || 'Sin correo'}</Text>
                        </View>
                        <View style={styles.colDoc}>
                          <Text style={styles.sub}>{[m.tipoDocumento, m.numeroDocumento].filter(Boolean).join(' ') || '—'}</Text>
                          {m.telefono ? <Text style={styles.sub}>{m.telefono}</Text> : null}
                        </View>
                        <View style={styles.colStatus}>
                          <Badge size="sm" label={m.activo === false ? 'Inactivo' : 'Activo'} variant={m.activo === false ? 'danger' : 'success'} />
                        </View>
                      </View>
                    ))}
                    {found.length === 0 && (
                      <Text style={[styles.sub, styles.empty]}>
                        {members.length === 0 ? 'Nadie tiene este rol todavía.' : 'No hay resultados para tu búsqueda.'}
                      </Text>
                    )}
                  </ScrollView>
                </View>
              </ScrollView>
              <DataTablePaginationFooter
                page={safePage}
                limit={limit}
                total={found.length}
                totalPages={totalPages}
                itemLabelSingular="usuario"
                itemLabelPlural="usuarios"
                testIDPrefix="role-users"
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setLimit(next);
                  setPage(1);
                }}
              />
            </View>
          )}
          <Button testID="role-users-close" label="Cerrar" variant="outline" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.md, backgroundColor: Colors.backdrop },
  sheet: { width: '100%', maxWidth: 760, maxHeight: '90%', padding: Spacing.lg, gap: Spacing.md, borderRadius: Radii.lg, backgroundColor: Colors.surface },
  title: { ...Typography.title, color: Colors.secondary },
  search: { marginBottom: 0 },
  tableWrap: { flexShrink: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, overflow: 'hidden' },
  scroll: { flexGrow: 1 },
  table: { width: '100%', minWidth: 520 },
  headerRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: Spacing.md, gap: Spacing.sm, backgroundColor: Colors.surfaceSubtle },
  header: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase' },
  rows: { maxHeight: 360 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: Spacing.md, gap: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  colUser: { flex: 2 },
  colDoc: { flex: 1.3 },
  colStatus: { flex: 0.7, alignItems: 'flex-start' },
  name: { ...Typography.bodyBold, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  empty: { padding: Spacing.md },
});
