// src/features/platform/hooks/use-platform-admin.ts
// Hook que encapsula toda la lógica de estado, filtros, carga y acciones del módulo Admin/Plataforma.
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ToastType } from '@/components/ui/Toast';
import { isInvitationExpiringSoon } from '@/features/platform/components/InvitationCard';
import type {
  PendingInvitation,
  PlatformTenant,
  TenantMember,
  TenantRole,
  TenantStatus,
} from '@/lib/platform-api';
import { ApiError } from '@/services/api-client';
import {
  canAccessAdminPanel,
  isPlatformSuperAdminContext,
  useAuthStore,
} from '@/stores/auth-store';
import { usePlatformStore } from '@/stores/platform-store';

export type AdminSection = 'tenants' | 'platformUsers' | 'users' | 'invitations' | 'roles';
export type TenantFilter = 'all' | TenantStatus;

export type PendingConfirm =
  | { type: 'suspend'; tenant: PlatformTenant }
  | { type: 'reactivate'; tenant: PlatformTenant }
  | { type: 'toggle-member-status'; member: TenantMember }
  | { type: 'remove-member'; member: TenantMember }
  | { type: 'cancel-invitation'; invitation: PendingInvitation };

export function usePlatformAdmin() {
  const { user, activeTenant, memberships, switchTenant, hasPermission } = useAuthStore();
  const store = usePlatformStore();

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
    setRoleActive,
    platformUsers,
    platformUsersLoading,
    platformUsersError,
    fetchPlatformUsers,
    unlockPlatformUser,
    getTenantOverview,
    resendOwnerInvitation,
    deleteTenant,
  } = store;

  const isSuperAdmin = Boolean(user?.isPlatformAdmin);
  const isPlatformContext = isPlatformSuperAdminContext(user, activeTenant);
  const hasAdminAccess = canAccessAdminPanel(user, activeTenant);
  const canViewMembers = isSuperAdmin || hasPermission('members.view');
  const canInvite = isSuperAdmin || hasPermission('members.invite');
  const canUpdateRole = isSuperAdmin || hasPermission('members.update_role');
  const canRemoveMember = isSuperAdmin || hasPermission('members.remove');
  const canViewRoles =
    isSuperAdmin || hasPermission('roles.view') || hasPermission('roles.manage');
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
      {
        tenantId: string;
        tenantName: string;
        items: Array<{ user: (typeof platformUsers)[number]; roleName: string }>;
      }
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
      : isPlatformContext && section !== 'tenants' && section !== 'platformUsers'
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
      void loadTenantsData();
    } else if (effectiveSection === 'platformUsers' && isSuperAdmin) {
      void fetchPlatformUsers({ search: appliedPlatformUserSearch });
    } else if (effectiveSection === 'roles') {
      void fetchRoleManagement();
    } else {
      void loadUsersData();
    }
  }, [
    hasAdminAccess,
    isSuperAdmin,
    effectiveSection,
    loadTenantsData,
    loadUsersData,
    fetchRoleManagement,
    fetchPlatformUsers,
    appliedPlatformUserSearch,
  ]);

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
      ...names.map((name) => ({ value: name, label: name })),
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
          ? 'Nuevo Rol'
          : 'Invitar Usuario';

  const canRunPrimaryAction =
    (effectiveSection === 'tenants' && isSuperAdmin) ||
    (effectiveSection === 'roles' && canManageRoles) ||
    (effectiveSection !== 'tenants' &&
      effectiveSection !== 'platformUsers' &&
      effectiveSection !== 'roles' &&
      canInvite);

  return {
    user,
    activeTenant,
    memberships,
    switchTenant,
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
    platformUsers,
    platformUsersLoading,
    platformUsersError,
    fetchPlatformUsers,
    unlockPlatformUser,
    getTenantOverview,
    resendOwnerInvitation,
    deleteTenant,
    getMemberProfile,
    updateMemberProfile,
    sendMemberPasswordReset,
    createRole,
    updateRole,
    deleteRole,
    setRoleActive,
    fetchRoleManagement,
    isSuperAdmin,
    isPlatformContext,
    hasAdminAccess,
    canViewMembers,
    canInvite,
    canUpdateRole,
    canRemoveMember,
    canViewRoles,
    canManageRoles,
    visibleRoles,
    section,
    setSection,
    effectiveSection,
    tenantFilter,
    setTenantFilter,
    tenantSearch,
    setTenantSearch,
    memberSearch,
    setMemberSearch,
    invitationSearch,
    setInvitationSearch,
    invitationRoleFilter,
    setInvitationRoleFilter,
    platformTenantFilter,
    setPlatformTenantFilter,
    draftPlatformTenantFilter,
    setDraftPlatformTenantFilter,
    userSuggestionsOpen,
    setUserSuggestionsOpen,
    collapsedTenantGroups,
    setCollapsedTenantGroups,
    groupedPlatformUsers,
    filteredPlatformUserGroups,
    platformTenantOptions,
    platformUserSuggestions,
    platformUserSearch,
    setPlatformUserSearch,
    appliedPlatformUserSearch,
    setAppliedPlatformUserSearch,
    unlockingUserId,
    setUnlockingUserId,
    selectedTenantId,
    setSelectedTenantId,
    createTenantVisible,
    setCreateTenantVisible,
    createUserVisible,
    setCreateUserVisible,
    inviteUserVisible,
    setInviteUserVisible,
    editingMember,
    setEditingMember,
    detailMember,
    setDetailMember,
    editingRole,
    setEditingRole,
    roleEditorVisible,
    setRoleEditorVisible,
    roleEditorLoading,
    setRoleEditorLoading,
    pendingConfirm,
    setPendingConfirm,
    confirmLoading,
    refreshing,
    toastVisible,
    setToastVisible,
    toastMessage,
    toastType,
    showToast,
    loadTenantsData,
    loadUsersData,
    handleSearchPlatformUsers,
    handleRefresh,
    handleEnterTenant,
    handleConfirmAction,
    invitationRoleOptions,
    filteredInvitations,
    expiringSoonCount,
    assignableRolesCount,
    activeCount,
    suspendedCount,
    membershipTenantIds,
    confirmModalCopy,
    primaryActionLabel,
    canRunPrimaryAction,
  };
}
