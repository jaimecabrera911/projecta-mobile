// Equipo asignado a una obra: sin projects.view_all cada usuario solo ve las obras donde está asignado.
import { apiRequest } from '@/lib/api-client';

export interface ProjectTeamMember {
  userId: string;
  name: string;
  email: string;
  area: string | null;
}

export const projectTeamApi = {
  get: (projectId: string) =>
    apiRequest<{ items: ProjectTeamMember[] }>(`/crm/projects/${projectId}/team`, { requiresAuth: true }),
  set: (projectId: string, userIds: string[]) =>
    apiRequest<{ items: ProjectTeamMember[] }>(`/crm/projects/${projectId}/team`, {
      method: 'PUT',
      body: { userIds },
      requiresAuth: true,
    }),
};
