// Abonos del cliente a una obra (estado de cuenta). Persisten en el backend: /crm/projects/:id/payments.
import { apiRequest } from '@/lib/api-client';

export interface ProjectPayment {
  id: string;
  amount: number;
  method: string;
  date: string;
}

export const projectPaymentsApi = {
  list: (projectId: string) =>
    apiRequest<{ items: ProjectPayment[] }>(`/crm/projects/${projectId}/payments`, { requiresAuth: true }).then((r) => r.items),
  add: (projectId: string, body: { amount: number; method: string; date?: string }) =>
    apiRequest<ProjectPayment>(`/crm/projects/${projectId}/payments`, { method: 'POST', body, requiresAuth: true }),
};
