// src/app/(tabs)/schedule.tsx
// Tab 5: Cronograma Móvil de Hitos y Tareas de Obra.
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { useTaskScheduleStore, type TaskStatus } from '@/stores/task-schedule-store';
import { useProjectStore } from '@/stores/project-store';

export default function ScheduleScreen() {
  const { tasks, updateTaskProgress, addTask } = useTaskScheduleStore();
  const { activeProjectId } = useProjectStore();

  const [filter, setFilter] = useState<string>('all');
  const [modalVisible, setModalVisible] = useState(false);

  // Estados nueva tarea
  const [newTitle, setNewTitle] = useState('');
  const [newChapter, setNewChapter] = useState('02. Mampostería y Cielos');
  const [newStartDate, setNewStartDate] = useState('2026-11-25');
  const [newEndDate, setNewEndDate] = useState('2026-11-30');

  const filterOptions = [
    { value: 'all', label: `Todas (${tasks.length})` },
    { value: 'in_progress', label: 'En Progreso' },
    { value: 'pending', label: 'Pendientes' },
    { value: 'completed', label: 'Completadas' },
  ];

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const overallProgress =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return <Badge label="Completada" variant="success" />;
      case 'in_progress':
        return <Badge label="En Progreso" variant="primary" />;
      case 'delayed':
        return <Badge label="Atrasada" variant="danger" />;
      case 'pending':
      default:
        return <Badge label="Pendiente" variant="neutral" />;
    }
  };

  const handleCreateTask = () => {
    if (!newTitle.trim()) return;
    addTask({
      project_id: activeProjectId,
      title: newTitle.trim(),
      chapter_name: newChapter,
      start_date: newStartDate,
      end_date: newEndDate,
      progress_pct: 0,
      status: 'pending',
    });
    setNewTitle('');
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner de Avance General */}
        <Card style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryLabel}>AVANCE GENERAL DE LA OBRA</Text>
              <Text style={styles.summaryPercent}>{overallProgress}%</Text>
              <Text style={styles.summarySub}>
                {completedCount} de {tasks.length} hitos completados
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setModalVisible(true)}
              style={styles.addTaskBtn}
            >
              <Ionicons name="add" size={18} color={Colors.textInverse} />
              <Text style={styles.addTaskBtnText}>Nueva Tarea</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryTrack}>
            <View style={[styles.summaryFill, { width: `${overallProgress}%` }]} />
          </View>
        </Card>

        {/* Filtro de Estado */}
        <SelectChip
          options={filterOptions}
          selectedValue={filter}
          onSelect={setFilter}
          containerStyle={{ marginBottom: Spacing.sm }}
        />

        {/* Línea de Tiempo Vertical de Hitos */}
        <View style={styles.timelineContainer}>
          {filteredTasks.map((task, index) => {
            const isLast = index === filteredTasks.length - 1;
            const isCompleted = task.status === 'completed';
            const isInProgress = task.status === 'in_progress';

            return (
              <View key={task.id} style={styles.timelineItem}>
                {/* Eje de la Línea de Tiempo */}
                <View style={styles.axisContainer}>
                  <View
                    style={[
                      styles.axisNode,
                      isCompleted
                        ? styles.axisNodeCompleted
                        : isInProgress
                        ? styles.axisNodeInProgress
                        : styles.axisNodePending,
                    ]}
                  >
                    {isCompleted ? (
                      <Ionicons name="checkmark" size={13} color={Colors.textInverse} />
                    ) : (
                      <View style={styles.axisInnerDot} />
                    )}
                  </View>
                  {!isLast && <View style={styles.axisLine} />}
                </View>

                {/* Tarjeta del Hito */}
                <View style={styles.taskCardContainer}>
                  <Card style={styles.taskCard}>
                    <View style={styles.taskHeader}>
                      <View style={{ flex: 1, marginRight: Spacing.xs }}>
                        <Text style={styles.taskChapter}>{task.chapter_name}</Text>
                        <Text style={styles.taskTitle}>{task.title}</Text>
                      </View>
                      {getStatusBadge(task.status)}
                    </View>

                    {/* Fechas */}
                    <View style={styles.dateRow}>
                      <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
                      <Text style={styles.dateText}>
                        {task.start_date} al {task.end_date}
                      </Text>
                    </View>

                    {/* Barra de progreso de la tarea */}
                    <View style={styles.taskProgressRow}>
                      <View style={styles.taskTrack}>
                        <View
                          style={[
                            styles.taskFill,
                            {
                              width: `${task.progress_pct}%`,
                              backgroundColor: isCompleted
                                ? Colors.success
                                : Colors.primary,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.taskPercentText}>{task.progress_pct}%</Text>
                    </View>

                    {/* Selector Rápido de Avance en 1 Toque */}
                    <View style={styles.quickStepRow}>
                      <Text style={styles.quickStepLabel}>Actualizar:</Text>
                      {[0, 25, 50, 75, 100].map((pct) => (
                        <TouchableOpacity
                          key={pct}
                          onPress={() => updateTaskProgress(task.id, pct)}
                          style={[
                            styles.stepChip,
                            task.progress_pct === pct && styles.stepChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.stepChipText,
                              task.progress_pct === pct && styles.stepChipTextActive,
                            ]}
                          >
                            {pct}%
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Card>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Modal Nueva Tarea */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nueva Actividad de Cronograma</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Input
              label="Descripción de la Actividad"
              required
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Ej: Instalación de tubería hidráulica y sanitaria..."
            />

            <Input
              label="Capítulo Asociado"
              value={newChapter}
              onChangeText={setNewChapter}
              placeholder="Ej: 03. Instalaciones Hidráulicas"
            />

            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Input
                  label="Fecha de Inicio"
                  value={newStartDate}
                  onChangeText={setNewStartDate}
                  placeholder="AAAA-MM-DD"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Fecha de Entrega"
                  value={newEndDate}
                  onChangeText={setNewEndDate}
                  placeholder="AAAA-MM-DD"
                />
              </View>
            </View>

            <Button
              label="Crear Actividad"
              variant="primary"
              size="lg"
              onPress={handleCreateTask}
              style={{ marginTop: Spacing.md }}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  summaryCard: {
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.3,
  },
  summaryPercent: {
    ...Typography.display,
    fontSize: 28,
    color: Colors.secondary,
    lineHeight: 34,
  },
  summarySub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  addTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    gap: 4,
  },
  addTaskBtnText: {
    ...Typography.bodyBold,
    fontSize: 12,
    color: Colors.textInverse,
  },
  summaryTrack: {
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
  },
  summaryFill: {
    height: '100%',
    borderRadius: Radii.full,
    backgroundColor: Colors.primary,
  },
  timelineContainer: {
    marginTop: Spacing.xs,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: Spacing.sm,
  },
  axisContainer: {
    width: 24,
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  axisNode: {
    width: 22,
    height: 22,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    zIndex: 2,
  },
  axisNodeCompleted: {
    backgroundColor: Colors.success,
  },
  axisNodeInProgress: {
    backgroundColor: Colors.primary,
  },
  axisNodePending: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.borderMedium,
  },
  axisInnerDot: {
    width: 6,
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.textInverse,
  },
  axisLine: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.borderMedium,
    marginTop: 2,
  },
  taskCardContainer: {
    flex: 1,
  },
  taskCard: {
    padding: Spacing.md,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  taskChapter: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  taskTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginVertical: 4,
  },
  dateText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  taskProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 6,
  },
  taskTrack: {
    flex: 1,
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
  },
  taskFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  taskPercentText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    width: 36,
    textAlign: 'right',
  },
  quickStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  quickStepLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '700',
  },
  stepChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
  },
  stepChipActive: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  stepChipText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepChipTextActive: {
    color: Colors.primaryHover,
  },
  modalContent: {
    flex: 1,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
});
