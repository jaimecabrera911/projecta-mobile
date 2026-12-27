import { apiRequest } from '@/services/api-client';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  entityType: 'budget' | 'project';
  entityId: string;
  createdAt: string;
  readAt: string | null;
}

export const notificationsApi = {
  list: () => apiRequest<{ items: AppNotification[]; unread: number }>('/notifications', { requiresAuth: true }),
  read: (id: string) => apiRequest(`/notifications/${id}/read`, { method: 'POST', requiresAuth: true }),
  readAll: () => apiRequest('/notifications/read-all', { method: 'POST', requiresAuth: true }),
};
