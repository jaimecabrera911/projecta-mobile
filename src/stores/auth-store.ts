// src/stores/auth-store.ts
// Gestión de sesión JWT, tenant activo, membresías y protección del dashboard (Zustand + AsyncStorage).
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, registerApiTokenAccessor } from '@/lib/api-client';
import {
  authApi,
  type ActiveTenant,
  type AuthSessionResponse,
  type AuthUser,
  type MeResponse,
  type TenantMembership,
} from '@/lib/auth-api';
import { useRoleStore, type UserRole } from '@/stores/role-store';
import { usePlatformStore } from '@/stores/platform-store';
import { useCrmStore } from '@/stores/crm-store';
import { useDesignStore } from '@/stores/design-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useCatalogStore } from '@/stores/catalog-store';
import { useProjectStore } from '@/stores/project-store';
import { useTaskScheduleStore } from '@/stores/task-schedule-store';

function mapTenantRoleToAppRole(roleName: string): UserRole {
  const normalized = roleName.trim().toLowerCase();
  if (normalized === 'resident' || normalized === 'residente') {
    return 'resident';
  }
  if (normalized === 'supervisor' || normalized === 'maestro') {
    return 'supervisor';
  }
  if (normalized === 'client' || normalized === 'cliente') {
    return 'client';
  }
  // 'owner', 'admin', 'member' u otros roles administrativos con permisos del tenant
  return 'admin';
}

function normalizeActiveTenantFromMe(me: MeResponse): ActiveTenant {
  const roleName =
    typeof me.activeTenant.role === 'string'
      ? me.activeTenant.role
      : me.activeTenant.role?.name || 'member';

  return {
    id: me.activeTenant.id,
    name: me.activeTenant.name,
    role: roleName,
    permissions: me.activeTenant.permissions || [],
  };
}

export function canAccessAdminPanel(
  user: AuthUser | null,
  activeTenant: ActiveTenant | null
): boolean {
  if (user?.isPlatformAdmin) return true;
  const perms = activeTenant?.permissions ?? [];
  return (
    perms.includes('members.view') ||
    perms.includes('members.invite') ||
    perms.includes('members.update_role') ||
    perms.includes('members.remove')
  );
}

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  user: AuthUser | null;
  activeTenant: ActiveTenant | null;
  memberships: TenantMembership[];
  isAuthenticated: boolean;
  isHydrated: boolean;
  isCheckingSession: boolean;

  setHydrated: (hydrated: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  refreshSession: () => Promise<string | null>;
  fetchMe: (overrideToken?: string) => Promise<MeResponse>;
  bootstrapSession: () => Promise<void>;
  acceptInvitationSession: (session: AuthSessionResponse) => Promise<void>;
  switchTenant: (tenantId: string) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
  hasPermission: (permission: string) => boolean;
}

