// Cambios de estado de la obra y su historial.
import { apiRequest } from '@/services/api-client';
import type { ProjectStatus } from './lifecycle';

export interface StatusChange {
  id: string;
  from: ProjectStatus;
  to: ProjectStatus;
  note: string;
  userName?: string;
  createdAt: string;
}

export const statusApi = {
  change: (projectId: string, status: ProjectStatus, note: string) =>
    apiRequest(`/crm/projects/${projectId}/status`, { method: 'POST', requiresAuth: true, body: { status, note } }),
  history: (projectId: string) =>
    apiRequest<{ items: StatusChange[] }>(`/crm/projects/${projectId}/status-history`, { requiresAuth: true }),
};
