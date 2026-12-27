// src/lib/platform-api.ts
// Servicios API para administración Super Admin (/platform/tenants) y gestión de usuarios/miembros (/members, /roles).
import { apiRequest } from '@/services/api-client';
import type { MemberArea } from '@/features/users/member-areas';

export type TenantStatus = 'active' | 'suspended';

export interface PlatformTenant {
  id: string;
  name: string;
  status: TenantStatus;
  memberCount?: number;
  createdAt: string;
  updatedAt?: string;
  suspendedAt?: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListTenantsParams {
  page?: number;
  limit?: number;
  status?: TenantStatus;
  search?: string;
}

export interface ListTenantsResponse {
  data: PlatformTenant[];
  meta: PaginationMeta;
}

export interface CreatePlatformTenantRequest {
  name: string;
  ownerEmail: string;
}

export interface CreatePlatformTenantResponse {
  tenant: {
    id: string;
    name: string;
    status: TenantStatus;
  };
  invitation: {
    id: string;
    email: string;
    expiresAt: string;
  };
}

export interface PlatformTenantOverview {
  tenant: PlatformTenant;
  members: Array<{
    userId: string;
    name: string;
    email: string;
    roleName: string;
    joinedAt: string;
  }>;
  pendingInvitations: Array<{
    id: string;
    email: string;
    roleName: string;
    createdAt: string;
    expiresAt: string;
  }>;
  usage: {
    projectsCount: number;
    dealsCount: number;
    budgetsCount: number;
  };
}

export interface PlatformUserItem {
  id: string;
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  emailVerifiedAt: string | null;
  lockedUntil: string | null;
  failedLoginAttempts: number;
  memberships: Array<{
    tenantId: string;
    tenantName: string;
    roleName: string;
  }>;
}

export interface ListPlatformUsersResponse {
  data: PlatformUserItem[];
  meta: PaginationMeta;
}

export interface TenantRole {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  memberCount: number;
  permissions: string[];
  /** Desactivado: sus usuarios quedan sin permisos hasta reactivarlo. */
  active?: boolean;
}

export interface ListRolesResponse {
  data: TenantRole[];
}

export interface PermissionCatalogItem {
  key: string;
  description: string;
}

export interface PermissionGroup {
  group: string;
  name: string;
  description: string;
  scope: 'PLATFORM' | 'TENANT';
  permissions: PermissionCatalogItem[];
}

export interface RoleInput {
  name: string;
  description?: string | null;
  permissions: string[];
}

export interface TenantMember {
  userId: string;
  name: string;
  email: string | null;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  telefono?: string | null;
  activo?: boolean;
  joinedAt: string;
  area?: MemberArea | null;
  role: {
    id: string;
    name: string;
  };
}

export type DocumentType = string;

export interface DocumentTypeItem {
  code: string;
  name: string;
}

export interface CreateTenantUserRequest {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  razonSocial?: string | null;
  email?: string | null;
  telefono?: string | null;
  roleId: string;
  area?: MemberArea | null;
  matriculaProfesional?: string | null;
  especialidad?: string | null;
  departamentoId?: string | null;
  ciudadId?: string | null;
  direccion?: string | null;
  firmaUrl?: string | null;
  activo?: boolean;
  sendInvitation?: boolean;
}

export interface CreateTenantUserResponse {
  member: TenantMember;
  emailSent: boolean;
  activationLink: string | null;
}

export interface TenantMemberDetail {
  userId: string;
  name: string;
  email: string | null;
  primerNombre: string | null;
  segundoNombre: string | null;
  primerApellido: string | null;
  segundoApellido: string | null;
  tipoDocumento: string | null;
  numeroDocumento: string | null;
  razonSocial: string | null;
  telefono: string | null;
  matriculaProfesional: string | null;
  especialidad: string | null;
  departamentoId: string | null;
  ciudadId: string | null;
  direccion: string | null;
  firmaUrl: string | null;
  activo: boolean;
  area: MemberArea | null;
  role: {
    id: string;
    name: string;
  };
  joinedAt: string;
}

export interface UpdateTenantMemberRequest {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  razonSocial?: string | null;
  email?: string | null;
  telefono?: string | null;
  roleId?: string;
  /** undefined = no cambia; null = limpia el área. */
  area?: MemberArea | null;
  matriculaProfesional?: string | null;
  especialidad?: string | null;
  departamentoId?: string | null;
  ciudadId?: string | null;
  direccion?: string | null;
  firmaUrl?: string | null;
  activo?: boolean;
}

export interface ListMembersParams {
  page?: number;
  limit?: number;
  search?: string;
  /** Filtra por áreas (OR). Vacío o ausente = todas. */
  area?: MemberArea[];
}

export interface ListMembersResponse {
  data: TenantMember[];
  meta: PaginationMeta;
}

export interface PendingInvitation {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  role: {
    id: string;
    name: string;
  };
  invitedBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ListInvitationsResponse {
  data: PendingInvitation[];
}

export interface InviteMemberRequest {
  email: string;
  roleId: string;
  area?: MemberArea | null;
}

export interface AssignableMember {
  userId: string;
  name: string;
  area: MemberArea | null;
}

export interface InviteMemberResponse {
  id: string;
  email: string;
  roleId: string;
  expiresAt: string;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== ''
  );
  if (entries.length === 0) return '';
  const searchParams = new URLSearchParams();
  for (const [k, v] of entries) {
    searchParams.append(k, String(v));
  }
  return `?${searchParams.toString()}`;
}

export const platformApi = {
  // --- Super Admin: Tenants ---
  listTenants(params: ListTenantsParams = {}): Promise<ListTenantsResponse> {
    const query = buildQuery({
      page: params.page ?? 1,
      limit: params.limit ?? 50,
      status: params.status,
      search: params.search?.trim(),
    });
    return apiRequest<ListTenantsResponse>(`/platform/tenants${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createTenant(payload: CreatePlatformTenantRequest): Promise<CreatePlatformTenantResponse> {
    return apiRequest<CreatePlatformTenantResponse>('/platform/tenants', {
      method: 'POST',
      requiresAuth: true,
      body: {
        name: payload.name.trim(),
        ownerEmail: payload.ownerEmail.trim().toLowerCase(),
      },
    });
  },

  suspendTenant(tenantId: string): Promise<PlatformTenant> {
    return apiRequest<PlatformTenant>(`/platform/tenants/${tenantId}/suspend`, {
      method: 'POST',
      requiresAuth: true,
    });
  },

  reactivateTenant(tenantId: string): Promise<PlatformTenant> {
    return apiRequest<PlatformTenant>(`/platform/tenants/${tenantId}/reactivate`, {
      method: 'POST',
      requiresAuth: true,
    });
  },

  getTenantOverview(tenantId: string): Promise<PlatformTenantOverview> {
    return apiRequest<PlatformTenantOverview>(`/platform/tenants/${tenantId}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  resendOwnerInvitation(tenantId: string): Promise<{ id: string; email: string; expiresAt: string }> {
    return apiRequest<{ id: string; email: string; expiresAt: string }>(
      `/platform/tenants/${tenantId}/resend-owner-invitation`,
      { method: 'POST', requiresAuth: true }
    );
  },

  deleteTenant(tenantId: string): Promise<void> {
    return apiRequest<void>(`/platform/tenants/${tenantId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  listPlatformUsers(params: { search?: string; page?: number; limit?: number } = {}): Promise<ListPlatformUsersResponse> {
    const query = buildQuery({
      page: params.page ?? 1,
      limit: params.limit ?? 50,
      search: params.search?.trim(),
    });
    return apiRequest<ListPlatformUsersResponse>(`/platform/users${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  unlockPlatformUser(userId: string): Promise<{ id: string; unlocked: boolean }> {
    return apiRequest<{ id: string; unlocked: boolean }>(`/platform/users/${userId}/unlock`, {
      method: 'POST',
      requiresAuth: true,
    });
  },

  // --- Tenant Activo: Usuarios, Miembros, Invitaciones y Roles ---
  listMembers(params: ListMembersParams = {}): Promise<ListMembersResponse> {
    const query = buildQuery({
      page: params.page ?? 1,
      limit: params.limit ?? 50,
      search: params.search?.trim(),
      area: params.area?.join(','),
    });
    return apiRequest<ListMembersResponse>(`/members${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  /** Responsables posibles de un trato del CRM (ventas y administrativa); solo requiere crm.deals.view. */
  listCrmAssignees(): Promise<{ data: AssignableMember[] }> {
    return apiRequest<{ data: AssignableMember[] }>('/members/assignable', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createMember(payload: CreateTenantUserRequest): Promise<CreateTenantUserResponse> {
    return apiRequest<CreateTenantUserResponse>('/members', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  listDocumentTypes(): Promise<DocumentTypeItem[]> {
    return apiRequest<DocumentTypeItem[]>('/locations/document-types', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  sendMemberPasswordReset(
    userId: string
  ): Promise<{ emailSent: boolean; resetLink: string }> {
    return apiRequest<{ emailSent: boolean; resetLink: string }>(
      `/members/${userId}/send-password-reset`,
      {
        method: 'POST',
        requiresAuth: true,
      }
    );
  },

  listInvitations(): Promise<ListInvitationsResponse> {
    return apiRequest<ListInvitationsResponse>('/members/invitations', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  inviteMember(payload: InviteMemberRequest): Promise<InviteMemberResponse> {
    return apiRequest<InviteMemberResponse>('/members/invitations', {
      method: 'POST',
      requiresAuth: true,
      body: {
        email: payload.email.trim().toLowerCase(),
        roleId: payload.roleId,
        area: payload.area ?? null,
      },
    });
  },

  cancelInvitation(invitationId: string): Promise<void> {
    return apiRequest<void>(`/members/invitations/${invitationId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  updateMemberRole(userId: string, roleId: string): Promise<TenantMember> {
    return apiRequest<TenantMember>(`/members/${userId}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: { roleId },
    });
  },

  getMember(userId: string): Promise<TenantMemberDetail> {
    return apiRequest<TenantMemberDetail>(`/members/${userId}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  updateMemberProfile(
    userId: string,
    payload: UpdateTenantMemberRequest
  ): Promise<TenantMemberDetail> {
    return apiRequest<TenantMemberDetail>(`/members/${userId}/profile`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  updateMemberStatus(userId: string, activo: boolean): Promise<TenantMember> {
    return apiRequest<TenantMember>(`/members/${userId}/status`, {
      method: 'PATCH',
      requiresAuth: true,
      body: { activo },
    });
  },

  removeMember(userId: string): Promise<void> {
    return apiRequest<void>(`/members/${userId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  listRoles(): Promise<ListRolesResponse> {
    return apiRequest<ListRolesResponse>('/roles', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getPermissions(): Promise<{ data: PermissionGroup[] }> {
    return apiRequest<{ data: PermissionGroup[] }>('/permissions', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createRole(payload: RoleInput): Promise<TenantRole> {
    return apiRequest<TenantRole>('/roles', {
      method: 'POST',
      requiresAuth: true,
      body: { name: payload.name.trim(), description: payload.description?.trim() || null, permissions: payload.permissions },
    });
  },

  setRoleActive(roleId: string, active: boolean): Promise<TenantRole> {
    return apiRequest<TenantRole>(`/roles/${roleId}`, { method: 'PATCH', requiresAuth: true, body: { active } });
  },

  updateRole(roleId: string, payload: RoleInput): Promise<TenantRole> {
    return apiRequest<TenantRole>(`/roles/${roleId}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: { name: payload.name.trim(), description: payload.description?.trim() || null, permissions: payload.permissions },
    });
  },

  deleteRole(roleId: string): Promise<void> {
    return apiRequest<void>(`/roles/${roleId}`, { method: 'DELETE', requiresAuth: true });
  },
};
