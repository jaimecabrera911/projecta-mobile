// Comentarios con editor enriquecido sobre tratos del CRM y tareas/subtareas del cronograma.
import { apiRequest } from '@/lib/api-client';

export interface Comment {
  id: string;
  authorId: string | null;
  authorName: string;
  /** HTML saneado por el servidor (p, br, strong, em, u, ul, ol, li, a). */
  body: string;
  createdAt: string;
  updatedAt: string;
  edited: boolean;
}

export type CommentTarget =
  | { kind: 'deal'; dealId: string }
  | { kind: 'task'; projectId: string; taskId: string }
  | { kind: 'expense'; projectId: string; expenseId: string };

const auth = { requiresAuth: true } as const;

export const targetKey = (t: CommentTarget) =>
  t.kind === 'deal' ? `deal:${t.dealId}` : t.kind === 'task' ? `task:${t.taskId}` : `expense:${t.expenseId}`;

const path = (t: CommentTarget) =>
  t.kind === 'deal'
    ? `/crm/deals/${t.dealId}/comments`
    : t.kind === 'task'
      ? `/crm/projects/${t.projectId}/tasks/${t.taskId}/comments`
      : `/crm/projects/${t.projectId}/expenses/${t.expenseId}/comments`;

export const commentsApi = {
  list: (t: CommentTarget) => apiRequest<{ items: Comment[] }>(path(t), auth),
  create: (t: CommentTarget, body: string) => apiRequest<Comment>(path(t), { method: 'POST', body: { body }, ...auth }),
  update: (id: string, body: string) => apiRequest<Comment>(`/comments/${id}`, { method: 'PATCH', body: { body }, ...auth }),
  remove: (id: string) => apiRequest<void>(`/comments/${id}`, { method: 'DELETE', ...auth }),
};
