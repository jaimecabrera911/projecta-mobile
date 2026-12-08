// src/stores/platform-store.ts
// Store de administración de plataforma (Super Admin): gestión de tenants, usuarios, invitaciones y roles.
import { create } from 'zustand';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import {
  platformApi,
  type CreatePlatformTenantRequest,
  type CreatePlatformTenantResponse,
  type InviteMemberRequest,
  type InviteMemberResponse,
  type PaginationMeta,
  type PendingInvitation,
  type PlatformTenant,
  type TenantMember,
  type TenantRole,
  type TenantStatus,
} from '@/lib/platform-api';

export interface PlatformState {
  // Tenants de plataforma
  tenants: PlatformTenant[];
  tenantsMeta: PaginationMeta | null;
  tenantsLoading: boolean;
  tenantsError: string | null;

  // Miembros e invitaciones del tenant activo
  members: TenantMember[];
  membersMeta: PaginationMeta | null;
  invitations: PendingInvitation[];
  roles: TenantRole[];
  usersLoading: boolean;
  usersError: string | null;

  fetchTenants: (opts?: { status?: TenantStatus; search?: string; page?: number }) => Promise<void>;
  createAssistedTenant: (payload: CreatePlatformTenantRequest) => Promise<CreatePlatformTenantResponse>;
  createDirectUserAndTenant: (payload: {
    name: string;
    tenantName: string;
    email: string;
    password: string;
  }) => Promise<{ tenantId: string; userId: string }>;
  suspendTenant: (tenantId: string) => Promise<PlatformTenant>;
  reactivateTenant: (tenantId: string) => Promise<PlatformTenant>;

  fetchTenantUsers: (opts?: {
    search?: string;
    page?: number;
    canViewMembers?: boolean;
  }) => Promise<void>;
  inviteUser: (payload: InviteMemberRequest) => Promise<InviteMemberResponse>;
  cancelInvitation: (invitationId: string) => Promise<void>;
  updateMemberRole: (userId: string, roleId: string) => Promise<TenantMember>;
  removeMember: (userId: string) => Promise<void>;

  reset: () => void;
}

function getReadableError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      return err.details.map((d) => d.message).join('. ');
    }
    return err.message;
  }
  return fallback;
}

export const usePlatformStore = create<PlatformState>((set, get) => ({
  tenants: [],
  tenantsMeta: null,
  tenantsLoading: false,
  tenantsError: null,

  members: [],
  membersMeta: null,
  invitations: [],
  roles: [],
  usersLoading: false,
  usersError: null,

  fetchTenants: async (opts = {}) => {
    set({ tenantsLoading: true, tenantsError: null });
    try {
      const res = await platformApi.listTenants({
        page: opts.page ?? 1,
        limit: 50,
        status: opts.status,
        search: opts.search,
      });
      set({
        tenants: res.data || [],
        tenantsMeta: res.meta || null,
        tenantsLoading: false,
      });
    } catch (err) {
      set({
        tenantsLoading: false,
        tenantsError: getReadableError(err, 'No se pudo cargar el listado de tenants.'),
      });
    }
  },

  createAssistedTenant: async (payload) => {
    const res = await platformApi.createTenant(payload);
    // Refrescar lista de tenants para mostrar el nuevo tenant con metadata actualizada
    await get().fetchTenants();
    return res;
  },

  createDirectUserAndTenant: async (payload) => {
    const res = await authApi.register(payload);
    await get().fetchTenants();
    return res;
  },

  suspendTenant: async (tenantId) => {
    const updated = await platformApi.suspendTenant(tenantId);
    set((state) => ({
      tenants: state.tenants.map((t) =>
        t.id === tenantId ? { ...t, status: updated.status, suspendedAt: updated.suspendedAt } : t
      ),
    }));
    return updated;
  },

  reactivateTenant: async (tenantId) => {
    const updated = await platformApi.reactivateTenant(tenantId);
    set((state) => ({
      tenants: state.tenants.map((t) =>
        t.id === tenantId ? { ...t, status: updated.status, suspendedAt: updated.suspendedAt } : t
      ),
    }));
    return updated;
  },

  fetchTenantUsers: async (opts = {}) => {
    set({ usersLoading: true, usersError: null });
    const canViewMembers = opts.canViewMembers !== false;
    try {
      const [membersRes, invitationsRes, rolesRes] = await Promise.all([
        canViewMembers
          ? platformApi.listMembers({ page: opts.page ?? 1, limit: 50, search: opts.search })
          : Promise.resolve({ data: [] as TenantMember[], meta: null as PaginationMeta | null }),
        canViewMembers
          ? platformApi.listInvitations().catch(() => ({ data: [] as PendingInvitation[] }))
          : Promise.resolve({ data: [] as PendingInvitation[] }),
        platformApi.listRoles().catch(() => ({ data: [] as TenantRole[] })),
      ]);

      set({
        members: membersRes.data || [],
        membersMeta: membersRes.meta || null,
        invitations: invitationsRes.data || [],
        roles: rolesRes.data || [],
        usersLoading: false,
      });
    } catch (err) {
      set({
        usersLoading: false,
        usersError: getReadableError(err, 'No se pudo cargar los usuarios del tenant activo.'),
      });
    }
  },

  inviteUser: async (payload) => {
    const res = await platformApi.inviteMember(payload);
    await get().fetchTenantUsers();
    return res;
  },

  cancelInvitation: async (invitationId) => {
    await platformApi.cancelInvitation(invitationId);
    set((state) => ({
      invitations: state.invitations.filter((inv) => inv.id !== invitationId),
    }));
  },

  updateMemberRole: async (userId, roleId) => {
    const updated = await platformApi.updateMemberRole(userId, roleId);
    set((state) => ({
      members: state.members.map((m) => (m.userId === userId ? updated : m)),
    }));
    return updated;
  },

  removeMember: async (userId) => {
    await platformApi.removeMember(userId);
    set((state) => ({
      members: state.members.filter((m) => m.userId !== userId),
    }));
  },

  reset: () => {
    set({
      tenants: [],
      tenantsMeta: null,
      tenantsLoading: false,
      tenantsError: null,
      members: [],
      membersMeta: null,
      invitations: [],
      roles: [],
      usersLoading: false,
      usersError: null,
    });
  },
}));
