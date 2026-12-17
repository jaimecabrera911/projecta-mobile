// Perfil de empresa del tenant activo (datos que también salen en los PDF).
import { apiRequest } from '@/lib/api-client';

export interface CompanyProfile {
  legalName: string | null;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  department: string | null;
  city: string | null;
  tagline: string | null;
  brandColor: string | null;
  documentFooter: string | null;
  hasLogo: boolean;
  logoUpdatedAt: string | null;
}

export interface CompanyTenant {
  id: string;
  name: string;
  status: string;
  createdAt: string;
  role: string;
  profile: CompanyProfile;
}

export type CompanyProfileInput = Partial<Omit<CompanyProfile, 'hasLogo' | 'logoUpdatedAt'>>;

export const companyApi = {
  get: () => apiRequest<CompanyTenant>('/tenants/current', { requiresAuth: true }),
  rename: (name: string) =>
    apiRequest<CompanyTenant>('/tenants/current', { method: 'PATCH', body: { name }, requiresAuth: true }),
  updateProfile: (body: CompanyProfileInput) =>
    apiRequest<CompanyTenant>('/tenants/current/profile', { method: 'PATCH', body, requiresAuth: true }),
  uploadLogo: (contentType: string, dataBase64: string) =>
    apiRequest<CompanyTenant>('/tenants/current/logo', {
      method: 'PUT',
      body: { contentType, dataBase64 },
      requiresAuth: true,
    }),
  deleteLogo: () => apiRequest<CompanyTenant>('/tenants/current/logo', { method: 'DELETE', requiresAuth: true }),
};

export const COMPANY_LOGO_ENDPOINT = '/tenants/current/logo';
