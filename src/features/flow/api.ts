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
    apiRequest<{ closeout: Closeout | null }>(`${project(projectId)}/closeout`, { requiresAuth: true }),
  closeProject: (
    projectId: string,
    body: { deliveryNotes: string; warrantyMonths: number; signerName: string; signerIdNumber: string; clientSignature: string }
  ) => apiRequest(`${project(projectId)}/closeout`, { method: 'POST', requiresAuth: true, body }),
};
