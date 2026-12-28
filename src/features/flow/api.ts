// Acciones del flujo de obra: solicitudes de adicional, aprobación de gastos y entrega.
import { apiRequest } from '@/services/api-client';

const project = (id: string) => `/crm/projects/${id}`;

export interface Closeout {
  deliveredAt: string;
  deliveryNotes: string;
  warrantyMonths: number;
  warrantyUntil: string;
  signerName: string;
  settlement: { contractTotal: number; paidTotal: number; pendingTotal: number };
}

/** Requisitos para entregar la obra; `progressPercent` es null si no hay avance medible. */
export interface CloseoutChecklist {
  progressPercent: number | null;
  openTimeEntries: number;
  pendingChangeOrders: number;
  pendingExpenses: number;
  pendingBalance: number | null;
}

export const flowApi = {
  requestChangeOrder: (projectId: string, body: { title: string; description: string }) =>
    apiRequest(`${project(projectId)}/change-orders/request`, { method: 'POST', requiresAuth: true, body }),
  quoteChangeOrder: (projectId: string, id: string, body: { costAmount: number; saleAmount: number }) =>
    apiRequest(`${project(projectId)}/change-orders/${id}/quote`, { method: 'PUT', requiresAuth: true, body }),
  rejectChangeOrder: (projectId: string, id: string) =>
    apiRequest(`${project(projectId)}/change-orders/${id}/reject`, { method: 'POST', requiresAuth: true }),
  reviewExpense: (projectId: string, id: string, decision: 'approve' | 'reject', reason?: string) =>
    apiRequest(`${project(projectId)}/expenses/${id}/${decision}`, { method: 'POST', requiresAuth: true, body: reason ? { reason } : {} }),
  getCloseout: (projectId: string) =>
    apiRequest<{ closeout: Closeout | null; checklist?: CloseoutChecklist }>(`${project(projectId)}/closeout`, { requiresAuth: true }),
};
