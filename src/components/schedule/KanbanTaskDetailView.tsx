import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Button } from '@/components/ui/Button';
import { SearchableSelect, type SearchableSelectOption } from '@/components/ui/SearchableSelect';
import type { ProjectTask, TaskStatus } from '@/stores/task-schedule-store';
import { initialsOf } from './schedule-assignees';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { CommentsThread } from '@/features/comments/components/CommentsThread';

export interface KanbanTaskDetailViewProps {
  task: ProjectTask;
  subtasks: ProjectTask[];
  canWrite: boolean;
  isSaving: boolean;
  onClose: () => void;
  onEdit: (task: ProjectTask) => void;
  onDelete: (task: ProjectTask) => void;
  onAddSubtask: () => void;
  onSelectSubtask?: (subtask: ProjectTask) => void;
  onBackToParent?: () => void;
  onSaveDescription: (html: string | null) => Promise<void>;
  assigneeOptions?: SearchableSelectOption[];
  onChangeAssignee?: (assigneeId: string | null) => Promise<void> | void;
  /** Guarda el avance de una tarea o subtarea (solo se llama cuando no tiene subtareas). */
  onChangeProgress?: (task: ProjectTask, progressPct: number) => Promise<void> | void;
}

const PROGRESS_STEP = 10;
const PROGRESS_PRESETS = [0, 25, 50, 75, 100];

/** Control −/+ de avance con áreas táctiles de 48 dp. `testIdBase` identifica el control en pruebas. */
function ProgressStepper({
  testIdBase,
  value,
  disabled,
  label,
  onChange,
}: {
  testIdBase: string;
  value: number;
  disabled: boolean;
  label?: string;
  onChange: (next: number) => void;
}) {
  const current = Math.max(0, Math.min(100, Math.round(value)));
  // null: sin edición en curso; se muestra el valor guardado. Se confirma al salir del campo o con Enter.
  const [typed, setTyped] = useState<string | null>(null);
  const commitTyped = () => {
    if (typed === null) return;
    const next = Math.max(0, Math.min(100, parseInt(typed, 10)));
    setTyped(null);
    if (Number.isFinite(next) && next !== current) onChange(next);
  };
  const canDecrease = !disabled && current > 0;
  const canIncrease = !disabled && current < 100;
  return (
    <View>
    <View style={styles.presets}>
      {PROGRESS_PRESETS.map((preset) => (
        <TouchableOpacity
          key={preset}
          testID={`${testIdBase}-preset-${preset}`}
          accessibilityRole="button"
          accessibilityLabel={`Avance ${preset} por ciento`}
          accessibilityState={{ selected: current === preset, disabled }}
          disabled={disabled}
          onPress={() => current !== preset && onChange(preset)}
          style={[styles.preset, current === preset && styles.presetActive, disabled && styles.disabled]}
        >
          <Text style={[styles.presetText, current === preset && styles.presetTextActive]}>{preset}%</Text>
        </TouchableOpacity>
      ))}
    </View>
    <View style={styles.stepper} testID={testIdBase}>
      {label ? <Text style={styles.stepperLabel}>{label}</Text> : <View style={styles.stepperSpacer} />}
      <TouchableOpacity
        testID={`${testIdBase}-dec`}
        accessibilityRole="button"
        accessibilityLabel="Reducir avance"
        accessibilityState={{ disabled: !canDecrease }}
        disabled={!canDecrease}
        onPress={() => onChange(Math.max(0, current - PROGRESS_STEP))}
        style={[styles.stepperBtn, !canDecrease && styles.disabled]}
      >
        <Ionicons name="remove" size={20} color={Colors.text} />
      </TouchableOpacity>
      <View style={styles.stepperInputWrap}>
        <TextInput
          testID={`${testIdBase}-input`}
          accessibilityLabel="Avance en porcentaje"
          value={typed ?? String(current)}
          editable={!disabled}
          keyboardType="number-pad"
          maxLength={3}
          selectTextOnFocus
          onChangeText={(t) => setTyped(t.replace(/[^0-9]/g, ""))}
          onBlur={commitTyped}
          onSubmitEditing={commitTyped}
          style={styles.stepperInput}
        />
        <Text style={styles.stepperValue}>%</Text>
      </View>
      <TouchableOpacity
        testID={`${testIdBase}-inc`}
        accessibilityRole="button"
        accessibilityLabel="Aumentar avance"
        accessibilityState={{ disabled: !canIncrease }}
        disabled={!canIncrease}
        onPress={() => onChange(Math.min(100, current + PROGRESS_STEP))}
        style={[styles.stepperBtn, !canIncrease && styles.disabled]}
      >
        <Ionicons name="add" size={20} color={Colors.text} />
      </TouchableOpacity>
    </View>
    </View>
  );
}

