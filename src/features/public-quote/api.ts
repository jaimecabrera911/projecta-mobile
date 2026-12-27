import { apiRequest } from '@/services/api-client';

export interface QuoteRequest {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  departmentId?: string;
  cityId?: string;
  projectType: string;
  estimatedBudget?: number;
  notes?: string;
  /** Campo trampa contra robots: las personas lo dejan vacío. */
  website?: string;
}

const path = (code: string) => `/public/quote/${encodeURIComponent(code)}`;

export const publicQuoteApi = {
  getBranch: (code: string) => apiRequest<{ companyName: string; branchName: string }>(path(code)),
  send: (code: string, body: QuoteRequest) => apiRequest<void>(path(code), { method: 'POST', body }),
};
