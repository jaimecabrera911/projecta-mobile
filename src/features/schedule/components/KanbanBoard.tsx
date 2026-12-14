import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import type { ProjectTask, TaskStatus } from '@/stores/task-schedule-store';
import { KanbanCard } from './KanbanCard';
import { KANBAN_STATUSES, STATUS_EMPTY_COPY, STATUS_LABELS } from './kanban-status';

export interface KanbanBoardProps {
  tasks: ProjectTask[];
  projectId: string;
  sessionKey: string;
  canWrite: boolean;
  isSaving: boolean;
  onOpenDetail: (task: ProjectTask) => void;
  onOpenCreate: (parentId: string | null) => void;
  onOpenEdit: (task: ProjectTask) => void;
  onDelete: (task: ProjectTask) => void;
  onMove: (taskId: string, status: TaskStatus, beforeId: string | null) => Promise<void>;
}

function compareTasks(a: ProjectTask, b: ProjectTask) {
  return a.position - b.position || a.id.localeCompare(b.id);
}

export function KanbanBoard({ tasks, projectId, canWrite, isSaving, onOpenDetail, onMove }: KanbanBoardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draggedTask, setDraggedTask] = useState<ProjectTask | null>(null);
  const [dropStatus, setDropStatus] = useState<TaskStatus | null>(null);
  const { width } = useWindowDimensions();
  const columnWidth = Math.min(Math.max(width * 0.8, 260), 340);

  const scopedTasks = useMemo(() => tasks.filter((task) => task.projectId === projectId), [tasks, projectId]);
  const roots = useMemo(() => scopedTasks.filter((task) => !task.parentId), [scopedTasks]);
  const subtasksByParent = useMemo(() => {
    const map = new Map<string, ProjectTask[]>();
    for (const task of scopedTasks) {
      if (!task.parentId) continue;
      const list = map.get(task.parentId) ?? [];
      list.push(task);
      map.set(task.parentId, list);
    }
    for (const list of map.values()) list.sort(compareTasks);
    return map;
  }, [scopedTasks]);

  const columns = useMemo(
    () => KANBAN_STATUSES.map((status) => ({
      status,
      items: roots.filter((task) => task.status === status).sort(compareTasks),
    })),
    [roots]
  );

  const locked = busy || isSaving;

  const handleMove = async (task: ProjectTask, status: TaskStatus) => {
    if (locked || task.status === status) return;
    if (!canWrite) {
      setError('No tienes permiso para modificar el cronograma.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onMove(task.id, status, null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo mover la tarea.');
    } finally {
      setBusy(false);
    }
  };

  const handleDrop = async (status: TaskStatus, taskId: string) => {
    const task = roots.find((item) => item.id === taskId);
    if (!task || task.status === status || locked) return;
    setDragStatus(null);
    setDropStatus(null);
    await handleMove(task, status);
  };

  const setDragStatus = (task: ProjectTask | null) => setDraggedTask(task);

  return (
    <View style={styles.container} testID="schedule-kanban">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.columns}
        testID="schedule-kanban-columns"
      >
        {columns.map(({ status, items }) => {
          const column = (
            <View style={[styles.column, { width: columnWidth }, dropStatus === status && styles.columnDropTarget]} testID={`schedule-kanban-column-${status}`}>
              <View style={styles.columnHeader}>
                <Text style={styles.columnTitle}>{STATUS_LABELS[status]}</Text>
                <View style={styles.countPill}>
                  <Text style={styles.countText} testID={`schedule-kanban-count-${status}`}>{items.length}</Text>
                </View>
              </View>
              {items.length === 0 ? (
                <Text style={styles.emptyText}>{STATUS_EMPTY_COPY[status]}</Text>
              ) : (
                items.map((task) => (
                  <KanbanCard
                    key={task.id}
                    task={task}
                    subtasks={subtasksByParent.get(task.id) ?? []}
                    canWrite={canWrite}
                    disabled={locked}
                    onOpen={onOpenDetail}
                    onDragStart={setDragStatus}
                    onDragEnd={() => { setDragStatus(null); setDropStatus(null); }}
                  />
                ))
              )}
            </View>
          );
          if (Platform.OS !== 'web') return <View key={status}>{column}</View>;
          return React.createElement('div', {
            key: status,
            onDragOver: (event: any) => {
              event.preventDefault();
              if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
              setDropStatus(status);
            },
            onDragLeave: () => setDropStatus(null),
            onDrop: (event: any) => {
              event.preventDefault();
              const taskId = event.dataTransfer?.getData('text/plain') || draggedTask?.id;
              if (taskId) void handleDrop(status, taskId);
            },
            style: { width: columnWidth, flexShrink: 0 },
          }, column);
        })}
      </ScrollView>

      {error && <Text testID="schedule-kanban-error" style={styles.errorText}>{error}</Text>}
      {!canWrite && <Text style={styles.hintText}>Tienes acceso de solo lectura al cronograma.</Text>}

    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.lg },
  columns: { gap: Spacing.md, paddingBottom: Spacing.sm },
  column: { backgroundColor: Colors.surfaceSubtle, borderRadius: Radii.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.sm, minHeight: 160 },
  columnDropTarget: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  columnHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xs, paddingVertical: Spacing.xs, marginBottom: Spacing.sm },
  columnTitle: { ...Typography.bodyBold, color: Colors.text },
  countPill: { minWidth: 28, height: 24, borderRadius: Radii.full, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xs, borderWidth: 1, borderColor: Colors.border },
  countText: { ...Typography.caption, color: Colors.text, fontWeight: '700' },
  emptyText: { ...Typography.caption, color: Colors.textMuted, textAlign: 'center', paddingVertical: Spacing.lg },
  hintText: { ...Typography.caption, color: Colors.textSecondary, marginTop: Spacing.sm },
  errorText: { ...Typography.body, color: Colors.dangerDark, marginTop: Spacing.sm },
});