// Promesa compartida para evitar llamadas simultáneas a /auth/refresh (rotación de familia)
let inFlightRefreshPromise: Promise<string | null> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      const applySessionPayload = (session: AuthSessionResponse) => {
        const expiresAt = Date.now() + (session.expiresIn || 900) * 1000;
        set({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          expiresAt,
          activeTenant: session.activeTenant,
          memberships: session.memberships || [],
          isAuthenticated: true,
        });
        useRoleStore.getState().setActiveRole(mapTenantRoleToAppRole(session.activeTenant.role));
      };

      return {
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
        user: null,
        activeTenant: null,
        memberships: [],
        isAuthenticated: false,
        isHydrated: false,
        isCheckingSession: false,

        setHydrated: (hydrated: boolean) => {
          set({ isHydrated: hydrated });
        },

        login: async (email: string, password: string) => {
          const session = await authApi.login(email, password);
          applySessionPayload(session);

          try {
            const me = await authApi.me(session.accessToken);
            set({
              user: me.user,
              activeTenant: normalizeActiveTenantFromMe(me),
              memberships: me.memberships || session.memberships || [],
            });
          } catch {
            // Si /auth/me falla por latencia transitoria, mantenemos la sesión válida con el email ingresado
            set((state) => ({
              user: state.user ?? {
                id: 'session',
                email: email.trim().toLowerCase(),
                name: email.split('@')[0] || 'Usuario',
                isPlatformAdmin: false,
              },
            }));
          }
        },

        refreshSession: async () => {
          if (inFlightRefreshPromise) {
            return inFlightRefreshPromise;
          }

          const currentRefresh = get().refreshToken;
          if (!currentRefresh) {
            get().clearSession();
            return null;
          }

          inFlightRefreshPromise = (async () => {
            try {
              const session = await authApi.refresh(currentRefresh);
              applySessionPayload(session);
              return session.accessToken;
            } catch (err) {
              if (
                err instanceof ApiError &&
                (err.statusCode === 401 || err.statusCode === 403)
              ) {
                get().clearSession();
              }
              return null;
            } finally {
              inFlightRefreshPromise = null;
            }
          })();

          return inFlightRefreshPromise;
        },

        fetchMe: async (overrideToken?: string) => {
          const me = await authApi.me(overrideToken);
          const normalizedTenant = normalizeActiveTenantFromMe(me);
          set({
            user: me.user,
            activeTenant: normalizedTenant,
            memberships: me.memberships || [],
            isAuthenticated: true,
          });
          useRoleStore.getState().setActiveRole(mapTenantRoleToAppRole(normalizedTenant.role));
          return me;
        },

        bootstrapSession: async () => {
          const { accessToken, refreshToken, expiresAt } = get();
          if (!accessToken || !refreshToken) {
            set({ isAuthenticated: false, isCheckingSession: false });
            return;
          }

          set({ isCheckingSession: true });
          try {
            const isNearExpiry = !expiresAt || Date.now() >= expiresAt - 30_000;
            if (isNearExpiry) {
              const renewedToken = await get().refreshSession();
              if (!renewedToken) {
                get().clearSession();
                return;
              }
              await get().fetchMe(renewedToken);
            } else {
              await get().fetchMe(accessToken);
            }
          } catch (err) {
            // Si el backend no está alcanzable momentáneamente pero había sesión, validar si fue rechazo 401/403
            if (
              err instanceof ApiError &&
              (err.statusCode === 401 || err.statusCode === 403)
            ) {
              get().clearSession();
            }
          } finally {
            set({ isCheckingSession: false });
          }
        },

        switchTenant: async (tenantId: string) => {
          const session = await authApi.switchTenant(tenantId);
          applySessionPayload(session);
          usePlatformStore.getState().reset();
          useCrmStore.getState().reset();
          useDesignStore.getState().reset();
          useBudgetStore.getState().resetBudgets();
          useCatalogStore.getState().resetCatalog();
          useProjectStore.getState().resetProjects();
          useTaskScheduleStore.getState().clear();
          await get().fetchMe(session.accessToken);
        },

        acceptInvitationSession: async (session: AuthSessionResponse) => {
          applySessionPayload(session);
          usePlatformStore.getState().reset();
          useCrmStore.getState().reset();
          useDesignStore.getState().reset();
          useBudgetStore.getState().resetBudgets();
          useCatalogStore.getState().resetCatalog();
          useProjectStore.getState().resetProjects();
          useTaskScheduleStore.getState().clear();
          try {
            await get().fetchMe(session.accessToken);
          } catch {
            // La sesión JWT ya es válida aunque /auth/me falle transitoriamente
          }
        },

        logout: async () => {
          const currentRefresh = get().refreshToken;
          // Limpiar sesión de inmediato para proteger el dashboard
          get().clearSession();
          if (currentRefresh) {
            try {
              await authApi.logout(currentRefresh);
            } catch {
              // El cierre local ya se ejecutó; /auth/logout es idempotente
            }
          }
        },

        clearSession: () => {
          usePlatformStore.getState().reset();
          useCrmStore.getState().reset();
          useDesignStore.getState().reset();
          useBudgetStore.getState().resetBudgets();
          useCatalogStore.getState().resetCatalog();
          useProjectStore.getState().resetProjects();
          useTaskScheduleStore.getState().clear();
          set({
            accessToken: null,
            refreshToken: null,
            expiresAt: null,
            user: null,
            activeTenant: null,
            memberships: [],
            isAuthenticated: false,
            isCheckingSession: false,
          });
        },

        hasPermission: (permission: string) => {
          const perms = get().activeTenant?.permissions || [];
          return perms.includes(permission);
        },
      };
    },
    {
      name: 'obraflow_auth_storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        expiresAt: state.expiresAt,
        user: state.user,
        activeTenant: state.activeTenant,
        memberships: state.memberships,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.setHydrated(true);
        } else {
          useAuthStore.setState({ isHydrated: true });
        }
      },
    }
  )
);

// Conectar el cliente HTTP con el store de autenticación
registerApiTokenAccessor({
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  refreshSession: () => useAuthStore.getState().refreshSession(),
  onUnauthorized: () => useAuthStore.getState().clearSession(),
});
