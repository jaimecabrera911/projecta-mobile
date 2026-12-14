// src/lib/auth-api.ts
// Servicios tipados de autenticación contra ObraFlow API (/api/v1/docs#/).
import { apiRequest } from '@/services/api-client';

export interface ActiveTenant {
  id: string;
  name: string;
  role: string;
  permissions: string[];
}

export interface TenantMembership {
  roleId?: string;
  roleName: string;
  tenantId: string;
  tenantName: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  activeTenant: ActiveTenant;
  memberships: TenantMembership[];
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
}

export interface MeResponse {
  user: AuthUser;
  activeTenant: {
    id: string;
    name: string;
    permissions: string[];
    role: string | { id: string; name: string };
  };
  memberships: TenantMembership[];
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  tenantName: string;
}

export interface RegisterResponse {
  tenantId: string;
  userId: string;
}

export interface MessageResponse {
  message: string;
}

export interface AcceptInvitationRequest {
  token: string;
  name?: string;
  password?: string;
  primerNombre?: string;
  segundoNombre?: string | null;
  primerApellido?: string;
  segundoApellido?: string | null;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  razonSocial?: string | null;
  telefono?: string | null;
  matriculaProfesional?: string | null;
  especialidad?: string | null;
  departamentoId?: string | null;
  ciudadId?: string | null;
  direccion?: string | null;
  firmaUrl?: string | null;
}

export interface ExtendedUserProfile {
  id: string;
  name: string;
  email: string | null;
  isPlatformAdmin: boolean;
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
}

export interface UpdateExtendedProfileRequest {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  razonSocial?: string | null;
  telefono?: string | null;
  matriculaProfesional?: string | null;
  especialidad?: string | null;
  departamentoId?: string | null;
  ciudadId?: string | null;
  direccion?: string | null;
  firmaUrl?: string | null;
}

export interface AcceptedExistingTenantResponse {
  tenantId: string;
  tenantName: string;
}

export type AcceptInvitationResult =
  | { status: 'created'; session: AuthSessionResponse }
  | { status: 'existing'; tenant: AcceptedExistingTenantResponse };

export const authApi = {
  login(identifier: string, password: string): Promise<AuthSessionResponse> {
    const cleaned = identifier.trim();
    return apiRequest<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: {
        identifier: cleaned.includes('@') ? cleaned.toLowerCase() : cleaned,
        password,
      },
    });
  },

  refresh(refreshToken: string): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      skipRefreshRetry: true,
    });
  },

  me(overrideAccessToken?: string): Promise<MeResponse> {
    return apiRequest<MeResponse>('/auth/me', {
      method: 'GET',
      requiresAuth: true,
      overrideAccessToken,
    });
  },

  logout(refreshToken: string): Promise<void> {
    return apiRequest<void>('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      skipRefreshRetry: true,
    });
  },

  register(payload: RegisterRequest): Promise<RegisterResponse> {
    return apiRequest<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: {
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        tenantName: payload.tenantName.trim(),
      },
    });
  },

  forgotPassword(email: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: {
        email: email.trim().toLowerCase(),
      },
    });
  },

  resetPassword(token: string, newPassword: string): Promise<{ reset: true }> {
    return apiRequest<{ reset: true }>('/auth/reset-password', {
      method: 'POST',
      body: {
        token: token.trim(),
        newPassword,
      },
    });
  },

  resendVerification(email: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>('/auth/resend-verification', {
      method: 'POST',
      body: {
        email: email.trim().toLowerCase(),
      },
    });
  },

  switchTenant(tenantId: string): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/switch-tenant', {
      method: 'POST',
      requiresAuth: true,
      body: { tenantId },
    });
  },

  async acceptInvitation(payload: AcceptInvitationRequest): Promise<AcceptInvitationResult> {
    const body: Record<string, string | null> = {
      token: payload.token.trim(),
    };
    const optionalKeys: Array<keyof AcceptInvitationRequest> = [
      'name',
      'password',
      'primerNombre',
      'segundoNombre',
      'primerApellido',
      'segundoApellido',
      'tipoDocumento',
      'numeroDocumento',
      'razonSocial',
      'telefono',
      'matriculaProfesional',
      'especialidad',
      'departamentoId',
      'ciudadId',
      'direccion',
      'firmaUrl',
    ];
    for (const key of optionalKeys) {
      const val = payload[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        body[key] = key === 'password' ? val : val.trim();
      }
    }

    const res = await apiRequest<AuthSessionResponse | AcceptedExistingTenantResponse>(
      '/invitations/accept',
      {
        method: 'POST',
        body,
      }
    );

    if ('accessToken' in res) {
      return { status: 'created', session: res };
    }
    return { status: 'existing', tenant: res };
  },

  getExtendedProfile(): Promise<ExtendedUserProfile> {
    return apiRequest<ExtendedUserProfile>('/auth/me/profile', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  updateExtendedProfile(
    payload: UpdateExtendedProfileRequest
  ): Promise<ExtendedUserProfile> {
    return apiRequest<ExtendedUserProfile>('/auth/me/profile', {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  listPublicDocumentTypes(): Promise<Array<{ code: string; name: string }>> {
    return apiRequest<Array<{ code: string; name: string }>>('/locations/document-types', {
      method: 'GET',
    });
  },

  listPublicDepartments(): Promise<Array<{ id: string; name: string }>> {
    return apiRequest<Array<{ id: string; name: string }>>('/locations/departments', {
      method: 'GET',
    });
  },

  listPublicCities(departmentId: string): Promise<Array<{ id: string; name: string }>> {
    return apiRequest<Array<{ id: string; name: string }>>(
      `/locations/cities?departmentId=${encodeURIComponent(departmentId)}`,
      { method: 'GET' }
    );
  },
};
