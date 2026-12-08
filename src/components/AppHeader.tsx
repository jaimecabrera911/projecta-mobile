// src/components/AppHeader.tsx
// Cabecera global de ObraFlow: selector de proyecto activo, perfil/tenant autenticado, selector RBAC y cierre de sesión.
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { canAccessAdminPanel, useAuthStore } from '@/stores/auth-store';
import { useRoleStore, ROLES_CONFIG, type UserRole } from '@/stores/role-store';
import { useProjectStore } from '@/stores/project-store';

function getInitials(name?: string | null, fallback = 'OF'): string {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppHeader() {
  const { activeRole, roleConfig, setActiveRole } = useRoleStore();
  const { projects, activeProjectId, setActiveProjectId, getActiveProject } = useProjectStore();
  const { user, activeTenant, memberships, switchTenant, logout, hasPermission } = useAuthStore();
  const canViewClients = hasPermission('crm.clients.view');
  const activeProject = getActiveProject();

  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [projectModalVisible, setProjectModalVisible] = useState(false);
  const [switchingTenantId, setSwitchingTenantId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const avatarInitials = user?.name ? getInitials(user.name, roleConfig.avatar) : roleConfig.avatar;

  const handleSwitchTenant = async (tenantId: string) => {
    if (tenantId === activeTenant?.id || switchingTenantId) return;
    setSwitchingTenantId(tenantId);
    try {
      await switchTenant(tenantId);
    } finally {
      setSwitchingTenantId(null);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setRoleModalVisible(false);
      router.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={styles.headerContainer} testID="app-header">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerContent}>
          {/* Logo ObraFlow y Selector de Obra */}
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Ionicons name="construct" size={16} color={Colors.textInverse} />
            </View>
            <View style={styles.brandTexts}>
              <View style={styles.brandTitleRow}>
                <Text style={styles.brandTitle}>ObraFlow</Text>
                {activeTenant?.name ? (
                  <View style={styles.tenantChip}>
                    <Text style={styles.tenantChipText} numberOfLines={1}>
                      {activeTenant.name}
                    </Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => setProjectModalVisible(true)}
                style={styles.projectSelectorBtn}
                accessibilityRole="button"
                accessibilityLabel="Seleccionar obra activa"
                testID="header-project-selector-btn"
              >
                <Text style={styles.projectSelectorText} numberOfLines={1}>
                  {activeProject ? activeProject.name : 'Seleccionar Obra'}
                </Text>
                <Ionicons name="chevron-down" size={13} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Selector de Cuenta / Rol / Sesión */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setRoleModalVisible(true)}
            style={[styles.roleButton, { borderColor: roleConfig.badgeColor }]}
            accessibilityRole="button"
            accessibilityLabel="Abrir menú de sesión y perfil"
            testID="header-account-role-btn"
          >
            <View style={[styles.roleAvatar, { backgroundColor: roleConfig.badgeColor }]}>
              <Text style={styles.roleAvatarText}>{avatarInitials}</Text>
            </View>
            <View style={styles.roleInfo}>
              <Text style={styles.roleLabel}>{roleConfig.badgeText}</Text>
            </View>
            <Ionicons name="chevron-down" size={14} color={roleConfig.badgeColor} />
          </TouchableOpacity>
        </View>

        {/* Banner de protección de margen para personal de campo */}
        {roleConfig.isFieldOnly && (
          <View style={styles.fieldBanner} testID="header-field-mask-banner">
            <Ionicons name="shield-checkmark" size={13} color={Colors.infoHover} />
            <Text style={styles.fieldBannerText}>
              Modo Residente: Precios de venta y márgenes comerciales enmascarados
            </Text>
          </View>
        )}
      </SafeAreaView>

      {/* Modal de Cuenta Autenticada, Tenants y Perfil RBAC */}
      <Modal
        visible={roleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setRoleModalVisible(false)}
            testID="header-account-modal-backdrop"
          />
          <View style={styles.modalSheet} testID="header-account-modal">
            <View style={styles.sheetIndicator} />

            {/* Tarjeta de sesión autenticada */}
            {user && (
              <View style={styles.sessionCard} testID="header-session-summary">
                <View style={styles.sessionTopRow}>
                  <View style={styles.sessionAvatar}>
                    <Text style={styles.sessionAvatarText}>{avatarInitials}</Text>
                  </View>
                  <View style={styles.sessionTexts}>
                    <Text style={styles.sessionName} numberOfLines={1}>
                      {user.name}
                    </Text>
                    <Text style={styles.sessionEmail} numberOfLines={1}>
                      {user.email}
                    </Text>
                  </View>
                  {user.isPlatformAdmin ? (
                    <View style={styles.superAdminBadge} testID="header-superadmin-badge">
                      <Text style={styles.superAdminBadgeText}>SUPER ADMIN</Text>
                    </View>
                  ) : activeTenant ? (
                    <View style={styles.sessionRoleBadge}>
                      <Text style={styles.sessionRoleText}>
                        {activeTenant.role.toUpperCase()}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {activeTenant && (
                  <View style={styles.sessionTenantRow}>
                    <Ionicons name="business-outline" size={14} color={Colors.textSecondary} />
                    <Text style={styles.sessionTenantText} numberOfLines={1}>
                      Empresa activa: {activeTenant.name}
                    </Text>
                  </View>
                )}

                {canAccessAdminPanel(user, activeTenant) && (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      setRoleModalVisible(false);
                      router.push('/(tabs)/platform');
                    }}
                    style={styles.superAdminShortcutBtn}
                    accessibilityRole="button"
                    accessibilityLabel={
                      user.isPlatformAdmin
                        ? 'Ir al panel Super Admin de Tenants, Usuarios e Invitaciones'
                        : 'Ir a administración de Equipo e Invitaciones'
                    }
                    testID="header-superadmin-panel-btn"
                  >
                    <Ionicons name="shield-checkmark-outline" size={16} color={Colors.primaryHover} />
                    <Text style={styles.superAdminShortcutText}>
                      {user.isPlatformAdmin
                        ? 'Panel Super Admin (Tenants e Invitaciones)'
                        : 'Admin: Equipo e Invitaciones'}
                    </Text>
                    <Ionicons name="chevron-forward" size={15} color={Colors.primaryHover} />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    setRoleModalVisible(false);
                    router.push('/invitaciones/index');
                  }}
                  style={styles.acceptInviteShortcutBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Aceptar invitación con código o enlace"
                  testID="header-accept-invitation-btn"
                >
                  <Ionicons name="mail-open-outline" size={16} color={Colors.infoHover} />
                  <Text style={styles.acceptInviteShortcutText}>
                    Unirse a empresa con invitación
                  </Text>
                  <Ionicons name="chevron-forward" size={15} color={Colors.infoHover} />
                </TouchableOpacity>

                {canViewClients && (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      setRoleModalVisible(false);
                      router.push('/clients' as any);
                    }}
                    style={styles.acceptInviteShortcutBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Ir al directorio completo de clientes"
                    testID="header-clients-directory-btn"
                  >
                    <Ionicons name="people-outline" size={16} color={Colors.infoHover} />
                    <Text style={styles.acceptInviteShortcutText}>
                      Directorio de Clientes
                    </Text>
                    <Ionicons name="chevron-forward" size={15} color={Colors.infoHover} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            <ScrollView style={styles.rolesList} showsVerticalScrollIndicator={false}>
              {/* Selector de Tenant si pertenece a más de una empresa */}
              {memberships.length > 1 && (
                <View style={styles.sectionBlock}>
                  <Text style={styles.sectionHeading}>Cambiar Empresa (Tenant)</Text>
                  {memberships.map((m) => {
                    const isCurrent = m.tenantId === activeTenant?.id;
                    const isSwitching = switchingTenantId === m.tenantId;
                    return (
                      <TouchableOpacity
                        key={`${m.tenantId}-${m.roleName}`}
                        activeOpacity={0.8}
                        onPress={() => handleSwitchTenant(m.tenantId)}
                        disabled={Boolean(switchingTenantId)}
                        style={[
                          styles.tenantOptionCard,
                          isCurrent && styles.roleOptionCardSelected,
                        ]}
                        testID={`header-switch-tenant-${m.tenantId}`}
                      >
                        <Ionicons
                          name="business"
                          size={18}
                          color={isCurrent ? Colors.primary : Colors.textSecondary}
                        />
                        <View style={styles.optionContent}>
                          <Text style={styles.optionName}>{m.tenantName}</Text>
                          <Text style={styles.optionDesc}>Rol: {m.roleName}</Text>
                        </View>
                        {isSwitching ? (
                          <ActivityIndicator size="small" color={Colors.primary} />
                        ) : isCurrent ? (
                          <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <Text style={styles.sheetTitle}>Perfil Operativo (RBAC)</Text>
              <Text style={styles.sheetSubtitle}>
                Cambia la vista de permisos para operar en oficina o en obra
              </Text>

              {(Object.keys(ROLES_CONFIG) as UserRole[]).map((rKey) => {
                const conf = ROLES_CONFIG[rKey];
                const isSelected = activeRole === rKey;
                return (
                  <TouchableOpacity
                    key={rKey}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveRole(rKey);
                      setRoleModalVisible(false);
                    }}
                    style={[
                      styles.roleOptionCard,
                      isSelected && styles.roleOptionCardSelected,
                    ]}
                    testID={`header-role-option-${rKey}`}
                  >
                    <View style={[styles.optionAvatar, { backgroundColor: conf.badgeColor }]}>
                      <Text style={styles.optionAvatarText}>{conf.avatar}</Text>
                    </View>
                    <View style={styles.optionContent}>
                      <View style={styles.optionHeader}>
                        <Text style={styles.optionName}>{conf.name}</Text>
                        <View style={[styles.badgePill, { backgroundColor: conf.badgeBg }]}>
                          <Text style={[styles.badgePillText, { color: conf.badgeColor }]}>
                            {conf.badgeText}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.optionDesc}>{conf.description}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Botón de Cerrar Sesión */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleLogout}
              disabled={loggingOut}
              style={styles.logoutBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              testID="header-logout-btn"
            >
              {loggingOut ? (
                <ActivityIndicator size="small" color={Colors.dangerDark} />
              ) : (
                <>
                  <Ionicons name="log-out-outline" size={18} color={Colors.dangerDark} />
                  <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Selector de Proyecto */}
      <Modal
        visible={projectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProjectModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setProjectModalVisible(false)}
            testID="header-project-modal-backdrop"
          />
          <View style={styles.modalSheet} testID="header-project-modal">
            <View style={styles.sheetIndicator} />
            <Text style={styles.sheetTitle}>Seleccionar Obra Activa</Text>
            <Text style={styles.sheetSubtitle}>
              Los gastos, bitácoras y cronogramas se asociarán a este proyecto
            </Text>

            <ScrollView style={styles.rolesList}>
              {projects.map((proj) => {
                const isSelected = proj.id === activeProjectId;
                return (
                  <TouchableOpacity
                    key={proj.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveProjectId(proj.id);
                      setProjectModalVisible(false);
                    }}
                    style={[
                      styles.roleOptionCard,
                      isSelected && styles.roleOptionCardSelected,
                    ]}
                    testID={`header-project-option-${proj.id}`}
                  >
                    <View style={[styles.optionAvatar, { backgroundColor: Colors.secondary }]}>
                      <Ionicons name="business" size={18} color={Colors.textInverse} />
                    </View>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionName}>{proj.name}</Text>
                      <Text style={styles.optionDesc}>{proj.address}</Text>
                      <Text style={styles.optionClient}>Cliente: {proj.client_name}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  safeArea: {
    backgroundColor: Colors.surface,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  brandTexts: {
    flex: 1,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    ...Typography.title,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.secondary,
    lineHeight: 18,
  },
  tenantChip: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: 130,
  },
  tenantChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  projectSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: 210,
    minHeight: 24,
  },
  projectSelectorText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    minHeight: 38,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceSubtle,
  },
  roleAvatar: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleAvatarText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: '700',
  },
  roleInfo: {
    marginRight: 2,
  },
  roleLabel: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  fieldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 5,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#DBEAFE',
  },
  fieldBannerText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
    fontWeight: '600',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    maxHeight: '82%',
    ...Shadows.modal,
  },
  sheetIndicator: {
    width: 40,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sessionCard: {
    backgroundColor: Colors.background,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  sessionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sessionAvatar: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionAvatarText: {
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '800',
  },
  sessionTexts: {
    flex: 1,
  },
  sessionName: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  sessionEmail: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  sessionRoleBadge: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  sessionRoleText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  superAdminBadge: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  superAdminBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  superAdminShortcutBtn: {
    marginTop: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  superAdminShortcutText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
    flex: 1,
  },
  acceptInviteShortcutBtn: {
    marginTop: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  acceptInviteShortcutText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.infoHover,
    flex: 1,
  },
  sessionTenantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sessionTenantText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    flex: 1,
  },
  sectionBlock: {
    marginBottom: Spacing.md,
  },
  sectionHeading: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: Spacing.xs,
  },
  tenantOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.xs,
    gap: Spacing.sm,
    minHeight: 48,
  },
  sheetTitle: {
    ...Typography.headline,
    fontSize: 17,
    color: Colors.secondary,
    marginBottom: 4,
  },
  sheetSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  rolesList: {
    maxHeight: 360,
  },
  roleOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
    minHeight: 56,
  },
  roleOptionCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  optionAvatar: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionAvatarText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 2,
  },
  optionName: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  badgePill: {
    paddingHorizontal: Spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  badgePillText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  optionDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  optionClient: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
    marginTop: 2,
  },
  logoutBtn: {
    marginTop: Spacing.md,
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  logoutBtnText: {
    ...Typography.bodyBold,
    color: Colors.dangerDark,
  },
});
