// Portal del cliente: endpoints públicos por token y gestión del enlace (autenticada).
import { apiRequest } from '@/services/api-client';

export interface PortalSignature {
  signerName: string;
  signerIdNumber: string;
  signaturePng: string;
  termsAccepted: true;
}

export interface PortalData {
  company: { name: string };
  client: { name: string };
  proposal: null | {
    budgetId: string;
    code?: string;
    title: string;
    status: string;
    signedAt?: string | null;
    changesRequestedAt?: string | null;
    signerName?: string | null;
    chapters: {
      name: string;
      items: { description: string; unit: string; quantity: number; unitPrice: number; total: number }[];
    }[];
    subtotal: number;
    taxLabel: string;
    taxAmount: number;
    total: number;
    paymentAgreements: { description: string; percentage: number; amount: number }[];
  };
  project: null | { id: string; name: string; address: string; status: string; progressPct: number };
  balance: null | {
    contractTotal: number;
    paidTotal: number;
    pendingTotal: number;
    payments: { date: string; method: string; amount: number; reference?: string | null }[];
  };
  changeOrders: {
    id: string;
    title: string;
    description: string;
    saleAmount: number;
    status: string;
    approvedAt?: string | null;
  }[];
  closeout?: null | { deliveredAt: string; deliveryNotes: string; warrantyUntil: string; signerName: string };
  dailyLogs: {
    id: string;
    date: string;
    weather: string;
    notes: string;
    photos: { id: string; url: string; caption?: string | null }[];
  }[];
}

const path = (token: string) => `/public/portal/${encodeURIComponent(token)}`;

export const portalApi = {
  get: (token: string) => apiRequest<PortalData>(path(token)),
  signProposal: (token: string, body: PortalSignature) =>
    apiRequest<PortalData>(`${path(token)}/sign-proposal`, { method: 'POST', body }),
  signChangeOrder: (token: string, changeOrderId: string, body: PortalSignature) =>
    apiRequest<PortalData>(`${path(token)}/change-orders/${changeOrderId}/sign`, { method: 'POST', body }),
  requestChanges: (token: string, body: { name: string; comment: string }) =>
    apiRequest(`${path(token)}/request-changes`, { method: 'POST', body }),
  rejectChangeOrder: (token: string, changeOrderId: string, body: { name: string; comment: string }) =>
    apiRequest(`${path(token)}/change-orders/${changeOrderId}/reject`, { method: 'POST', body }),
};

export type PortalTarget = { budgetId: string } | { projectId: string };

export const createPortalLink = (target: PortalTarget) =>
  apiRequest<{ token: string; expiresAt: string }>(
    'budgetId' in target ? `/budgets/${target.budgetId}/portal-link` : `/crm/projects/${target.projectId}/portal-link`,
    { method: 'POST', requiresAuth: true }
  );
