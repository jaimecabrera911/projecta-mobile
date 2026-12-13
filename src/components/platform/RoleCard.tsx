import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import type { TenantRole } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export function RoleCard({ role, canManage, onEdit, onDelete }: { role: TenantRole; canManage: boolean; onEdit: (role: TenantRole) => void; onDelete: (role: TenantRole) => void }) {
  const canEdit = !role.isSystem;
  const canDelete = !role.isSystem && role.memberCount === 0;
  return <View style={styles.card} testID={`role-card-${role.id}`}>
    <View style={styles.header}><View style={[styles.icon, role.isSystem && styles.systemIcon]}><Ionicons name={role.isSystem ? 'lock-closed-outline' : 'shield-outline'} size={20} color={role.isSystem ? Colors.textSecondary : Colors.primary} /></View><View style={styles.texts}><Text style={styles.name}>{role.name}</Text><Text style={styles.description}>{role.description || `${role.permissions.length} permisos asignados`}</Text></View>{role.isSystem && <Text style={styles.badge}>Sistema</Text>}</View>
    <View style={styles.meta}><Text style={styles.metaText}>{role.permissions.length} permisos</Text><Text style={styles.metaText}>{role.memberCount} miembros</Text></View>
    {canManage && <View style={styles.actions}><Button label="Editar" size="sm" variant="outline" disabled={!canEdit} onPress={() => onEdit(role)} testID={`role-edit-${role.id}`} /><TouchableOpacity disabled={!canDelete} onPress={() => onDelete(role)} style={[styles.delete, !canDelete && styles.disabled]} testID={`role-delete-${role.id}`} accessibilityRole="button" accessibilityLabel={`Eliminar rol ${role.name}`}><Ionicons name="trash-outline" size={20} color={Colors.dangerDark} /></TouchableOpacity></View>}
    {!canDelete && !role.isSystem && <Text style={styles.hint}>Asigna otro rol a sus miembros antes de eliminarlo.</Text>}
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surface, ...Shadows.card },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  icon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.full, backgroundColor: Colors.primaryLight },
  systemIcon: { backgroundColor: Colors.surfaceSubtle },
  texts: { flex: 1 },
  name: { ...Typography.bodyBold, color: Colors.secondary, textTransform: 'capitalize' },
  description: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  badge: { ...Typography.caption, color: Colors.textSecondary, paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle },
  meta: { flexDirection: 'row', gap: Spacing.md },
  metaText: { ...Typography.caption, color: Colors.textMuted },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm },
  delete: { width: 48, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.dangerLight, borderRadius: Radii.md },
  disabled: { opacity: 0.45 },
  hint: { ...Typography.caption, color: Colors.textMuted },
});
