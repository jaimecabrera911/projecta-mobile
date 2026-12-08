// src/lib/auth-api.ts
// Servicios tipados de autenticación contra ObraFlow API (/api/v1/docs#/).
import { apiRequest } from './api-client';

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
}

export interface AcceptedExistingTenantResponse {
  tenantId: string;
  tenantName: string;
}

export type AcceptInvitationResult =
  | { status: 'created'; session: AuthSessionResponse }
  | { status: 'existing'; tenant: AcceptedExistingTenantResponse };

export const authApi = {
  login(email: string, password: string): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: {
        email: email.trim().toLowerCase(),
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
    const body: Record<string, string> = {
      token: payload.token.trim(),
    };
    const trimmedName = payload.name?.trim();
    if (trimmedName) {
      body.name = trimmedName;
    }
    if (payload.password) {
      body.password = payload.password;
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
};