const statusLabels: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  completed: 'Completada',
  delayed: 'Atrasada',
};

const statusTone: Record<TaskStatus, { bg: string; fg: string }> = {
  pending: { bg: Colors.surfaceSubtle, fg: Colors.textSecondary },
  in_progress: { bg: Colors.infoLight, fg: Colors.info },
  completed: { bg: Colors.successLight, fg: Colors.successDark },
  delayed: { bg: Colors.dangerLight, fg: Colors.dangerDark },
};

function StatusPill({ status, testID }: { status: TaskStatus; testID?: string }) {
  const tone = statusTone[status] ?? statusTone.pending;
  return (
    <View testID={testID} style={[styles.pill, { backgroundColor: tone.bg }]}>
      <Text style={[styles.pillText, { color: tone.fg }]}>{statusLabels[status] ?? status}</Text>
    </View>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <View style={styles.avatar} accessibilityLabel={`Responsable ${name}`}>
      <Text style={styles.avatarText}>{initialsOf(name)}</Text>
    </View>
  );
}

function FieldLabel({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.fieldLabel}>
      <Ionicons name={icon} size={18} color={Colors.text} />
      <Text style={styles.fieldLabelText}>{label}</Text>
    </View>
  );
}

function ProgressBar({ value, tone }: { value: number; tone: string }) {
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: tone }]} />
    </View>
  );
}

function progressTone(status: TaskStatus) {
  if (status === 'completed') return Colors.success;
  if (status === 'delayed') return Colors.danger;
  if (status === 'in_progress') return Colors.primary;
  return Colors.borderMedium;
}

