// src/features/platform/components/TenantRolesSection.tsx
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/services/api-client';
import { Colors } from '@/theme/tokens';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { RolesDataTable } from './RolesDataTable';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function TenantRolesSection({
  admin,
  activeTenantCard,
}: {
  admin: Admin;
  activeTenantCard: React.ReactNode;
}) {
  return (
    <View style={styles.sectionBody} testID="platform-roles-section">
      {activeTenantCard}
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>ROLES</Text>
          <Text style={styles.kpiValue}>{admin.visibleRoles.length}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>PERSONALIZADOS</Text>
          <Text style={[styles.kpiValue, { color: Colors.primaryHover }]}>
            {admin.roles.filter((role) => !role.isSystem).length}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>PERMISOS</Text>
          <Text style={[styles.kpiValue, { color: Colors.infoHover }]}>
            {admin.permissions.reduce((total, group) => total + group.permissions.length, 0)}
          </Text>
        </View>
      </View>

      {admin.usersError ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
          <Text style={styles.errorBoxText}>{admin.usersError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="sm"
            onPress={() => void admin.fetchRoleManagement()}
          />
        </View>
      ) : admin.usersLoading && admin.roles.length === 0 ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Cargando roles y permisos...</Text>
        </View>
      ) : admin.visibleRoles.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="shield-outline" size={38} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>Sin roles disponibles</Text>
          <Text style={styles.emptyDesc}>Crea un rol personalizado para asignar permisos al equipo.</Text>
        </View>
      ) : (
        <RolesDataTable
          roles={admin.visibleRoles}
          canManage={admin.canManageRoles}
          onEdit={(item) => {
            admin.setEditingRole(item);
            admin.setRoleEditorVisible(true);
          }}
          onDuplicate={(item) => {
            // Sin id: el editor lo guarda como rol nuevo.
            admin.setEditingRole({ ...item, id: '', name: `${item.name} (copia)`, isSystem: false });
            admin.setRoleEditorVisible(true);
          }}
          onSetActive={async (item, active) => {
            try {
              await admin.setRoleActive(item.id, active);
              admin.showToast(`Rol ${item.name} ${active ? 'reactivado' : 'desactivado'}`, 'success');
            } catch (err) {
              admin.showToast(err instanceof ApiError ? err.message : 'No se pudo cambiar el estado del rol.', 'danger');
            }
          }}
          onDelete={async (item) => {
            try {
              await admin.deleteRole(item.id);
              admin.showToast(`Rol ${item.name} eliminado`, 'success');
            } catch (err) {
              admin.showToast(err instanceof ApiError ? err.message : 'No se pudo eliminar el rol.', 'danger');
            }
          }}
        />
      )}
    </View>
  );
}
