import type { ProjectTask } from '@/stores/task-schedule-store';

export interface DetailScope {
  projectId: string;
  sessionKey: string;
  detailTaskId: string | null;
}

export interface DetailStoreSnapshot {
  projectId: string;
  sessionKey: string;
  tasks: ProjectTask[];
}

export function isRootOfProject(tasks: ProjectTask[], taskId: string, projectId: string) {
  return tasks.some((task) => task.id === taskId && task.projectId === projectId && !task.parentId);
}

export function rootTasks(tasks: ProjectTask[]) {
  return tasks.filter((task) => !task.parentId);
}

export function overallProgress(tasks: ProjectTask[]) {
  const roots = rootTasks(tasks);
  return roots.length ? Math.round(roots.reduce((total, task) => total + task.progressPct, 0) / roots.length) : 0;
}

export function hasSubtasks(tasks: ProjectTask[], taskId: string) {
  return tasks.some((task) => task.parentId === taskId);
}

export function resolveDetailReturn(
  scope: DetailScope,
  activeProjectId: string,
  canView: boolean,
  current: DetailStoreSnapshot
): { action: 'detail' } | { action: 'close' } {
  const taskId = scope.detailTaskId;
  if (!taskId) return { action: 'close' };
  if (!canView || activeProjectId !== scope.projectId) return { action: 'close' };
  if (current.projectId !== scope.projectId || current.sessionKey !== scope.sessionKey) return { action: 'close' };
  if (!isRootOfProject(current.tasks, taskId, scope.projectId)) return { action: 'close' };
  return { action: 'detail' };
}

export function resolveSubtaskParent(
  task: ProjectTask | null | undefined,
  anchorId: string | null,
  projectId: string,
  tasks: ProjectTask[]
): string | null {
  if (!anchorId || !task || task.projectId !== projectId) return null;
  if (task.id === anchorId && !task.parentId) return task.id;
  if (task.parentId === anchorId && isRootOfProject(tasks, anchorId, projectId)) return anchorId;
  return null;
}
