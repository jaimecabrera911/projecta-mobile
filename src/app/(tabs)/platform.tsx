// src/app/(tabs)/platform.tsx
// Módulo Admin: gestión de tenants (Super Admin), usuarios/miembros e invitaciones (/platform/tenants, /members, /roles).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ChangeMemberRoleModal } from '@/components/platform/ChangeMemberRoleModal';
import { ConfirmPlatformActionModal } from '@/components/platform/ConfirmPlatformActionModal';
import { CreateTenantModal } from '@/components/platform/CreateTenantModal';
import { CreateTenantUserModal } from '@/components/platform/CreateTenantUserModal';
import {
  InvitationCard,
  isInvitationExpiringSoon,
} from '@/components/platform/InvitationCard';
import { InviteUserModal } from '@/components/platform/InviteUserModal';
import { MemberCard } from '@/components/platform/MemberCard';
import { TenantCard } from '@/components/platform/TenantCard';
import { TenantDetailModal } from '@/components/platform/TenantDetailModal';
import { TenantUserDetailModal } from '@/components/platform/TenantUserDetailModal';
import { RoleCard } from '@/components/platform/RoleCard';
import { RoleEditorModal } from '@/components/platform/RoleEditorModal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Toast, type ToastType } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api-client';
import type {
  PendingInvitation,
  PlatformTenant,
  TenantMember,
  TenantRole,
  TenantStatus,
} from '@/lib/platform-api';
import { canAccessAdminPanel, isPlatformSuperAdminContext, useAuthStore } from '@/stores/auth-store';
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

type AdminSection = 'tenants' | 'platformUsers' | 'users' | 'invitations' | 'roles';
type TenantFilter = 'all' | TenantStatus;

type PendingConfirm =
  | { type: 'suspend'; tenant: PlatformTenant }
  | { type: 'reactivate'; tenant: PlatformTenant }
  | { type: 'toggle-member-status'; member: TenantMember }
  | { type: 'remove-member'; member: TenantMember }
  | { type: 'cancel-invitation'; invitation: PendingInvitation };

