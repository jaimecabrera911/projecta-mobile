// src/stores/role-store.ts
// Gestión reactiva de roles de usuario y permisos contextuales para ObraFlow.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'admin' | 'resident' | 'supervisor' | 'client';

export interface RoleConfig {
  id: UserRole;
  name: string;
  label: string;
  badgeText: string;
  avatar: string;
  badgeBg: string;
  badgeColor: string;
  description: string;
  canViewFinancialMargins: boolean;
  canEditBudgets: boolean;
  canRegisterFieldExpenses: boolean;
  isFieldOnly: boolean;
}

export const ROLES_CONFIG: Record<UserRole, RoleConfig> = {
  admin: {
    id: 'admin',
    name: 'Carlos Mendoza',
    label: 'Administrador / Contratista General',
    badgeText: 'Admin',
    avatar: 'CM',
    badgeBg: '#FFF7ED',
    badgeColor: '#EA580C',
    description: 'Acceso total a finanzas, márgenes comerciales, catálogo, presupuestos y CRM.',
    canViewFinancialMargins: true,
    canEditBudgets: true,
    canRegisterFieldExpenses: true,
    isFieldOnly: false,
  },
  resident: {
    id: 'resident',
    name: 'Ing. Mateo Gómez',
    label: 'Residente de Obra',
    badgeText: 'Residente',
    avatar: 'MG',
    badgeBg: '#EFF6FF',
    badgeColor: '#1D4ED8',
    description: 'Operación en sitio: registro de compras, bitácora y visitas. Sin acceso a márgenes ni precios de venta.',
    canViewFinancialMargins: false,
    canEditBudgets: false,
    canRegisterFieldExpenses: true,
    isFieldOnly: true,
  },
  supervisor: {
    id: 'supervisor',
    name: 'Maestro Pedro Flórez',
    label: 'Maestro de Obra',
    badgeText: 'Maestro',
    avatar: 'PF',
    badgeBg: '#FEF3C7',
    badgeColor: '#B45309',
    description: 'Control de cuadrillas y captura ultra-rápida de fotos de recibos en obra.',
    canViewFinancialMargins: false,
    canEditBudgets: false,
    canRegisterFieldExpenses: true,
    isFieldOnly: true,
  },
  client: {
    id: 'client',
    name: 'Dra. Valentina Castro',
    label: 'Cliente Final',
    badgeText: 'Cliente',
    avatar: 'VC',
    badgeBg: '#ECFDF5',
    badgeColor: '#047857',
    description: 'Portal de cliente: aprobación de propuestas, estado de cuenta y fotos de avance autorizadas.',
    canViewFinancialMargins: false,
    canEditBudgets: false,
    canRegisterFieldExpenses: false,
    isFieldOnly: false,
  },
};

interface RoleState {
  activeRole: UserRole;
  roleConfig: RoleConfig;
  setActiveRole: (role: UserRole) => void;
}

export const useRoleStore = create<RoleState>()(
  persist(
    (set) => ({
      activeRole: 'admin',
      roleConfig: ROLES_CONFIG.admin,
      setActiveRole: (role: UserRole) => {
        const config = ROLES_CONFIG[role] || ROLES_CONFIG.admin;
        set({ activeRole: role, roleConfig: config });
      },
    }),
    {
      name: 'obraflow_role_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
