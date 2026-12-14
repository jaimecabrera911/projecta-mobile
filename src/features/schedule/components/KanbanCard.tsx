import React, { useMemo } from 'react';
import { PanResponder, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Badge } from '@/components/ui/Badge';
import type { ProjectTask, TaskStatus } from '@/stores/task-schedule-store';
import { initialsOf, resolveAssigneeName } from './schedule-assignees';
import { STATUS_LABELS, statusBadgeVariant } from './kanban-status';

export interface KanbanCardProps {
  task: ProjectTask;
  subtasks: ProjectTask[];
  canWrite: boolean;
  disabled: boolean;
  onOpen: (task: ProjectTask) => void;
  onDragStart?: (task: ProjectTask) => void;
  onDragEnd?: () => void;
  onSwipe?: (task: ProjectTask, direction: 'left' | 'right') => void;
}

const PROGRESS_COLOR: Record<TaskStatus, string> = {
  pending: Colors.textMuted,
  in_progress: Colors.primary,
  completed: Colors.success,
  delayed: Colors.danger,
};

export function KanbanCard({ task, subtasks, canWrite, disabled, onOpen, onDragStart, onDragEnd, onSwipe }: KanbanCardProps) {
  const progress = Math.max(0, Math.min(100, Math.round(task.progressPct)));
  const panHandlers = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Platform.OS !== 'web' && canWrite && !disabled && Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderRelease: (_, gesture) => {
      if (Math.abs(gesture.dx) >= 80) onSwipe?.(task, gesture.dx > 0 ? 'right' : 'left');
    },
  }).panHandlers, [canWrite, disabled, onSwipe, task]);
  const assignee = resolveAssigneeName(task.id);
  const doneCount = subtasks.filter((child) => child.status === 'completed').length;

  const content = (
    <View {...panHandlers} style={styles.card} testID={`schedule-kanban-card-${task.id}`}>
      <TouchableOpacity
        testID={`schedule-kanban-card-open-${task.id}`}
        accessibilityRole="button"
        accessibilityLabel={`Abrir detalle de ${task.title}`}
        onPress={() => onOpen(task)}
        style={styles.body}
      >
        <View style={styles.topRow}>
          <Badge label={STATUS_LABELS[task.status]} variant={statusBadgeVariant(task.status)} size="sm" />
          <Text style={styles.percent}>{progress}%</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>{task.title}</Text>
        <Text style={styles.dates}>{task.startDate} al {task.endDate}</Text>
        <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress }}>
          <View style={[styles.fill, { width: `${progress}%`, backgroundColor: PROGRESS_COLOR[task.status] }]} />
        </View>
        <View style={styles.footer}>
          {assignee ? (
            <View style={styles.assignee}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{initialsOf(assignee)}</Text></View>
              <Text style={styles.assigneeName} numberOfLines={1}>{assignee}</Text>
            </View>
          ) : <View style={styles.assignee} />}
          <Text style={styles.subtasks}>{subtasks.length ? `Subtareas ${doneCount}/${subtasks.length}` : 'Sin subtareas'}</Text>
        </View>
      </TouchableOpacity>

    </View>
  );

  if (Platform.OS !== 'web' || !canWrite || disabled) return content;
  return React.createElement('div', {
    draggable: true,
    onDragStart: (event: any) => {
      event.dataTransfer?.setData('text/plain', task.id);
      event.dataTransfer?.setData('application/json', JSON.stringify({ taskId: task.id, status: task.status }));
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      onDragStart?.(task);
    },
    onDragEnd,
    'data-testid': `schedule-kanban-draggable-${task.id}`,
    style: { cursor: 'grab', userSelect: 'none', WebkitUserDrag: 'element' },
  }, content);
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.sm, overflow: 'hidden' },
  body: { padding: Spacing.md, gap: Spacing.xs },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  percent: { ...Typography.caption, color: Colors.text, fontWeight: '700' },
  title: { ...Typography.bodyBold, color: Colors.text, marginTop: Spacing.xs },
  dates: { ...Typography.caption, color: Colors.textMuted },
  track: { height: 6, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden', marginTop: Spacing.xs },
  fill: { height: '100%', borderRadius: Radii.full },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.xs },
  assignee: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexShrink: 1 },
  avatar: { width: 24, height: 24, borderRadius: Radii.full, backgroundColor: Colors.primarySubtle, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 10, fontWeight: '700', color: Colors.primaryHover },
  assigneeName: { ...Typography.caption, color: Colors.textSecondary, flexShrink: 1 },
  subtasks: { ...Typography.caption, color: Colors.textSecondary },
});
