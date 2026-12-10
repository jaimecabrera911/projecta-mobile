import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Button } from '@/components/ui/Button';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import type { ProjectTask, TaskStatus } from '@/stores/task-schedule-store';
import { KANBAN_STATUSES, STATUS_LABELS } from './kanban-status';

export interface KanbanMoveSheetProps {
  task: ProjectTask | null;
  busy: boolean;
  onSelect: (task: ProjectTask, status: TaskStatus) => void;
  onClose: () => void;
}

export function KanbanMoveSheet({ task, busy, onSelect, onClose }: KanbanMoveSheetProps) {
  return (
    <Modal visible={task !== null} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        {task && (
          <View style={styles.content} testID="schedule-kanban-move-sheet">
            <Text style={styles.title}>Cambiar estado</Text>
            <Text style={styles.subtitle} numberOfLines={2}>{task.title}</Text>
            {KANBAN_STATUSES.filter((status) => status !== task.status).map((status) => (
              <TouchableOpacity
                key={status}
                testID={`schedule-kanban-move-option-${status}`}
                accessibilityRole="button"
                accessibilityLabel={`Mover a ${STATUS_LABELS[status]}`}
                disabled={busy}
                onPress={() => onSelect(task, status)}
                style={styles.option}
              >
                <Text style={styles.optionText}>{STATUS_LABELS[status]}</Text>
              </TouchableOpacity>
            ))}
            <Button testID="schedule-kanban-move-cancel" label="Cancelar" variant="ghost" disabled={busy} onPress={onClose} />
          </View>
        )}
      </ResponsiveModalSurface>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.sm },
  title: { ...Typography.headline, color: Colors.text },
  subtitle: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.sm },
  option: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface },
  optionText: { ...Typography.bodyBold, color: Colors.text },
});