export function KanbanTaskDetailView({ task, subtasks, canWrite, isSaving, onClose, onEdit, onDelete, onAddSubtask, onSelectSubtask, onBackToParent, onSaveDescription, assigneeOptions, onChangeAssignee, onChangeProgress }: KanbanTaskDetailViewProps) {
  const hasChildren = subtasks.length > 0;
  const canEditProgress = Boolean(onChangeProgress) && !hasChildren;
  const assignee = task.assignee?.name ?? null;
  const savedHtml = task.description ?? '';
  // draft === null: sin cambios pendientes. Al guardar se vuelve a null tras confirmar el API.
  const [draft, setDraft] = useState<string | null>(null);
  const dirty = draft !== null && draft !== savedHtml;

  const saveDescription = async () => {
    if (draft === null || !dirty || isSaving) return;
    await onSaveDescription(draft.trim() === '' ? null : draft);
    setDraft(null);
  };
  return (
    <ScrollView contentContainerStyle={styles.content} testID="schedule-kanban-detail">
      {task.parentId && onBackToParent && (
        <TouchableOpacity accessibilityRole="button" onPress={onBackToParent} style={styles.backLink}>
          <Ionicons name="arrow-back" size={16} color={Colors.primaryHover} />
          <Text style={styles.backLinkText}>Volver a tarea principal</Text>
        </TouchableOpacity>
      )}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="time-outline" size={34} color={Colors.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={2}>{task.title}</Text>
          <Text style={styles.meta}>{task.startDate} al {task.endDate}</Text>
        </View>
        <StatusPill status={task.status} testID="schedule-kanban-detail-status" />
        <TouchableOpacity testID="schedule-kanban-detail-close-icon" accessibilityRole="button" accessibilityLabel="Cerrar detalle" onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      <View style={styles.progressBlock} testID="schedule-kanban-detail-progress">
        <FieldLabel
          icon="stats-chart-outline"
          label={hasChildren ? 'Avance (promedio de subtareas)' : 'Avance'}
        />
        {canEditProgress && onChangeProgress ? (
          <ProgressStepper
            testIdBase="schedule-kanban-detail-progress-stepper"
            value={task.progressPct}
            disabled={isSaving}
            onChange={(next) => { void onChangeProgress(task, next); }}
          />
        ) : (
          <Text style={styles.progressValue}>{Math.round(task.progressPct)}%</Text>
        )}
        <ProgressBar value={task.progressPct} tone={progressTone(task.status)} />
      </View>

      <View style={styles.fieldRow}>
        <View style={styles.fieldHalf}>
          <FieldLabel icon="person-outline" label="Responsable" />
          {canWrite && assigneeOptions && onChangeAssignee ? (
            <SearchableSelect
              testID="schedule-kanban-detail-assignee-select"
              label=""
              options={assigneeOptions}
              value={task.assignee?.id ?? ''}
              placeholder="Buscar usuario del tenant..."
              disabled={isSaving}
              onChange={(val) => { void onChangeAssignee(val || null); }}
            />
          ) : assignee ? (
            <View style={styles.selectBox} testID="schedule-kanban-detail-assignee">
              <Avatar name={assignee} />
              <Text style={styles.selectText} numberOfLines={1}>{assignee}</Text>
              <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
            </View>
          ) : (
            <View style={styles.selectBox}>
              <Text style={styles.placeholderText}>Sin asignar</Text>
            </View>
          )}
        </View>
        <View style={styles.fieldHalf}>
          <FieldLabel icon="calendar-outline" label="Fecha inicial - final" />
          <TouchableOpacity
            testID="schedule-kanban-detail-dates"
            accessibilityRole="button"
            accessibilityLabel="Editar fechas de la tarea"
            disabled={!canWrite || isSaving}
            onPress={() => onEdit(task)}
            style={styles.selectBox}
          >
            <Ionicons name="calendar-outline" size={18} color={Colors.text} />
            <Text style={styles.selectText} numberOfLines={1}>{task.startDate} - {task.endDate}</Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <FieldLabel icon="document-text-outline" label="Descripción (opcional)" />
      <RichTextEditor
        key={task.id}
        testID="schedule-kanban-detail-description"
        initialHtml={savedHtml}
        readOnly={!canWrite || isSaving}
        onChange={(html) => setDraft(html)}
      />
      {canWrite && (
        <Button
          testID="schedule-kanban-detail-save-description"
          label={isSaving ? 'Guardando...' : 'Guardar descripción'}
          disabled={!dirty || isSaving}
          loading={isSaving}
          onPress={() => void saveDescription()}
        />
      )}

      {!task.parentId && (
        <>
          <View style={styles.sectionHead}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name="layers-outline" size={22} color={Colors.text} />
          <Text style={styles.sectionTitle}>Subtareas ({subtasks.length})</Text>
        </View>
        {canWrite && (
          <TouchableOpacity
            testID="schedule-kanban-detail-add-subtask"
            accessibilityRole="button"
            accessibilityLabel="Agregar subtarea"
            disabled={isSaving}
            onPress={onAddSubtask}
            style={[styles.addButton, isSaving && styles.disabled]}
          >
            <Ionicons name="add" size={18} color={Colors.primary} />
            <Text style={styles.addButtonText}>Agregar subtarea</Text>
          </TouchableOpacity>
        )}
      </View>

      {subtasks.length === 0 && <Text style={styles.emptyText}>Sin subtareas. Agrega una para desglosar el trabajo de esta tarea.</Text>}
      {subtasks.map((child) => {
        const childAssignee = child.assignee?.name ?? null;
        return (
          <View style={styles.subtaskCard} key={child.id} testID={`schedule-kanban-subtask-${child.id}`}>
            <View style={styles.subtaskTop}>
              <TouchableOpacity
                testID={`schedule-kanban-subtask-open-${child.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Ver detalle de subtarea ${child.title}`}
                onPress={() => (onSelectSubtask ? onSelectSubtask(child) : onEdit(child))}
                style={styles.subtaskBody}
              >
                <Text style={styles.subtaskTitle} numberOfLines={2}>{child.title}</Text>
                <View style={styles.subtaskMetaRow}>
                  <Ionicons name="calendar-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.subtaskMeta}>{child.startDate} al {child.endDate}</Text>
                  <Text style={[styles.subtaskMeta, { color: Colors.primary, fontWeight: '700' }]}>{child.progressPct}%</Text>
                </View>
                {childAssignee && (
                  <View style={styles.subtaskAssignee} testID={`schedule-kanban-subtask-assignee-${child.id}`}>
                    <Avatar name={childAssignee} />
                    <Text style={styles.subtaskAssigneeName} numberOfLines={1}>{childAssignee}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <StatusPill status={child.status} />
              {canWrite && (
                <View style={styles.subtaskActions}>
                  <TouchableOpacity
                    testID={`schedule-kanban-subtask-delete-${child.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar subtarea ${child.title}`}
                    onPress={() => onDelete(child)}
                    style={styles.iconButton}
                  >
                    <Ionicons name="trash-outline" size={20} color={Colors.dangerDark} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
            {onChangeProgress ? (
              <ProgressStepper
                testIdBase={`schedule-kanban-subtask-progress-${child.id}`}
                label="Avance"
                value={child.progressPct}
                disabled={isSaving}
                onChange={(next) => { void onChangeProgress(child, next); }}
              />
            ) : null}
            <ProgressBar value={child.progressPct} tone={progressTone(child.status)} />
          </View>
        );
      })}
        </>
      )}

      <CommentsThread key={`comments-${task.id}`} testID="schedule-kanban-detail-comments" target={{ kind: 'task', projectId: task.projectId, taskId: task.id }} />

      <View style={styles.footer}>
        {canWrite && (
          <Button
            testID="schedule-kanban-detail-delete"
            label="Eliminar tarea"
            variant="danger"
            disabled={isSaving}
            onPress={() => onDelete(task)}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.xs },
  preset: {
    minHeight: 48, minWidth: 48, paddingHorizontal: Spacing.sm, alignItems: 'center', justifyContent: 'center',
    borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface,
  },
  presetActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  presetText: { ...Typography.caption, fontWeight: '700', color: Colors.text },
  presetTextActive: { color: Colors.textInverse },
  content: { padding: Spacing.lg, gap: Spacing.sm },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, alignSelf: 'flex-start', paddingVertical: Spacing.xs },
  backLinkText: { ...Typography.caption, color: Colors.primaryHover, fontWeight: '700' },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  headerIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  headerText: { flex: 1, minWidth: 140, gap: 2 },
  title: { ...Typography.headline, color: Colors.text },
  meta: { ...Typography.body, color: Colors.textSecondary },
  closeButton: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.xs },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radii.full },
  pillText: { fontSize: 12, fontWeight: '800' },
  fieldRow: { flexDirection: 'row', gap: Spacing.md, position: 'relative', zIndex: 20 },
  fieldHalf: { flex: 1, minWidth: 0, gap: Spacing.xs },
  fieldLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  fieldLabelText: { ...Typography.bodyBold, color: Colors.text },
  selectBox: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surface },
  selectText: { ...Typography.body, color: Colors.text, flex: 1, minWidth: 0 },
  placeholderText: { ...Typography.body, color: Colors.textMuted, flex: 1 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.infoLight },
  avatarText: { fontSize: 11, fontWeight: '800', color: Colors.info },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md, flexWrap: 'wrap' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  sectionTitle: { ...Typography.title, color: Colors.text },
  addButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.md, borderRadius: Radii.full, backgroundColor: Colors.primaryLight },
  addButtonText: { ...Typography.bodyBold, color: Colors.primaryHover },
  disabled: { opacity: 0.5 },
  emptyText: { ...Typography.body, color: Colors.textSecondary },
  subtaskCard: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surface, gap: Spacing.sm },
  progressBlock: { gap: Spacing.sm },
  progressValue: { ...Typography.headline, color: Colors.primary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stepperLabel: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '700', flex: 1 },
  stepperSpacer: { flex: 1 },
  stepperBtn: { width: 48, height: 48, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surfaceSubtle, alignItems: 'center', justifyContent: 'center' },
  stepperValue: { ...Typography.bodyBold, color: Colors.primary },
  stepperInputWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: 76, flexGrow: 0, flexShrink: 0, minHeight: 48, paddingHorizontal: Spacing.sm, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radii.md, backgroundColor: Colors.surface },
  stepperInput: { ...Typography.bodyBold, color: Colors.primary, width: 40, minHeight: 44, textAlign: 'right', padding: 0 },
  subtaskTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, flexWrap: 'wrap' },
  subtaskBody: { flex: 1, minWidth: 140, gap: 4 },
  subtaskTitle: { ...Typography.bodyBold, color: Colors.text },
  subtaskMetaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexWrap: 'wrap' },
  subtaskMeta: { ...Typography.caption, color: Colors.textSecondary },
  subtaskAssignee: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: 2 },
  subtaskAssigneeName: { ...Typography.caption, color: Colors.textSecondary, flexShrink: 1 },
  subtaskActions: { flexDirection: 'row', gap: Spacing.xs },
  iconButton: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radii.full },
  footer: { gap: Spacing.xs, marginTop: Spacing.lg },
});
