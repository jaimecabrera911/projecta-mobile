// src/app/(tabs)/platform.tsx
// Pantalla fina de Administración: orquesta secciones y modales desde @/features/platform.
import React from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import {
  PlatformAdminModals,
  PlatformTenantsSection,
  PlatformUsersSection,
  TenantInvitationsSection,
  TenantMembersSection,
  TenantRolesSection,
  usePlatformAdmin,
} from '@/features/platform';
import { platformAdminStyles as styles } from '@/features/platform/components/platform-admin-styles';
import { Colors } from '@/theme/tokens';

export default function PlatformAdminScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const admin = usePlatformAdmin();

  if (!admin.hasAdminAccess) {
    return (
      <View style={styles.restrictedContainer} testID="platform-restricted-view">
        <View style={styles.restrictedCard}>
          <View style={styles.restrictedIcon}>
            <Ionicons name="shield-outline" size={30} color={Colors.primary} />
          </View>
          <Text style={styles.restrictedTitle}>Acceso Administrativo Requerido</Text>
          <Text style={styles.restrictedDesc}>
            Este módulo requiere privilegios de Super Admin o permisos de administración de miembros e invitaciones.
          </Text>
          <Button
            label="Volver al Panel CRM"
            variant="primary"
            onPress={() => router.replace('/(tabs)')}
            icon={<Ionicons name="arrow-back" size={18} color={Colors.textInverse} />}
            testID="platform-restricted-back-btn"
          />
        </View>
      </View>
    );
  }

  const renderActiveTenantCard = (chipTestID: string) => (
    <View style={styles.activeTenantCard}>
      <View style={styles.activeTenantRow}>
        <View style={styles.activeTenantIcon}>
          <Ionicons name="layers-outline" size={20} color={Colors.infoHover} />
        </View>
        <View style={styles.activeTenantTexts}>
          <Text style={styles.activeTenantLabel}>TENANT ACTIVO PARA GESTIÓN</Text>
          <Text style={styles.activeTenantName}>
            {admin.activeTenant?.name || 'Sin tenant activo'}
          </Text>
        </View>
      </View>

      {admin.memberships.length > 1 && (
        <SelectChip
          options={admin.memberships.map((m) => ({
            value: m.tenantId,
            label: m.tenantName,
          }))}
          selectedValue={admin.activeTenant?.id || ''}
          onSelect={(tenantId) => {
            const target = admin.memberships.find((m) => m.tenantId === tenantId);
            if (tenantId && tenantId !== admin.activeTenant?.id) {
              admin
                .switchTenant(tenantId)
                .then(() => {
                  admin.showToast(`Cambiado a ${target?.tenantName || 'empresa'}`, 'success');
                })
                .catch(() => admin.showToast('No se pudo cambiar de tenant', 'danger'));
            }
          }}
          testID={chipTestID}
        />
      )}
    </View>
  );

  return (
    <View style={styles.screenRoot} testID="platform-admin-screen">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={admin.refreshing}
            onRefresh={admin.handleRefresh}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={styles.innerContainer}>
          <View style={styles.heroHeader}>
            <View style={styles.heroTexts}>
              {admin.isSuperAdmin && (
                <View style={styles.superBadge}>
                  <Ionicons name="shield-checkmark" size={12} color={Colors.primaryHover} />
                  <Text style={styles.superBadgeText}>SUPER ADMIN PLATAFORMA</Text>
                </View>
              )}
              <Text style={styles.pageTitle}>
                {admin.isPlatformContext ? 'Consola de Plataforma' : 'Administración de Empresa'}
              </Text>
              <Text style={styles.pageSubtitle}>
                {admin.isPlatformContext
                  ? 'Gestiona constructoras (tenants), soporte de cuentas y estado global.'
                  : `Equipo, roles personalizados e invitaciones de ${admin.activeTenant?.name || 'la empresa'}.`}
              </Text>
            </View>

            {admin.canRunPrimaryAction && (
              <Button
                label={admin.primaryActionLabel}
                variant="primary"
                size="md"
                onPress={() => {
                  if (admin.effectiveSection === 'tenants' && admin.isSuperAdmin) {
                    admin.setCreateTenantVisible(true);
                  } else if (admin.effectiveSection === 'roles') {
                    admin.setEditingRole(null);
                    admin.setRoleEditorVisible(true);
                  } else {
                    admin.setInviteUserVisible(true);
                  }
                }}
                icon={
                  <Ionicons
                    name={
                      admin.effectiveSection === 'tenants'
                        ? 'business-outline'
                        : admin.effectiveSection === 'invitations'
                          ? 'mail-outline'
                          : admin.effectiveSection === 'roles'
                            ? 'shield-outline'
                            : 'person-add-outline'
                    }
                    size={18}
                    color={Colors.textInverse}
                  />
                }
                testID="platform-primary-action-btn"
              />
            )}
          </View>

          <View style={styles.segmentedBar} testID="platform-section-tabs">
            {admin.isSuperAdmin && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => admin.setSection('tenants')}
                style={[
                  styles.segmentBtn,
                  admin.effectiveSection === 'tenants' && styles.segmentBtnActive,
                ]}
                accessibilityRole="tab"
                testID="platform-tab-tenants"
              >
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={
                    admin.effectiveSection === 'tenants'
                      ? Colors.primaryHover
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    admin.effectiveSection === 'tenants' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Tenants ({admin.tenantsMeta?.total ?? admin.tenants.length})
                </Text>
              </TouchableOpacity>
            )}

            {admin.isSuperAdmin && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => admin.setSection('platformUsers')}
                style={[
                  styles.segmentBtn,
                  admin.effectiveSection === 'platformUsers' && styles.segmentBtnActive,
                ]}
                accessibilityRole="tab"
                testID="platform-tab-platform-users"
              >
                <Ionicons
                  name="person-circle-outline"
                  size={18}
                  color={
                    admin.effectiveSection === 'platformUsers'
                      ? Colors.primaryHover
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    admin.effectiveSection === 'platformUsers' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Soporte Usuarios
                </Text>
              </TouchableOpacity>
            )}

            {!admin.isPlatformContext && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => admin.setSection('users')}
                style={[
                  styles.segmentBtn,
                  admin.effectiveSection === 'users' && styles.segmentBtnActive,
                ]}
                accessibilityRole="tab"
                testID="platform-tab-users"
              >
                <Ionicons
                  name="people-outline"
                  size={18}
                  color={
                    admin.effectiveSection === 'users'
                      ? Colors.primaryHover
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    admin.effectiveSection === 'users' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Usuarios ({admin.members.length})
                </Text>
              </TouchableOpacity>
            )}

            {!admin.isPlatformContext && admin.canViewRoles && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => admin.setSection('roles')}
                style={[
                  styles.segmentBtn,
                  admin.effectiveSection === 'roles' && styles.segmentBtnActive,
                ]}
                accessibilityRole="tab"
                testID="platform-tab-roles"
              >
                <Ionicons
                  name="shield-outline"
                  size={18}
                  color={
                    admin.effectiveSection === 'roles'
                      ? Colors.primaryHover
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    admin.effectiveSection === 'roles' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Roles ({admin.visibleRoles.length})
                </Text>
              </TouchableOpacity>
            )}

            {!admin.isPlatformContext && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => admin.setSection('invitations')}
                style={[
                  styles.segmentBtn,
                  admin.effectiveSection === 'invitations' && styles.segmentBtnActive,
                ]}
                accessibilityRole="tab"
                testID="platform-tab-invitations"
              >
                <Ionicons
                  name="mail-unread-outline"
                  size={18}
                  color={
                    admin.effectiveSection === 'invitations'
                      ? Colors.primaryHover
                      : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    admin.effectiveSection === 'invitations' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Invitaciones ({admin.invitations.length})
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {admin.effectiveSection === 'tenants' && admin.isSuperAdmin ? (
            <PlatformTenantsSection admin={admin} isWide={isWide} />
          ) : admin.effectiveSection === 'platformUsers' && admin.isSuperAdmin ? (
            <PlatformUsersSection admin={admin} isWide={isWide} />
          ) : admin.effectiveSection === 'users' ? (
            <TenantMembersSection
              admin={admin}
              isWide={isWide}
              activeTenantCard={renderActiveTenantCard('platform-user-tenant-chip')}
            />
          ) : admin.effectiveSection === 'roles' ? (
            <TenantRolesSection
              admin={admin}
              isWide={isWide}
              activeTenantCard={renderActiveTenantCard('platform-role-tenant-chip')}
            />
          ) : (
            <TenantInvitationsSection
              admin={admin}
              isWide={isWide}
              activeTenantCard={renderActiveTenantCard('platform-invitation-tenant-chip')}
            />
          )}
        </View>
      </ScrollView>

      <PlatformAdminModals admin={admin} />
    </View>
  );
}