export default function PlatformAdminScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  const { user, activeTenant, memberships, switchTenant, hasPermission } = useAuthStore();
  const {
    tenants,
    tenantsMeta,
    tenantsLoading,
    tenantsError,
    members,
    invitations,
    roles,
    permissions,
    usersLoading,
    usersError,
    fetchTenants,
    suspendTenant,
    reactivateTenant,
    fetchTenantUsers,
    cancelInvitation,
    removeMember,
    getMemberProfile,
    updateMemberProfile,
    updateMemberStatus,
    sendMemberPasswordReset,
    fetchRoleManagement,
    createRole,
    updateRole,
    deleteRole,
    platformUsers,
    platformUsersLoading,
    platformUsersError,
    fetchPlatformUsers,
    unlockPlatformUser,
    getTenantOverview,
    resendOwnerInvitation,
    deleteTenant,
  } = usePlatformStore();

  const isSuperAdmin = Boolean(user?.isPlatformAdmin);
  const isPlatformContext = isPlatformSuperAdminContext(user, activeTenant);
  const hasAdminAccess = canAccessAdminPanel(user, activeTenant);
  const canViewMembers = isSuperAdmin || hasPermission('members.view');
  const canInvite = isSuperAdmin || hasPermission('members.invite');
  const canUpdateRole = isSuperAdmin || hasPermission('members.update_role');
  const canRemoveMember = isSuperAdmin || hasPermission('members.remove');
  const canViewRoles = isSuperAdmin || hasPermission('roles.view') || hasPermission('roles.manage');
  const canManageRoles = isSuperAdmin || hasPermission('roles.manage');
  const visibleRoles = useMemo(
    () => (isSuperAdmin ? roles : roles.filter((role) => !role.isSystem)),
    [isSuperAdmin, roles]
  );

  const [platformTenantFilter, setPlatformTenantFilter] = useState<string>('all');
  const [draftPlatformTenantFilter, setDraftPlatformTenantFilter] = useState<string>('all');
  const [userSuggestionsOpen, setUserSuggestionsOpen] = useState(false);
  const [collapsedTenantGroups, setCollapsedTenantGroups] = useState<Record<string, boolean>>({});

  const groupedPlatformUsers = useMemo(() => {
    const groups = new Map<
      string,
      { tenantId: string; tenantName: string; items: Array<{ user: (typeof platformUsers)[number]; roleName: string }> }
    >();

    for (const pu of platformUsers) {
      for (const m of pu.memberships) {
        const existing = groups.get(m.tenantId) ?? {
          tenantId: m.tenantId,
          tenantName: m.tenantName,
          items: [],
        };
        existing.items.push({ user: pu, roleName: m.roleName });
        groups.set(m.tenantId, existing);
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.tenantName.localeCompare(b.tenantName, 'es')
    );
  }, [platformUsers]);

  const filteredPlatformUserGroups = useMemo(
    () =>
      platformTenantFilter === 'all'
        ? groupedPlatformUsers
        : groupedPlatformUsers.filter((g) => g.tenantId === platformTenantFilter),
    [groupedPlatformUsers, platformTenantFilter]
  );

  const [section, setSection] = useState<AdminSection>(isSuperAdmin ? 'tenants' : 'users');
  const [tenantFilter, setTenantFilter] = useState<TenantFilter>('all');
  const [tenantSearch, setTenantSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [invitationSearch, setInvitationSearch] = useState('');
  const [invitationRoleFilter, setInvitationRoleFilter] = useState<string>('all');

  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [platformUserSearch, setPlatformUserSearch] = useState('');
  const [appliedPlatformUserSearch, setAppliedPlatformUserSearch] = useState('');
  const [unlockingUserId, setUnlockingUserId] = useState<string | null>(null);
  const [createTenantVisible, setCreateTenantVisible] = useState(false);
  const [createUserVisible, setCreateUserVisible] = useState(false);
  const [inviteUserVisible, setInviteUserVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<TenantMember | null>(null);
  const [detailMember, setDetailMember] = useState<TenantMember | null>(null);
  const [editingRole, setEditingRole] = useState<TenantRole | null>(null);
  const [roleEditorVisible, setRoleEditorVisible] = useState(false);
  const [roleEditorLoading, setRoleEditorLoading] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<ToastType>('success');

  const effectiveSection: AdminSection =
    !isSuperAdmin && (section === 'tenants' || section === 'platformUsers')
      ? 'users'
      : isPlatformContext &&
          section !== 'tenants' &&
          section !== 'platformUsers'
        ? 'tenants'
        : section;

  const showToast = useCallback((msg: string, type: ToastType = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
  }, []);

  const loadTenantsData = useCallback(async () => {
    if (!isSuperAdmin) return;
    await fetchTenants({
      status: tenantFilter === 'all' ? undefined : tenantFilter,
      search: tenantSearch,
    });
  }, [isSuperAdmin, fetchTenants, tenantFilter, tenantSearch]);

  const loadUsersData = useCallback(async () => {
    if (!hasAdminAccess) return;
    await fetchTenantUsers({
      search: memberSearch,
      canViewMembers,
    });
  }, [hasAdminAccess, fetchTenantUsers, memberSearch, canViewMembers]);

  useEffect(() => {
    if (!hasAdminAccess) return;
    if (effectiveSection === 'tenants' && isSuperAdmin) {
      loadTenantsData();
    } else if (effectiveSection === 'platformUsers' && isSuperAdmin) {
      void fetchPlatformUsers({ search: appliedPlatformUserSearch });
    } else if (effectiveSection === 'roles') {
      void fetchRoleManagement();
    } else {
      loadUsersData();
    }
  }, [hasAdminAccess, isSuperAdmin, effectiveSection, loadTenantsData, loadUsersData, fetchRoleManagement, fetchPlatformUsers, appliedPlatformUserSearch]);

  const platformTenantOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tenants) map.set(t.id, t.name);
    for (const g of groupedPlatformUsers) map.set(g.tenantId, g.tenantName);
    return [
      { value: 'all', label: 'Todas las empresas' },
      ...Array.from(map.entries())
        .sort((a, b) => a[1].localeCompare(b[1], 'es'))
        .map(([value, label]) => ({ value, label })),
    ];
  }, [tenants, groupedPlatformUsers]);

  const platformUserSuggestions = useMemo(() => {
    const q = platformUserSearch.trim().toLowerCase();
    if (!q) return [];
    return platformUsers
      .filter(
        (u) =>
          u.memberships.length > 0 &&
          (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [platformUsers, platformUserSearch]);

  const handleSearchPlatformUsers = useCallback(() => {
    setUserSuggestionsOpen(false);
    setPlatformTenantFilter(draftPlatformTenantFilter);
    setAppliedPlatformUserSearch(platformUserSearch);
    void fetchPlatformUsers({ search: platformUserSearch });
  }, [draftPlatformTenantFilter, platformUserSearch, fetchPlatformUsers]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (effectiveSection === 'tenants' && isSuperAdmin) {
        await loadTenantsData();
      } else if (effectiveSection === 'platformUsers' && isSuperAdmin) {
        await fetchPlatformUsers({ search: appliedPlatformUserSearch });
      } else if (effectiveSection === 'roles') {
        await fetchRoleManagement();
      } else {
        await loadUsersData();
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleEnterTenant = async (tenant: PlatformTenant) => {
    try {
      await switchTenant(tenant.id);
      showToast(`Sesión cambiada a "${tenant.name}"`, 'success');
      setSection('users');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'No se pudo cambiar de empresa.',
        'danger'
      );
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    setConfirmLoading(true);
    try {
      if (pendingConfirm.type === 'suspend') {
        await suspendTenant(pendingConfirm.tenant.id);
        showToast(`Tenant "${pendingConfirm.tenant.name}" suspendido`, 'warning');
      } else if (pendingConfirm.type === 'reactivate') {
        await reactivateTenant(pendingConfirm.tenant.id);
        showToast(`Tenant "${pendingConfirm.tenant.name}" reactivado`, 'success');
      } else if (pendingConfirm.type === 'toggle-member-status') {
        const nextActivo = pendingConfirm.member.activo === false;
        await updateMemberStatus(pendingConfirm.member.userId, nextActivo);
        showToast(
          nextActivo
            ? `Usuario "${pendingConfirm.member.name}" reactivado`
            : `Usuario "${pendingConfirm.member.name}" desactivado`,
          nextActivo ? 'success' : 'warning'
        );
      } else if (pendingConfirm.type === 'remove-member') {
        await removeMember(pendingConfirm.member.userId);
        showToast(`Usuario "${pendingConfirm.member.name}" eliminado del tenant`, 'info');
      } else if (pendingConfirm.type === 'cancel-invitation') {
        await cancelInvitation(pendingConfirm.invitation.id);
        showToast(`Invitación para ${pendingConfirm.invitation.email} cancelada`, 'info');
      }
      setPendingConfirm(null);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'No se pudo completar la acción.',
        'danger'
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const invitationRoleOptions = useMemo(() => {
    const names = Array.from(new Set(invitations.map((inv) => inv.role.name))).sort();
    return [
      { value: 'all', label: `Todos (${invitations.length})` },
      ...names.map((name) => ({
        value: name,
        label: name,
      })),
    ];
  }, [invitations]);

  const filteredInvitations = useMemo(() => {
    const q = invitationSearch.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (invitationRoleFilter !== 'all' && inv.role.name !== invitationRoleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inv.email.toLowerCase().includes(q) ||
        inv.role.name.toLowerCase().includes(q) ||
        (inv.invitedBy?.name || '').toLowerCase().includes(q) ||
        (inv.invitedBy?.email || '').toLowerCase().includes(q)
      );
    });
  }, [invitations, invitationSearch, invitationRoleFilter]);

  const expiringSoonCount = useMemo(
    () => invitations.filter((inv) => isInvitationExpiringSoon(inv.expiresAt)).length,
    [invitations]
  );

  const assignableRolesCount = useMemo(
    () =>
      roles.filter((r) => {
        const lower = r.name.toLowerCase();
        return lower !== 'owner' && lower !== 'member';
      }).length,
    [roles]
  );

  if (!hasAdminAccess) {
    return (
      <View style={styles.restrictedContainer} testID="platform-restricted-view">
        <View style={styles.restrictedCard}>
          <View style={styles.restrictedIcon}>
            <Ionicons name="shield-outline" size={30} color={Colors.primary} />
          </View>
          <Text style={styles.restrictedTitle}>Acceso Administrativo Requerido</Text>
          <Text style={styles.restrictedDesc}>
            Este módulo requiere privilegios de Super Admin o permisos de administración de miembros
            e invitaciones (`members.view` / `members.invite`) en el tenant activo.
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

  const activeCount = tenants.filter((t) => t.status === 'active').length;
  const suspendedCount = tenants.filter((t) => t.status === 'suspended').length;
  const membershipTenantIds = new Set(memberships.map((m) => m.tenantId));

  const confirmModalCopy = (() => {
    if (!pendingConfirm) {
      return { title: '', description: '', confirmLabel: '', destructive: false };
    }
    switch (pendingConfirm.type) {
      case 'suspend':
        return {
          title: 'Suspender Tenant',
          description: `¿Deseas suspender a "${pendingConfirm.tenant.name}"? Sus usuarios no podrán iniciar sesión ni operar hasta reactivarlo.`,
          confirmLabel: 'Suspender',
          destructive: true,
        };
      case 'reactivate':
        return {
          title: 'Reactivar Tenant',
          description: `¿Reactivar el acceso completo para "${pendingConfirm.tenant.name}"?`,
          confirmLabel: 'Reactivar',
          destructive: false,
        };
      case 'toggle-member-status': {
        const willActivate = pendingConfirm.member.activo === false;
        return {
          title: willActivate ? 'Reactivar Usuario' : 'Desactivar Usuario',
          description: willActivate
            ? `¿Deseas reactivar el acceso de ${pendingConfirm.member.name}?`
            : `¿Desactivar a ${pendingConfirm.member.name}? No podrá iniciar sesión hasta que lo reactives.`,
          confirmLabel: willActivate ? 'Reactivar' : 'Desactivar',
          destructive: !willActivate,
        };
      }
      case 'remove-member':
        return {
          title: 'Remover Usuario del Tenant',
          description: `¿Quitar la membresía de ${pendingConfirm.member.name} (${pendingConfirm.member.email}) en ${activeTenant?.name || 'este tenant'}?`,
          confirmLabel: 'Remover',
          destructive: true,
        };
      case 'cancel-invitation':
        return {
          title: 'Cancelar Invitación',
          description: `¿Anular la invitación enviada a ${pendingConfirm.invitation.email}? El enlace dejará de ser válido.`,
          confirmLabel: 'Anular',
          destructive: true,
        };
    }
  })();

  const primaryActionLabel =
    effectiveSection === 'tenants'
      ? 'Nuevo Tenant'
      : effectiveSection === 'invitations'
      ? 'Nueva Invitación'
      : effectiveSection === 'roles'
      ? 'Nuevo rol'
      : 'Invitar Usuario';

  const showPrimaryAction =
    (effectiveSection === 'tenants' && isSuperAdmin) ||
    (effectiveSection === 'roles' && canManageRoles) ||
    (effectiveSection !== 'tenants' &&
      effectiveSection !== 'platformUsers' &&
      effectiveSection !== 'roles' &&
      canInvite);

  const renderActiveTenantCard = (chipTestID: string) => (
    <View style={styles.activeTenantCard}>
      <View style={styles.activeTenantRow}>
        <View style={styles.activeTenantIcon}>
          <Ionicons name="layers-outline" size={20} color={Colors.infoHover} />
        </View>
        <View style={styles.activeTenantTexts}>
          <Text style={styles.activeTenantLabel}>TENANT ACTIVO PARA GESTIÓN</Text>
          <Text style={styles.activeTenantName}>
            {activeTenant?.name || 'Sin tenant activo'}
          </Text>
        </View>
      </View>

      {memberships.length > 1 && (
        <SelectChip
          options={memberships.map((m) => ({
            value: m.tenantId,
            label: m.tenantName,
          }))}
          selectedValue={activeTenant?.id || ''}
          onSelect={(tenantId) => {
            const target = memberships.find((m) => m.tenantId === tenantId);
            if (tenantId && tenantId !== activeTenant?.id) {
              switchTenant(tenantId)
                .then(() => {
                  showToast(`Cambiado a ${target?.tenantName || 'empresa'}`, 'success');
                  loadUsersData();
                })
                .catch(() => showToast('No se pudo cambiar de tenant', 'danger'));
            }
          }}
          containerStyle={styles.chipsRow}
          testID={chipTestID}
        />
      )}
    </View>
  );

  return (
    <View style={styles.screenRoot} testID="platform-admin-screen">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContainer}>
          {/* Encabezado del módulo */}
          <View style={styles.heroHeader}>
            <View style={styles.heroTexts}>
              <View style={styles.superBadge}>
                <Ionicons name="shield-checkmark" size={13} color={Colors.primary} />
                <Text style={styles.superBadgeText}>
                  {isSuperAdmin ? 'SUPER ADMIN PLATAFORMA' : 'ADMINISTRACIÓN DE EMPRESA'}
                </Text>
              </View>
              <Text style={styles.pageTitle}>
                {isSuperAdmin ? 'Tenants, Usuarios e Invitaciones' : 'Equipo e Invitaciones'}
              </Text>
              <Text style={styles.pageSubtitle}>
                {isSuperAdmin
                  ? 'Crea empresas constructoras, controla su estado operativo y gestiona miembros e invitaciones por rol.'
                  : 'Administra los miembros activos de tu empresa, actualiza roles y gestiona las invitaciones pendientes.'}
              </Text>
            </View>

            {showPrimaryAction && (
              <Button
                label={primaryActionLabel}
                variant="primary"
                size="md"
                onPress={() => {
                  if (effectiveSection === 'tenants' && isSuperAdmin) {
                    setCreateTenantVisible(true);
                  } else if (effectiveSection === 'roles') {
                    setEditingRole(null);
                    setRoleEditorVisible(true);
                  } else {
                    setInviteUserVisible(true);
                  }
                }}
                icon={
                  <Ionicons
                    name={
                      effectiveSection === 'tenants'
                        ? 'business-outline'
                        :                       effectiveSection === 'invitations'
                        ? 'mail-outline'
                        : effectiveSection === 'roles'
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

          {/* Selector de Submódulo: Tenants (Super Admin) / Usuarios / Invitaciones */}
          <View style={styles.segmentedBar} testID="platform-section-tabs">
            {isSuperAdmin && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSection('tenants')}
                style={[styles.segmentBtn, effectiveSection === 'tenants' && styles.segmentBtnActive]}
                accessibilityRole="button"
                testID="platform-tab-tenants"
              >
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={effectiveSection === 'tenants' ? Colors.primaryHover : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveSection === 'tenants' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Tenants ({tenantsMeta?.total ?? tenants.length})
                </Text>
              </TouchableOpacity>
            )}

            {isSuperAdmin && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSection('platformUsers')}
                style={[styles.segmentBtn, effectiveSection === 'platformUsers' && styles.segmentBtnActive]}
                accessibilityRole="button"
                testID="platform-tab-platform-users"
              >
                <Ionicons
                  name="person-circle-outline"
                  size={18}
                  color={effectiveSection === 'platformUsers' ? Colors.primaryHover : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveSection === 'platformUsers' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Soporte Usuarios
                </Text>
              </TouchableOpacity>
            )}

            {!isPlatformContext && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSection('users')}
                style={[styles.segmentBtn, effectiveSection === 'users' && styles.segmentBtnActive]}
                accessibilityRole="button"
                testID="platform-tab-users"
              >
                <Ionicons
                  name="people-outline"
                  size={18}
                  color={effectiveSection === 'users' ? Colors.primaryHover : Colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveSection === 'users' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Usuarios ({members.length})
                </Text>
              </TouchableOpacity>
            )}

            {!isPlatformContext && canViewRoles && <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setSection('roles')}
              style={[styles.segmentBtn, effectiveSection === 'roles' && styles.segmentBtnActive]}
              accessibilityRole="button"
              testID="platform-tab-roles"
            >
              <Ionicons name="shield-outline" size={18} color={effectiveSection === 'roles' ? Colors.primaryHover : Colors.textSecondary} />
              <Text style={[styles.segmentText, effectiveSection === 'roles' && styles.segmentTextActive]} numberOfLines={1}>Roles ({visibleRoles.length})</Text>
            </TouchableOpacity>}

            {!isPlatformContext && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSection('invitations')}
                style={[
                  styles.segmentBtn,
                  effectiveSection === 'invitations' && styles.segmentBtnActive,
                ]}
                accessibilityRole="button"
                testID="platform-tab-invitations"
              >
                <Ionicons
                  name="mail-unread-outline"
                  size={18}
                  color={
                    effectiveSection === 'invitations' ? Colors.primaryHover : Colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveSection === 'invitations' && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  Invitaciones ({invitations.length})
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* SECCIÓN 1: GESTIÓN DE TENANTS (SUPER ADMIN) */}
          {effectiveSection === 'tenants' && isSuperAdmin ? (
            <View style={styles.sectionBody} testID="platform-tenants-section">
              {/* KPIs compactos */}
              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>TOTAL TENANTS</Text>
                  <Text style={styles.kpiValue}>{tenantsMeta?.total ?? tenants.length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>ACTIVOS</Text>
                  <Text style={[styles.kpiValue, { color: Colors.successDark }]}>
                    {activeCount}
                  </Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>SUSPENDIDOS</Text>
                  <Text style={[styles.kpiValue, { color: Colors.dangerDark }]}>
                    {suspendedCount}
                  </Text>
                </View>
              </View>

              {/* Buscador y Filtros */}
              <View style={styles.filterToolbar}>
                <Input
                  value={tenantSearch}
                  onChangeText={setTenantSearch}
                  placeholder="Buscar empresa por nombre..."
                  containerStyle={styles.searchInputContainer}
                  leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                  rightAccessory={
                    tenantSearch.length > 0 ? (
                      <TouchableOpacity
                        onPress={() => setTenantSearch('')}
                        style={styles.clearBtn}
                        testID="platform-tenant-search-clear"
                      >
                        <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                      </TouchableOpacity>
                    ) : undefined
                  }
                  testID="platform-tenant-search-input"
                />

                <SelectChip<TenantFilter>
                  options={[
                    { value: 'all', label: 'Todos' },
                    { value: 'active', label: 'Activos' },
                    { value: 'suspended', label: 'Suspendidos' },
                  ]}
                  selectedValue={tenantFilter}
                  onSelect={setTenantFilter}
                  containerStyle={styles.chipsRow}
                  testID="platform-filter"
                />
              </View>

              {tenantsError ? (
                <View style={styles.errorBox} testID="platform-tenants-error">
                  <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
                  <Text style={styles.errorBoxText}>{tenantsError}</Text>
                  <Button
                    label="Reintentar"
                    variant="outline"
                    size="sm"
                    onPress={loadTenantsData}
                    testID="platform-tenants-retry-btn"
                  />
                </View>
              ) : tenantsLoading && tenants.length === 0 ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Cargando tenants de la plataforma...</Text>
                </View>
              ) : tenants.length === 0 ? (
                <View style={styles.emptyBox} testID="platform-tenants-empty">
                  <Ionicons name="business-outline" size={38} color={Colors.textLight} />
                  <Text style={styles.emptyTitle}>Sin tenants registrados</Text>
                  <Text style={styles.emptyDesc}>
                    Crea el primer tenant asistido para provisionar su sucursal Casa Matriz y su
                    invitación de propietario.
                  </Text>
                </View>
              ) : (
                <View style={[styles.gridList, isWide && styles.gridListWide]}>
                  {tenants.map((tenant) => (
                    <View
                      key={tenant.id}
                      style={isWide ? styles.gridItemHalf : styles.gridItemFull}
                    >
                      <TenantCard
                        tenant={tenant}
                        isCurrentActiveTenant={tenant.id === activeTenant?.id}
                        canEnterTenant={membershipTenantIds.has(tenant.id)}
                        onEnterTenant={handleEnterTenant}
                        onPressDetail={(t) => setSelectedTenantId(t.id)}
                        onToggleStatus={(t) =>
                          setPendingConfirm({
                            type: t.status === 'active' ? 'suspend' : 'reactivate',
                            tenant: t,
                          })
                        }
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : effectiveSection === 'platformUsers' && isSuperAdmin ? (
            <View style={styles.sectionBody} testID="platform-global-users-section">
              <View
                style={[
                  styles.filterToolbar,
                  isWide && { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
                  { zIndex: 40 },
                ]}
              >
                <View style={[{ zIndex: 30 }, isWide ? { flex: 1 } : { width: '100%' }]}>
                  <SearchableSelect
                    label="Empresa (Tenant)"
                    options={platformTenantOptions}
                    value={draftPlatformTenantFilter}
                    placeholder="Buscar empresa..."
                    onChange={(val) => {
                      setDraftPlatformTenantFilter(val);
                      setUserSuggestionsOpen(false);
                    }}
                    testID="platform-users-tenant-autocomplete"
                  />
                </View>

                <View
                  style={[
                    { position: 'relative', zIndex: 20 },
                    isWide ? { flex: 1.4 } : { width: '100%' },
                  ]}
                >
                  <Input
                    label="Usuario"
                    value={platformUserSearch}
                    onFocus={() => setUserSuggestionsOpen(true)}
                    onChangeText={(text) => {
                      setPlatformUserSearch(text);
                      setUserSuggestionsOpen(true);
                    }}
                    onSubmitEditing={handleSearchPlatformUsers}
                    placeholder="Nombre o correo..."
                    containerStyle={{ marginBottom: isWide ? Spacing.md * 2 : 0 }}
                    leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                    rightAccessory={
                      platformUserSearch.length > 0 ? (
                        <TouchableOpacity
                          onPress={() => {
                            setPlatformUserSearch('');
                            setAppliedPlatformUserSearch('');
                            setUserSuggestionsOpen(false);
                            void fetchPlatformUsers({ search: '' });
                          }}
                          style={styles.clearBtn}
                        >
                          <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                        </TouchableOpacity>
                      ) : undefined
                    }
                    testID="platform-users-user-autocomplete"
                  />
                  {userSuggestionsOpen && platformUserSuggestions.length > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        top: isWide ? 72 : 76,
                        left: 0,
                        right: 0,
                        zIndex: 50,
                        backgroundColor: Colors.surface,
                        borderWidth: 1,
                        borderColor: Colors.border,
                        borderRadius: Radii.md,
                        maxHeight: 220,
                        ...Shadows.modal,
                      }}
                    >
                      <ScrollView keyboardShouldPersistTaps="handled">
                        {platformUserSuggestions.map((s) => (
                          <TouchableOpacity
                            key={s.id}
                            onPress={() => {
                              setPlatformUserSearch(s.email);
                              setUserSuggestionsOpen(false);
                            }}
                            style={{
                              paddingHorizontal: Spacing.sm,
                              paddingVertical: Spacing.sm,
                              borderBottomWidth: 1,
                              borderBottomColor: Colors.border,
                            }}
                          >
                            <Text style={styles.activeTenantName}>{s.name}</Text>
                            <Text style={styles.activeTenantLabel}>{s.email}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>

                <View style={[{ zIndex: 1 }, isWide ? { marginBottom: Spacing.md * 2 } : { width: '100%' }]}>
                  <Button
                    label="Buscar"
                    variant="primary"
                    onPress={handleSearchPlatformUsers}
                    testID="platform-users-search-btn"
                  />
                </View>
              </View>

              {platformUsersError ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
                  <Text style={styles.errorBoxText}>{platformUsersError}</Text>
                  <Button
                    label="Reintentar"
                    variant="outline"
                    size="sm"
                    onPress={() => void fetchPlatformUsers({ search: platformUserSearch })}
                  />
                </View>
              ) : platformUsersLoading && platformUsers.length === 0 ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Cargando usuarios de plataforma...</Text>
                </View>
              ) : filteredPlatformUserGroups.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="person-outline" size={38} color={Colors.textLight} />
                  <Text style={styles.emptyTitle}>Sin usuarios</Text>
                  <Text style={styles.emptyDesc}>No hay usuarios que coincidan con los filtros.</Text>
                </View>
              ) : (
                <View style={styles.sectionBody}>
                  {filteredPlatformUserGroups.map((group) => {
                    const isCollapsed = Boolean(collapsedTenantGroups[group.tenantId]);
                    return (
                      <View key={group.tenantId} style={styles.sectionBody}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() =>
                            setCollapsedTenantGroups((prev) => ({
                              ...prev,
                              [group.tenantId]: !prev[group.tenantId],
                            }))
                          }
                          style={styles.activeTenantCard}
                          accessibilityRole="button"
                          accessibilityState={{ expanded: !isCollapsed }}
                        >
                          <View style={styles.activeTenantRow}>
                            <Ionicons name="business-outline" size={16} color={Colors.secondary} />
                            <Text style={[styles.activeTenantName, { flex: 1 }]}>
                              {group.tenantName} ({group.items.length})
                            </Text>
                            <Ionicons
                              name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                              size={18}
                              color={Colors.textSecondary}
                            />
                          </View>
                        </TouchableOpacity>
                        {!isCollapsed && (
                          <View style={[styles.gridList, isWide && styles.gridListWide]}>
                            {group.items.map(({ user: pu, roleName }) => {
                              const isLocked = Boolean(
                                (pu.lockedUntil && new Date(pu.lockedUntil) > new Date()) ||
                                  pu.failedLoginAttempts >= 5
                              );
                              return (
                                <View
                                  key={`${group.tenantId}-${pu.id}`}
                                  style={isWide ? styles.gridItemHalf : styles.gridItemFull}
                                >
                                  <View style={styles.activeTenantCard}>
                                    <View style={styles.activeTenantRow}>
                                      <View style={styles.activeTenantIcon}>
                                        <Ionicons name="person" size={18} color={Colors.secondary} />
                                      </View>
                                      <View style={styles.activeTenantTexts}>
                                        <Text style={styles.activeTenantName}>
                                          {pu.name}
                                          {pu.isPlatformAdmin ? ' · SUPER ADMIN' : ''}
                                        </Text>
                                        <Text style={styles.activeTenantLabel}>{pu.email}</Text>
                                      </View>
                                    </View>
                                    <Text style={styles.activeTenantLabel}>
                                      Rol: {roleName.toUpperCase()} ·{' '}
                                      {pu.emailVerifiedAt ? 'Email verificado' : 'Email sin verificar'}
                                      {isLocked ? ' · CUENTA BLOQUEADA' : ''}
                                    </Text>
                                    {isLocked && (
                                      <Button
                                        label="Desbloquear cuenta"
                                        size="sm"
                                        variant="outline"
                                        loading={unlockingUserId === pu.id}
                                        onPress={async () => {
                                          setUnlockingUserId(pu.id);
                                          try {
                                            await unlockPlatformUser(pu.id);
                                            showToast(`Usuario ${pu.email} desbloqueado`, 'success');
                                          } catch (err) {
                                            showToast(
                                              err instanceof ApiError ? err.message : 'No se pudo desbloquear.',
                                              'danger'
                                            );
                                          } finally {
                                            setUnlockingUserId(null);
                                          }
                                        }}
                                      />
                                    )}
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          ) : effectiveSection === 'users' ? (
            /* SECCIÓN 2: GESTIÓN DE USUARIOS Y MIEMBROS DEL TENANT ACTIVO */
            <View style={styles.sectionBody} testID="platform-users-section">
              {renderActiveTenantCard('platform-user-tenant-chip')}

              {canInvite && (
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm }}>
                  <Button
                    label="Crear Usuario"
                    variant="outline"
                    icon={<Ionicons name="person-add-outline" size={18} color={Colors.primary} />}
                    onPress={() => setCreateUserVisible(true)}
                    testID="platform-create-tenant-user-btn"
                  />
                </View>
              )}

              <Input
                value={memberSearch}
                onChangeText={setMemberSearch}
                placeholder="Buscar miembro por nombre o correo..."
                containerStyle={styles.searchInputContainer}
                leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                rightAccessory={
                  memberSearch.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setMemberSearch('')}
                      style={styles.clearBtn}
                      testID="platform-member-search-clear"
                    >
                      <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  ) : undefined
                }
                testID="platform-member-search-input"
              />

              {usersError ? (
                <View style={styles.errorBox} testID="platform-users-error">
                  <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
                  <Text style={styles.errorBoxText}>{usersError}</Text>
                  <Button
                    label="Reintentar"
                    variant="outline"
                    size="sm"
                    onPress={loadUsersData}
                    testID="platform-users-retry-btn"
                  />
                </View>
              ) : usersLoading && members.length === 0 ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Cargando usuarios del tenant...</Text>
                </View>
              ) : (
                <>
                  {/* Acceso rápido a invitaciones pendientes */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setSection('invitations')}
                    style={styles.invitationsSummaryBanner}
                    accessibilityRole="button"
                    testID="platform-users-invitations-shortcut"
                  >
                    <View style={styles.invitationIcon}>
                      <Ionicons name="mail-unread-outline" size={18} color={Colors.warningDark} />
                    </View>
                    <View style={styles.invitationInfo}>
                      <Text style={styles.invitationEmail}>
                        {invitations.length === 0
                          ? 'Sin invitaciones pendientes'
                          : `${invitations.length} ${
                              invitations.length === 1
                                ? 'invitación pendiente'
                                : 'invitaciones pendientes'
                            }`}
                      </Text>
                      <Text style={styles.invitationMeta}>
                        Gestiona envíos, roles asignados y cancelaciones en la pestaña Invitaciones.
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                  </TouchableOpacity>

                  {/* Miembros Activos */}
                  <View style={styles.subSection}>
                    <Text style={styles.subSectionTitle}>
                      Miembros Activos ({members.length})
                    </Text>

                    {!canViewMembers ? (
                      <View style={styles.emptyCompactBox}>
                        <Ionicons name="lock-closed-outline" size={20} color={Colors.textMuted} />
                        <Text style={styles.emptyCompactText}>
                          Tu rol no incluye el permiso `members.view` para listar miembros activos.
                        </Text>
                      </View>
                    ) : members.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Ionicons name="people-outline" size={34} color={Colors.textLight} />
                        <Text style={styles.emptyTitle}>Sin miembros encontrados</Text>
                        <Text style={styles.emptyDesc}>
                          Invita un usuario con rol de administrador, residente o personalizado.
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.gridList, isWide && styles.gridListWide]}>
                        {members.map((member) => (
                          <View
                            key={member.userId}
                            style={isWide ? styles.gridItemHalf : styles.gridItemFull}
                          >
                            <MemberCard
                              member={member}
                              isCurrentUser={member.userId === user?.id}
                              canViewOrEdit={canViewMembers}
                              canEdit={canInvite}
                              canToggleStatus={canInvite}
                              canChangeRole={canUpdateRole}
                              canRemove={canRemoveMember}
                              onViewOrEdit={(m) => setDetailMember(m)}
                              onToggleStatus={(m) =>
                                setPendingConfirm({ type: 'toggle-member-status', member: m })
                              }
                              onChangeRole={(m) => setEditingMember(m)}
                              onRemove={(m) =>
                                setPendingConfirm({ type: 'remove-member', member: m })
                              }
                            />
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </>
              )}
            </View>
          ) : effectiveSection === 'roles' ? (
            <View style={styles.sectionBody} testID="platform-roles-section">
              {renderActiveTenantCard('platform-role-tenant-chip')}
              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}><Text style={styles.kpiLabel}>ROLES</Text><Text style={styles.kpiValue}>{visibleRoles.length}</Text></View>
                <View style={styles.kpiCard}><Text style={styles.kpiLabel}>PERSONALIZADOS</Text><Text style={[styles.kpiValue, { color: Colors.primaryHover }]}>{roles.filter((role) => !role.isSystem).length}</Text></View>
                <View style={styles.kpiCard}><Text style={styles.kpiLabel}>PERMISOS</Text><Text style={[styles.kpiValue, { color: Colors.infoHover }]}>{permissions.reduce((total, group) => total + group.permissions.length, 0)}</Text></View>
              </View>
              {usersError ? <View style={styles.errorBox}><Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} /><Text style={styles.errorBoxText}>{usersError}</Text><Button label="Reintentar" variant="outline" size="sm" onPress={() => void fetchRoleManagement()} /></View> : usersLoading && roles.length === 0 ? <View style={styles.loadingBox}><ActivityIndicator size="large" color={Colors.primary} /><Text style={styles.loadingText}>Cargando roles y permisos...</Text></View> : visibleRoles.length === 0 ? <View style={styles.emptyBox}><Ionicons name="shield-outline" size={38} color={Colors.textLight} /><Text style={styles.emptyTitle}>Sin roles disponibles</Text><Text style={styles.emptyDesc}>Crea un rol personalizado para asignar permisos al equipo.</Text></View> : <View style={[styles.gridList, isWide && styles.gridListWide]}>{visibleRoles.map((role) => <View key={role.id} style={isWide ? styles.gridItemHalf : styles.gridItemFull}><RoleCard role={role} canManage={canManageRoles} onEdit={(item) => { setEditingRole(item); setRoleEditorVisible(true); }} onDelete={async (item) => { try { await deleteRole(item.id); showToast(`Rol ${item.name} eliminado`, 'success'); } catch (err) { showToast(err instanceof ApiError ? err.message : 'No se pudo eliminar el rol.', 'danger'); } }} /></View>)}</View>}
            </View>
          ) : (
            /* SECCIÓN 3: GESTIÓN DEDICADA DE INVITACIONES DEL TENANT ACTIVO */
            <View style={styles.sectionBody} testID="platform-invitations-section">
              {renderActiveTenantCard('platform-invitation-tenant-chip')}

              <View style={styles.kpiRow}>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>PENDIENTES</Text>
                  <Text style={styles.kpiValue}>{invitations.length}</Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>POR EXPIRAR (&lt;48H)</Text>
                  <Text
                    style={[
                      styles.kpiValue,
                      { color: expiringSoonCount > 0 ? Colors.dangerDark : Colors.secondary },
                    ]}
                  >
                    {expiringSoonCount}
                  </Text>
                </View>
                <View style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>ROLES ASIGNABLES</Text>
                  <Text style={[styles.kpiValue, { color: Colors.infoHover }]}>
                    {assignableRolesCount}
                  </Text>
                </View>
              </View>

              <View style={styles.filterToolbar}>
                <Input
                  value={invitationSearch}
                  onChangeText={setInvitationSearch}
                  placeholder="Buscar invitación por correo, rol o remitente..."
                  containerStyle={styles.searchInputContainer}
                  leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                  rightAccessory={
                    invitationSearch.length > 0 ? (
                      <TouchableOpacity
                        onPress={() => setInvitationSearch('')}
                        style={styles.clearBtn}
                        testID="platform-invitation-search-clear"
                      >
                        <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                      </TouchableOpacity>
                    ) : undefined
                  }
                  testID="platform-invitation-search-input"
                />

                {invitations.length > 0 && (
                  <SelectChip
                    options={invitationRoleOptions}
                    selectedValue={invitationRoleFilter}
                    onSelect={setInvitationRoleFilter}
                    containerStyle={styles.chipsRow}
                    testID="platform-invitation-role-filter"
                  />
                )}
              </View>

              {usersError ? (
                <View style={styles.errorBox} testID="platform-invitations-error">
                  <Ionicons name="alert-circle-outline" size={20} color={Colors.dangerDark} />
                  <Text style={styles.errorBoxText}>{usersError}</Text>
                  <Button
                    label="Reintentar"
                    variant="outline"
                    size="sm"
                    onPress={loadUsersData}
                    testID="platform-invitations-retry-btn"
                  />
                </View>
              ) : usersLoading && invitations.length === 0 ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={Colors.primary} />
                  <Text style={styles.loadingText}>Cargando invitaciones pendientes...</Text>
                </View>
              ) : !canViewMembers ? (
                <View style={styles.emptyBox} testID="platform-invitations-no-view">
                  <Ionicons name="mail-outline" size={36} color={Colors.textLight} />
                  <Text style={styles.emptyTitle}>Envío de Invitaciones Habilitado</Text>
                  <Text style={styles.emptyDesc}>
                    Tu rol puede enviar invitaciones, pero no incluye `members.view` para listar las
                    pendientes.
                  </Text>
                  {canInvite && (
                    <Button
                      label="Enviar Invitación"
                      variant="primary"
                      size="md"
                      onPress={() => setInviteUserVisible(true)}
                      icon={<Ionicons name="send-outline" size={16} color={Colors.textInverse} />}
                      testID="platform-invitations-empty-send-btn"
                    />
                  )}
                </View>
              ) : invitations.length === 0 ? (
                <View style={styles.emptyBox} testID="platform-invitations-empty">
                  <Ionicons name="mail-open-outline" size={38} color={Colors.textLight} />
                  <Text style={styles.emptyTitle}>Sin invitaciones pendientes</Text>
                  <Text style={styles.emptyDesc}>
                    Envía una invitación por correo electrónico para vincular residentes,
                    supervisores o administradores a {activeTenant?.name || 'este tenant'}.
                  </Text>
                  {canInvite && (
                    <Button
                      label="Enviar Primera Invitación"
                      variant="primary"
                      size="md"
                      onPress={() => setInviteUserVisible(true)}
                      icon={<Ionicons name="person-add-outline" size={16} color={Colors.textInverse} />}
                      testID="platform-invitations-empty-create-btn"
                    />
                  )}
                </View>
              ) : filteredInvitations.length === 0 ? (
                <View style={styles.emptyBox} testID="platform-invitations-no-matches">
                  <Ionicons name="filter-outline" size={36} color={Colors.textLight} />
                  <Text style={styles.emptyTitle}>Sin coincidencias</Text>
                  <Text style={styles.emptyDesc}>
                    Ninguna invitación pendiente coincide con la búsqueda o filtro seleccionado.
                  </Text>
                  <Button
                    label="Limpiar Filtros"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setInvitationSearch('');
                      setInvitationRoleFilter('all');
                    }}
                    testID="platform-invitations-clear-filters-btn"
                  />
                </View>
              ) : (
                <View style={[styles.gridList, isWide && styles.gridListWide]}>
                  {filteredInvitations.map((inv) => (
                    <View key={inv.id} style={isWide ? styles.gridItemHalf : styles.gridItemFull}>
                      <InvitationCard
                        invitation={inv}
                        canCancel={canInvite}
                        onCancel={(item) =>
                          setPendingConfirm({
                            type: 'cancel-invitation',
                            invitation: item,
                          })
                        }
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <CreateTenantModal
        visible={createTenantVisible}
        onClose={() => setCreateTenantVisible(false)}
        onCreated={(msg) => showToast(msg, 'success')}
      />

      <InviteUserModal
        visible={inviteUserVisible}
        activeTenantName={activeTenant?.name || 'Empresa Actual'}
        roles={roles}
        onClose={() => setInviteUserVisible(false)}
        onInvited={(email) => showToast(`Invitación enviada a ${email}`, 'success')}
      />

      <ChangeMemberRoleModal
        visible={Boolean(editingMember)}
        member={editingMember}
        roles={roles}
        onClose={() => setEditingMember(null)}
        onUpdated={(m) => showToast(`Rol de ${m.name} actualizado a ${m.role.name}`, 'success')}
      />

      <TenantUserDetailModal
        visible={Boolean(detailMember)}
        member={detailMember}
        roles={roles}
        isCurrentUser={detailMember?.userId === user?.id}
        canEdit={canInvite}
        onClose={() => setDetailMember(null)}
        onLoadDetail={getMemberProfile}
        onSave={async (uid, payload) => {
          const updated = await updateMemberProfile(uid, payload);
          showToast(`Usuario ${updated.name} actualizado correctamente`, 'success');
          return updated;
        }}
        onSendPasswordReset={sendMemberPasswordReset}
      />

      <CreateTenantUserModal
        visible={createUserVisible}
        tenantName={activeTenant?.name || 'Empresa Activa'}
        roles={roles}
        onClose={() => setCreateUserVisible(false)}
        onCreated={(res) => {
          showToast(
            res.emailSent
              ? `Usuario ${res.member.name} creado e invitación enviada`
              : `Usuario ${res.member.name} creado correctamente`,
            'success'
          );
        }}
      />

      <TenantDetailModal
        visible={Boolean(selectedTenantId)}
        tenantId={selectedTenantId}
        onClose={() => setSelectedTenantId(null)}
        loadOverview={getTenantOverview}
        onResendOwnerInvitation={async (tid) => {
          const res = await resendOwnerInvitation(tid);
          showToast(`Invitación reenviada a ${res.email}`, 'success');
        }}
        onDeleteTenant={async (tid) => {
          await deleteTenant(tid);
          showToast('Tenant eliminado correctamente', 'success');
        }}
      />

      <RoleEditorModal
        visible={roleEditorVisible}
        role={editingRole}
        permissions={permissions}
        loading={roleEditorLoading}
        onClose={() => { setRoleEditorVisible(false); setEditingRole(null); }}
        onSubmit={async (input) => {
          setRoleEditorLoading(true);
          try {
            const role = editingRole ? await updateRole(editingRole.id, input) : await createRole(input);
            showToast(`Rol ${role.name} ${editingRole ? 'actualizado' : 'creado'}`, 'success');
          } finally {
            setRoleEditorLoading(false);
          }
        }}
      />

      <ConfirmPlatformActionModal
        visible={Boolean(pendingConfirm)}
        title={confirmModalCopy.title}
        description={confirmModalCopy.description}
        confirmLabel={confirmModalCopy.confirmLabel}
        destructive={confirmModalCopy.destructive}
        loading={confirmLoading}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={handleConfirmAction}
      />

      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="platform-admin-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl * 2,
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 1120,
    gap: Spacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  heroTexts: {
    flex: 1,
    minWidth: 240,
    gap: 4,
  },
  superBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    marginBottom: 4,
  },
  superBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryHover,
    letterSpacing: 0.4,
  },
  pageTitle: {
    ...Typography.headline,
    fontSize: 22,
    color: Colors.secondary,
  },
  pageSubtitle: {
    ...Typography.body,
    fontSize: 13.5,
    color: Colors.textSecondary,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.lg,
    padding: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  segmentBtnActive: {
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  segmentText: {
    ...Typography.bodyBold,
    fontSize: 13.5,
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.primaryHover,
  },
  sectionBody: {
    gap: Spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  kpiLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.secondary,
  },
  filterToolbar: {
    gap: Spacing.xs,
  },
  searchInputContainer: {
    marginBottom: Spacing.xs,
  },
  clearBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    marginBottom: 0,
  },
  gridList: {
    gap: Spacing.md,
  },
  gridListWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItemFull: {
    width: '100%',
  },
  gridItemHalf: {
    width: '49%',
  },
  loadingBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  errorBox: {
    backgroundColor: Colors.dangerLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorBoxText: {
    ...Typography.bodyBold,
    color: Colors.dangerDark,
    textAlign: 'center',
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  emptyDesc: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 360,
  },
  activeTenantCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  activeTenantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  activeTenantIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.infoLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTenantTexts: {
    flex: 1,
  },
  activeTenantLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  activeTenantName: {
    ...Typography.title,
    color: Colors.secondary,
  },
  subSection: {
    gap: Spacing.sm,
  },
  subSectionTitle: {
    ...Typography.title,
    fontSize: 15.5,
    color: Colors.secondary,
  },
  emptyCompactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  emptyCompactText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  invitationsSummaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    minHeight: 56,
    ...Shadows.card,
  },
  invitationIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invitationInfo: {
    flex: 1,
  },
  invitationEmail: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  invitationMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  restrictedContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  restrictedCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.card,
  },
  restrictedIcon: {
    width: 60,
    height: 60,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedTitle: {
    ...Typography.headline,
    color: Colors.secondary,
    textAlign: 'center',
  },
  restrictedDesc: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
