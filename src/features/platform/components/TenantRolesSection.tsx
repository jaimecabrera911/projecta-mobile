// src/features/platform/components/TenantRolesSection.tsx
import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/services/api-client';
import { Colors } from '@/theme/tokens';
import type { usePlatformAdmin } from '../hooks/use-platform-admin';
import { RoleCard } from './RoleCard';
import { platformAdminStyles as styles } from './platform-admin-styles';

type Admin = ReturnType<typeof usePlatformAdmin>;

export function TenantRolesSection({
  admin,
  isWide,
  activeTenantCard,
}: {
  admin: Admin;
  isWide: boolean;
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
        <View style={[styles.gridList, isWide && styles.gridListWide]}>
          {admin.visibleRoles.map((role) => (
            <View key={role.id} style={isWide ? styles.gridItemHalf : styles.gridItemFull}>
              <RoleCard
                role={role}
                canManage={admin.canManageRoles}
                onEdit={(item) => {
                  admin.setEditingRole(item);
                  admin.setRoleEditorVisible(true);
                }}
                onDelete={async (item) => {
                  try {
                    await admin.deleteRole(item.id);
                    admin.showToast(`Rol ${item.name} eliminado`, 'success');
                  } catch (err) {
                    admin.showToast(
                      err instanceof ApiError ? err.message : 'No se pudo eliminar el rol.',
                      'danger'
                    );
                  }
                }}
              />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
