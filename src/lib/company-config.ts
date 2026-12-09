// src/lib/company-config.ts
// Identidad del emisor en documentos formales (propuestas y estados de cuenta).
//
// Prioridad:
//   1. Razón social del tenant activo (datos reales de la empresa en sesión).
//   2. Variables de entorno EXPO_PUBLIC_COMPANY_NAME / EXPO_PUBLIC_COMPANY_TAX_ID.
//   3. Valores por defecto de la plataforma.

export interface CompanyIdentity {
  name: string;
  taxId: string | null;
  tagline: string;
}

const DEFAULT_COMPANY_NAME = 'ObraFlow Constructores SAS';
const DEFAULT_COMPANY_TAX_ID = '901.458.293-1';
const DEFAULT_TAGLINE = 'Plataforma de Presupuestos y Gestión de Obra';

export const COMPANY_NAME = process.env.EXPO_PUBLIC_COMPANY_NAME?.trim() || DEFAULT_COMPANY_NAME;
export const COMPANY_TAX_ID = process.env.EXPO_PUBLIC_COMPANY_TAX_ID?.trim() || DEFAULT_COMPANY_TAX_ID;
export const COMPANY_TAGLINE = process.env.EXPO_PUBLIC_COMPANY_TAGLINE?.trim() || DEFAULT_TAGLINE;

/**
 * Resuelve la identidad del emisor. El NIT solo se muestra cuando el nombre
 * corresponde a la plataforma (o cuando la empresa lo configuró por env),
 * porque un NIT de la plataforma no pertenece a otro tenant.
 */
export function resolveCompanyIdentity(tenantName?: string | null): CompanyIdentity {
  const trimmed = tenantName?.trim();
  const isPlatformName = !trimmed || trimmed === DEFAULT_COMPANY_NAME || trimmed === COMPANY_NAME;

  return {
    name: trimmed || COMPANY_NAME,
    taxId: isPlatformName ? COMPANY_TAX_ID : null,
    tagline: COMPANY_TAGLINE,
  };
}
