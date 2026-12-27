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

import {
  SESSION_ACTIVITY_WRITE_THROTTLE_MS,
  SESSION_IDLE_NOTICE,
  isSessionIdle,
} from '@/lib/session-policy';
import { useCostingStore } from './costing-store';
import { useDailyLogStore } from './daily-log-store';
import { usePlatformStore } from '@/stores/platform-store';
import { useCrmStore } from '@/stores/crm-store';
import { useDesignStore } from '@/stores/design-store';
import { useBudgetStore } from '@/stores/budget-store';
import { useCatalogStore } from '@/stores/catalog-store';
import { useProjectStore } from '@/stores/project-store';
import { useTaskScheduleStore } from '@/stores/task-schedule-store';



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
    perms.includes('members.remove') ||
    perms.includes('roles.view') ||
    perms.includes('roles.manage')
  );
}

export function isPlatformSuperAdminContext(
  user: AuthUser | null,
  activeTenant: ActiveTenant | null
): boolean {
  return Boolean(
    user?.isPlatformAdmin &&
      (!activeTenant || activeTenant.name === 'Plataforma ObraFlow')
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
  /** Última interacción del usuario (ms epoch). Persistida para detectar inactividad tras reiniciar la app. */
  lastActivityAt: number | null;
  /** Aviso para la pantalla de login (p. ej. cierre por inactividad). No persistido. */
  sessionNotice: string | null;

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
  touchActivity: () => void;
  expireIdleSession: () => Promise<void>;
  clearSessionNotice: () => void;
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
        lastActivityAt: null,
        sessionNotice: null,

        setHydrated: (hydrated: boolean) => {
          set({ isHydrated: hydrated });
        },

        login: async (email: string, password: string) => {
          const session = await authApi.login(email, password);
          applySessionPayload(session);
          set({ lastActivityAt: Date.now(), sessionNotice: null });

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
          return me;
        },

        bootstrapSession: async () => {
          const { accessToken, refreshToken, expiresAt, lastActivityAt } = get();
          if (!accessToken || !refreshToken) {
            set({ isAuthenticated: false, isCheckingSession: false });
            return;
          }

          // Sesiones persistidas antes del control de inactividad: el conteo arranca desde ahora.
          if (lastActivityAt === null) {
            set({ lastActivityAt: Date.now() });
          } else if (isSessionIdle(lastActivityAt)) {
            await get().expireIdleSession();
            return;
          }

          set({ isCheckingSession: true });
          try {
            const isNearExpiry = !expiresAt || Date.now() >= expiresAt - 30_000;
            if (isNearExpiry) {
              // refreshSession solo limpia la sesión ante rechazo (401/403).
              // Ante un fallo de red conserva la sesión y el usuario sigue dentro.
              const renewedToken = await get().refreshSession();
              if (!renewedToken) return;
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
          set({ lastActivityAt: Date.now() });
          usePlatformStore.getState().reset();
          useCrmStore.getState().reset();
          useDesignStore.getState().reset();
          useBudgetStore.getState().resetBudgets();
          useCatalogStore.getState().resetCatalog();
          useProjectStore.getState().resetProjects();
          useCostingStore.getState().resetCosting();
          useDailyLogStore.getState().resetLogs();
          useTaskScheduleStore.getState().clear();
          await get().fetchMe(session.accessToken);
        },

        acceptInvitationSession: async (session: AuthSessionResponse) => {
          applySessionPayload(session);
          set({ lastActivityAt: Date.now(), sessionNotice: null });
          usePlatformStore.getState().reset();
          useCrmStore.getState().reset();
          useDesignStore.getState().reset();
          useBudgetStore.getState().resetBudgets();
          useCatalogStore.getState().resetCatalog();
          useProjectStore.getState().resetProjects();
          useCostingStore.getState().resetCosting();
          useDailyLogStore.getState().resetLogs();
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
          useCostingStore.getState().resetCosting();
          useDailyLogStore.getState().resetLogs();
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
            lastActivityAt: null,
          });
        },

        hasPermission: (permission: string) => {
          const perms = get().activeTenant?.permissions || [];
          return perms.includes(permission);
        },

        touchActivity: () => {
          const { isAuthenticated, lastActivityAt } = get();
          if (!isAuthenticated) return;
          const now = Date.now();
          if (lastActivityAt !== null && now - lastActivityAt < SESSION_ACTIVITY_WRITE_THROTTLE_MS) {
            return;
          }
          set({ lastActivityAt: now });
        },

        expireIdleSession: async () => {
          set({ sessionNotice: SESSION_IDLE_NOTICE });
          // logout limpia la sesión local y revoca la familia del refresh token en el backend.
          await get().logout();
        },

        clearSessionNotice: () => {
          set({ sessionNotice: null });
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
        lastActivityAt: state.lastActivityAt,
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
