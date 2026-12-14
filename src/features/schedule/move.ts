import type { ScheduleTask } from '@/lib/crm-api';

export function moveTaskOptimistically(tasks: ScheduleTask[], taskId: string, status: ScheduleTask['status'], beforeId: string | null): ScheduleTask[] {
  const task = tasks.find((item) => item.id === taskId && !item.parentId);
  if (!task) return tasks;

  const roots = tasks.filter((item) => !item.parentId && item.id !== taskId);
  const destination = roots.filter((item) => item.status === status);
  const beforeIndex = beforeId ? destination.findIndex((item) => item.id === beforeId) : -1;
  const moved = { ...task, status };
  destination.splice(beforeIndex < 0 ? destination.length : beforeIndex, 0, moved);

  const positions = new Map(destination.map((item, index) => [item.id, index]));
  return tasks.map((item) => {
    if (item.id === taskId) return { ...moved, position: positions.get(taskId) ?? item.position };
    if (!item.parentId && item.status === status) return { ...item, position: positions.get(item.id) ?? item.position };
    return item;
  });
}
