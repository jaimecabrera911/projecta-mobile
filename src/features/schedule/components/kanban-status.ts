import type { TaskStatus } from '@/stores/task-schedule-store';
import type { BadgeVariant } from '@/components/ui/Badge';

export const KANBAN_STATUSES: TaskStatus[] = ['pending', 'in_progress', 'completed', 'delayed'];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
  delayed: 'Atrasada',
};

export const STATUS_EMPTY_COPY: Record<TaskStatus, string> = {
  pending: 'Las nuevas tareas aparecerán aquí.',
  in_progress: 'Mueve tareas aquí para comenzar a trabajar.',
  completed: 'Las tareas finalizadas aparecerán aquí.',
  delayed: 'Las tareas vencidas aparecerán aquí.',
};

export function statusBadgeVariant(status: TaskStatus): BadgeVariant {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'primary';
  if (status === 'delayed') return 'danger';
  return 'neutral';
}
