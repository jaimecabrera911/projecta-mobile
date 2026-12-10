import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DatePickerModal, formatReadableDate } from '@/components/ui/DatePickerModal';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { GanttChart } from '@/components/schedule/GanttChart';
import { KanbanBoard } from '@/components/schedule/KanbanBoard';
import { KanbanTaskDetailView } from '@/components/schedule/KanbanTaskDetailView';
import { TaskDescriptionEditor } from '@/components/schedule/TaskDescriptionEditor';
import { hasSubtasks, overallProgress, resolveDetailReturn, resolveSubtaskParent, type DetailScope } from '@/components/schedule/kanban-detail-nav';
import { SelectChip } from '@/components/ui/SelectChip';
import { useTaskScheduleStore, type TaskStatus, type ProjectTask } from '@/stores/task-schedule-store';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { buildProjectSelector } from '@/lib/project-selector';

const statuses: { value: TaskStatus; label: string }[] = [
  { value: 'pending', label: 'Pendiente' },
  { value: 'in_progress', label: 'En progreso' },
  { value: 'completed', label: 'Completada' },
  { value: 'delayed', label: 'Atrasada' },
];

type ScheduleView = 'kanban' | 'gantt';
type SchedulePanel = 'detail' | 'editor' | 'confirm' | null;

const emptyForm = { title: '', description: '', startDate: '', endDate: '', progressPct: '0', status: 'pending' as TaskStatus, parentId: null as string | null };

const viewOptions: { value: ScheduleView; label: string }[] = [
  { value: 'kanban', label: 'Kanban' },
  { value: 'gantt', label: 'Gantt' },
];

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function orderTasks(items: ProjectTask[]) {
  const visibleIds = new Set(items.map((item) => item.id));
  const roots = items.filter((item) => !item.parentId || !visibleIds.has(item.parentId));
  return roots.flatMap((root) => [root, ...items.filter((item) => item.parentId === root.id)]);
}

function statusLabel(status: TaskStatus) {
  return statuses.find((item) => item.value === status)?.label ?? status;
}

function statusVariant(status: TaskStatus) {
  if (status === 'completed') return 'success' as const;
  if (status === 'in_progress') return 'primary' as const;
  if (status === 'delayed') return 'danger' as const;
  return 'neutral' as const;
}

export default function ScheduleScreen() {
  const { projects, activeProjectId, setActiveProjectId, fetchProjects, error: projectsError } = useProjectStore();
  const { user, activeTenant, hasPermission } = useAuthStore();
  const { tasks: loadedTasks, projectId: loadedProjectId, sessionKey: loadedSessionKey, isLoading, isSaving, error, mutationError, load, createTask, updateTask, deleteTask, moveTask, clear } = useTaskScheduleStore();
  const [projectSearch, setProjectSearch] = useState('');
  const [view, setView] = useState<ScheduleView>('kanban');
  const [projectDropdownVisible, setProjectDropdownVisible] = useState(false);
  const [filter, setFilter] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [panel, setPanel] = useState<SchedulePanel>(null);
  const [dateField, setDateField] = useState<'startDate' | 'endDate' | null>(null);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [isSubtask, setIsSubtask] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [lockParent, setLockParent] = useState(false);
  const [confirmTask, setConfirmTask] = useState<ProjectTask | null>(null);
  const [detailScope, setDetailScope] = useState<DetailScope | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [moveFailure, setMoveFailure] = useState<string | null>(null);
  const [projectsReadySessionKey, setProjectsReadySessionKey] = useState('');
  const sessionKey = `${activeTenant?.id ?? ''}:${user?.id ?? ''}`;
  const canView = hasPermission('projects.view');
  const canWrite = hasPermission('projects.create');
  const projectsConfirmed = projectsReadySessionKey !== '' && projectsReadySessionKey === sessionKey;

  useEffect(() => {
    if (!canView || !activeTenant?.id || !user?.id) return;
    let cancelled = false;
    void fetchProjects().then(() => {
      if (cancelled) return;
      const { error: fetchError, isLoading: fetching } = useProjectStore.getState();
      setProjectsReadySessionKey(!fetchError && !fetching ? sessionKey : '');
    });
    return () => { cancelled = true; };
  }, [canView, sessionKey, activeTenant?.id, user?.id, fetchProjects]);

  useEffect(() => {
    const resetModal = setTimeout(() => {
      setPanel(null);
      setModalVisible(false);
      setDateField(null);
      setEditingTask(null);
      setIsSubtask(false);
      setForm(emptyForm);
      setLockParent(false);
      setFormError(null);
      setDeleteError(null);
      setConfirmTask(null);
      setDetailScope(null);
      setProjectDropdownVisible(false);
      setMoveFailure(null);
    }, 0);
    if (!canView || !projectsConfirmed || !activeProjectId) {
      clear();
    } else {
      void load(activeProjectId, sessionKey);
    }
    return () => clearTimeout(resetModal);
  }, [activeProjectId, canView, projectsConfirmed, clear, load, sessionKey]);

  const confirmedProjects = useMemo(
    () => (projectsConfirmed ? projects : []),
    [projectsConfirmed, projects]
  );
  const dropdownProjects = useMemo(
    () => buildProjectSelector(confirmedProjects, projectSearch).dropdown,
    [confirmedProjects, projectSearch]
  );
  const tasks = useMemo(() => projectsConfirmed && loadedProjectId === activeProjectId && loadedSessionKey === sessionKey ? loadedTasks : [], [projectsConfirmed, loadedProjectId, activeProjectId, loadedSessionKey, sessionKey, loadedTasks]);
  const filteredTasks = useMemo(() => orderTasks(filter === 'all' ? tasks : tasks.filter((task) => task.status === filter)), [filter, tasks]);
  const completedCount = tasks.filter((task) => !task.parentId && task.status === 'completed').length;
  const overallProgressValue = overallProgress(tasks);
  const activeProject = confirmedProjects.find((project) => project.id === activeProjectId);
  const visibleProjectId = activeProject?.id ?? '';
  const detailTaskId = detailScope?.detailTaskId ?? null;
  const detailTask = detailTaskId ? tasks.find((task) => task.id === detailTaskId && !task.parentId) ?? null : null;

  const resetScheduleForm = () => {
    setPanel(null);
    setModalVisible(false);
    setDateField(null);
    setEditingTask(null);
    setIsSubtask(false);
    setForm(emptyForm);
    setLockParent(false);
    setFormError(null);
    setDeleteError(null);
    setConfirmTask(null);
    setDetailScope(null);
  };

  const selectProject = (projectId: string) => {
    if (!projectsConfirmed || !confirmedProjects.some((project) => project.id === projectId)) return;
    resetScheduleForm();
    setProjectSearch('');
    setProjectDropdownVisible(false);
    setActiveProjectId(projectId);
  };

  const retryProjects = () => {
    setProjectsReadySessionKey('');
    void fetchProjects().then(() => {
      const { error: fetchError, isLoading: fetching } = useProjectStore.getState();
      setProjectsReadySessionKey(!fetchError && !fetching ? sessionKey : '');
    });
  };

  const closePanel = () => {
    setDateField(null);
    setPanel(null);
    setModalVisible(false);
    setDetailScope(null);
    setConfirmTask(null);
    setLockParent(false);
  };

  const openCreate = (parentId: string | null = null) => {
    setDetailScope(null);
    setEditingTask(null);
    setIsSubtask(parentId !== null);
    setLockParent(parentId !== null);
    setFormError(null);
    setForm({ ...emptyForm, parentId });
    setPanel('editor');
    setModalVisible(true);
  };

  const openDetail = (task: ProjectTask) => {
    if (task.parentId || !visibleProjectId || task.projectId !== visibleProjectId) return;
    const current = useTaskScheduleStore.getState();
    if (current.projectId !== visibleProjectId || current.sessionKey !== sessionKey || !current.tasks.some((item) => item.id === task.id && !item.parentId)) return;
    setDetailScope({ projectId: visibleProjectId, sessionKey, detailTaskId: task.id });
    setPanel('detail');
    setModalVisible(true);
  };

  const returnToDetail = () => {
    if (dateField !== null) { setDateField(null); return; }
    if (useTaskScheduleStore.getState().isSaving) return;
    const current = useTaskScheduleStore.getState();
    const result = detailScope ? resolveDetailReturn(
      detailScope,
      visibleProjectId,
      canView,
      { projectId: current.projectId, sessionKey: current.sessionKey, tasks: current.tasks }
    ) : { action: 'close' as const };
    if (result.action === 'detail') setPanel('detail');
    else closePanel();
  };

  const handleModalRequestClose = () => {
    if (dateField !== null) { setDateField(null); return; }
    if (panel === 'detail') { closePanel(); return; }
    returnToDetail();
  };

  const openDetailCreateSubtask = (parentId: string) => {
    const fixedParentId = resolveSubtaskParent(detailTask, detailTaskId, visibleProjectId, tasks);
    if (!canWrite || isSaving || parentId !== fixedParentId) return;
    setEditingTask(null);
    setIsSubtask(true);
    setLockParent(true);
    setFormError(null);
    setForm({ ...emptyForm, parentId: fixedParentId });
    setPanel('editor');
  };

  const openDetailEdit = (task: ProjectTask) => {
    if (!canWrite || isSaving || resolveSubtaskParent(task, detailTaskId, visibleProjectId, tasks) === null) return;
    setEditingTask(task);
    setIsSubtask(task.parentId !== null);
    setLockParent(false);
    setFormError(null);
    setForm({ title: task.title, description: task.description ?? '', startDate: task.startDate, endDate: task.endDate, progressPct: String(task.progressPct), status: task.status, parentId: task.parentId });
    setPanel('editor');
  };

  const openDetailDelete = (task: ProjectTask) => {
    if (!canWrite || isSaving || resolveSubtaskParent(task, detailTaskId, visibleProjectId, tasks) === null) return;
    setDeleteError(null);
    setConfirmTask(task);
    setPanel('confirm');
  };

  const openEdit = (task: ProjectTask) => {
    setDetailScope(null);
    setEditingTask(task);
    setIsSubtask(task.parentId !== null);
    setLockParent(false);
    setFormError(null);
    setForm({ title: task.title, description: task.description ?? '', startDate: task.startDate, endDate: task.endDate, progressPct: String(task.progressPct), status: task.status, parentId: task.parentId });
    setPanel('editor');
    setModalVisible(true);
  };

  const openDelete = (task: ProjectTask) => {
    setDetailScope(null);
    setDeleteError(null);
    setConfirmTask(task);
    setPanel('confirm');
    setModalVisible(true);
  };

  const saveTask = async () => {
    if (!visibleProjectId || !canWrite || useTaskScheduleStore.getState().isSaving) return;
    if (error) { setFormError('Recarga el cronograma antes de guardar.'); return; }
    if (lockParent && (!detailTaskId || !isSubtask || form.parentId !== detailTaskId)) {
      setFormError('La tarea principal cambió. Vuelve al detalle e inténtalo de nuevo.');
      return;
    }
    if (!editingTask && isSubtask && !tasks.some((task) => task.id === form.parentId && !task.parentId)) {
      setFormError('Selecciona una tarea principal del proyecto.');
      return;
    }
    if (!form.title.trim()) {
      setFormError('El título es obligatorio.');
      return;
    }
    if (!isValidDate(form.startDate) || !isValidDate(form.endDate) || form.endDate < form.startDate) {
      setFormError('Ingresa fechas válidas en formato AAAA-MM-DD; fin no puede ser anterior a inicio.');
      return;
    }
    const parentHasSubtasks = Boolean(editingTask && !editingTask.parentId && hasSubtasks(tasks, editingTask.id));
    const progressPct = Number(form.progressPct);
    if (!parentHasSubtasks && (!/^\d+$/.test(form.progressPct.trim()) || !Number.isInteger(progressPct) || progressPct < 0 || progressPct > 100)) {
      setFormError('El progreso debe ser un entero entre 0 y 100.');
      return;
    }
    const requestProjectId = visibleProjectId;
    const requestSessionKey = sessionKey;
    const requestVersion = useTaskScheduleStore.getState().requestVersion;
    if (useTaskScheduleStore.getState().projectId !== requestProjectId || useTaskScheduleStore.getState().sessionKey !== requestSessionKey) return;
    setFormError(null);
    try {
      if (editingTask) {
          await updateTask(requestProjectId, requestSessionKey, editingTask.id, { title: form.title.trim(), description: form.description.trim() || null, startDate: form.startDate, endDate: form.endDate, ...(parentHasSubtasks ? {} : { progressPct }), status: form.status });
      } else {
        await createTask(requestProjectId, requestSessionKey, { parentId: form.parentId, title: form.title.trim(), description: form.description.trim() || null, startDate: form.startDate, endDate: form.endDate, progressPct, status: form.status });
      }
      const current = useTaskScheduleStore.getState();
      if (current.projectId === requestProjectId && current.sessionKey === requestSessionKey && current.requestVersion === requestVersion) {
        if (current.error) closePanel();
        else if (detailTaskId) returnToDetail();
        else closePanel();
      }
    } catch (error) {
      const current = useTaskScheduleStore.getState();
      if (current.projectId === requestProjectId && current.sessionKey === requestSessionKey && current.requestVersion === requestVersion) {
        setFormError(error instanceof Error ? error.message : 'No se pudo guardar la tarea.');
      }
    }
  };

  // La tarea y su descripción se guardan con PATCH parcial. Los errores quedan en el store (mutationError)
  // y se muestran en la pantalla, así que aquí no se propagan para no dejar promesas sin capturar.
  const saveDescription = async (task: ProjectTask, html: string | null) => {
    if (!visibleProjectId || !canWrite || useTaskScheduleStore.getState().isSaving) return;
    try {
      await updateTask(visibleProjectId, sessionKey, task.id, { description: html });
    } catch {
      // Error ya registrado en el store.
    }
  };

  const removeTask = async () => {
    if (!visibleProjectId || !confirmTask || useTaskScheduleStore.getState().isSaving) return;
    if (error) { setDeleteError('Recarga el cronograma antes de eliminar.'); return; }
    const requestProjectId = visibleProjectId;
    const requestSessionKey = sessionKey;
    const requestVersion = useTaskScheduleStore.getState().requestVersion;
    if (useTaskScheduleStore.getState().projectId !== requestProjectId || useTaskScheduleStore.getState().sessionKey !== requestSessionKey) return;
    setDeleteError(null);
    try {
      await deleteTask(requestProjectId, requestSessionKey, confirmTask.id);
      const current = useTaskScheduleStore.getState();
      if (current.projectId === requestProjectId && current.sessionKey === requestSessionKey && current.requestVersion === requestVersion) {
        if (current.error) closePanel();
        else if (confirmTask.parentId && detailTaskId === confirmTask.parentId) returnToDetail();
        else closePanel();
      }
    } catch (error) {
      const current = useTaskScheduleStore.getState();
      if (current.projectId === requestProjectId && current.sessionKey === requestSessionKey && current.requestVersion === requestVersion) {
        setDeleteError(error instanceof Error ? error.message : 'No se pudo eliminar la tarea.');
      }
    }
  };

  const moveScheduleTask = async (taskId: string, status: TaskStatus, beforeId: string | null) => {
    const current = useTaskScheduleStore.getState();
    if (!canWrite || !visibleProjectId || current.projectId !== visibleProjectId || current.sessionKey !== sessionKey || current.isSaving) {
      throw new Error('La sesión o el proyecto cambió. Recarga el cronograma.');
    }
    const task = current.tasks.find((item) => item.id === taskId && item.projectId === visibleProjectId && !item.parentId);
    if (!task || (beforeId && !current.tasks.some((item) => item.id === beforeId && item.projectId === visibleProjectId && !item.parentId && item.status === status))) {
      throw new Error('La tarea de origen o destino ya no pertenece al proyecto activo. Recarga el cronograma.');
    }
    try {
      setMoveFailure(null);
      await moveTask(visibleProjectId, sessionKey, taskId, { status, beforeId });
    } catch (moveError) {
      const after = useTaskScheduleStore.getState();
      if (after.projectId === visibleProjectId && after.sessionKey === sessionKey) {
        setMoveFailure(after.mutationError ?? (moveError instanceof Error ? moveError.message : 'No se pudo mover la tarea.'));
      }
      throw moveError;
    }
  };

  if (!canView) return <View style={styles.center}><Text style={styles.errorText}>No tienes permiso para consultar proyectos.</Text></View>;

  return (
    <View style={styles.container}>
      <ScrollView keyboardShouldPersistTaps="handled" onScrollBeginDrag={() => setProjectDropdownVisible(false)} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Cronograma</Text>
        <Text style={styles.caption}>Selecciona un proyecto para consultar sus tareas.</Text>
        <Input testID="schedule-project-search" placeholder="Buscar proyecto" value={projectSearch} onFocus={() => setProjectDropdownVisible(true)} onChangeText={(value) => { setProjectSearch(value); setProjectDropdownVisible(true); }} leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />} />
        {projectDropdownVisible && <View testID="schedule-project-dropdown" style={styles.projectDropdown}>{!projectsConfirmed && !projectsError && <View style={styles.dropdownState}><ActivityIndicator color={Colors.primary} /><Text style={styles.stateText}>Verificando proyectos...</Text></View>}{projectsError && <View style={styles.dropdownState}><Text style={styles.errorText}>{projectsError}</Text><Button testID="schedule-retry-projects" label="Reintentar proyectos" variant="outline" onPress={retryProjects} /></View>}{projectsConfirmed && !projectsError && dropdownProjects.map((project) => <TouchableOpacity testID={`schedule-project-option-${project.id}`} accessibilityRole="button" accessibilityLabel={`Seleccionar proyecto ${project.name}`} key={project.id} onPress={() => selectProject(project.id)} style={styles.projectOption}><Text style={styles.projectOptionText}>{project.name}</Text></TouchableOpacity>)}{projectsConfirmed && !projectsError && !dropdownProjects.length && <Text testID="schedule-projects-no-results" style={styles.stateText}>{projectSearch.trim() ? 'No hay proyectos que coincidan con la búsqueda.' : 'No hay proyectos disponibles.'}</Text>}</View>}
        {projectsError && !projectDropdownVisible && <Card style={styles.errorCard}><Text style={styles.errorText}>{projectsError}</Text><Button testID="schedule-retry-projects-inline" label="Reintentar proyectos" variant="outline" onPress={retryProjects} /></Card>}
        {activeProject && <Card testID="schedule-active-project" style={styles.activeProjectCard}><Text style={styles.activeProjectLabel}>Proyecto activo</Text><Text style={styles.activeProjectName}>{activeProject.name}</Text></Card>}

        {!projectsConfirmed ? !projectsError && <Card testID="schedule-projects-pending"><Text style={styles.emptyText}>Verificando los proyectos de tu sesión...</Text></Card> : !visibleProjectId ? <Card><Text style={styles.emptyText}>Selecciona un proyecto para ver su cronograma.</Text></Card> : (
          <>
            {!isLoading && !error && <Card style={styles.summaryCard}>
              <View style={styles.summaryRow}><View><Text style={styles.summaryLabel}>{activeProject?.name ?? 'Proyecto'}</Text><Text style={styles.summaryPercent}>{overallProgressValue}%</Text><Text style={styles.summarySub}>{completedCount} de {tasks.filter((task) => !task.parentId).length} tareas completadas</Text></View>{canWrite && <Button testID="schedule-create-task" label="Nueva tarea" size="sm" disabled={isLoading || isSaving || Boolean(error)} onPress={() => openCreate()} icon={<Ionicons name="add" size={18} color={Colors.textInverse} />} />}</View>
              <View style={styles.summaryTrack}><View style={[styles.summaryFill, { width: `${overallProgressValue}%` }]} /></View>
            </Card>}
            {isLoading && <View style={styles.stateRow}><ActivityIndicator color={Colors.primary} /><Text style={styles.stateText}>Cargando cronograma...</Text></View>}
            {error && <Card style={styles.errorCard}><Text style={styles.errorText}>{error}</Text><Button testID="schedule-retry-load" label="Reintentar cronograma" variant="outline" onPress={() => void load(visibleProjectId, sessionKey)} /></Card>}
            {!isLoading && !error && <>
               {mutationError && <Card style={styles.errorCard}><Text style={styles.errorText}>{mutationError}</Text><Button testID="schedule-retry-load-after-mutation" label="Recargar cronograma" variant="outline" onPress={() => void load(visibleProjectId, sessionKey)} /></Card>}
               {moveFailure && <Card testID="schedule-move-error" style={styles.errorCard}><Text style={styles.errorText}>{moveFailure}</Text><Button testID="schedule-retry-after-move" label="Recargar cronograma" variant="outline" onPress={() => { setMoveFailure(null); void load(visibleProjectId, sessionKey); }} /></Card>}
               <SelectChip testID="schedule-view" label="Vista" options={viewOptions} selectedValue={view} onSelect={setView} />
               {view === 'kanban' ? (
                 <KanbanBoard
                   key={`${visibleProjectId}:${sessionKey}`}
                   tasks={tasks}
                   projectId={visibleProjectId}
                   sessionKey={sessionKey}
                   canWrite={canWrite}
                   isSaving={isSaving}
                    onOpenCreate={openCreate}
                    onOpenDetail={openDetail}
                    onOpenEdit={openEdit}
                    onDelete={openDelete}
                   onMove={moveScheduleTask}
                 />
               ) : (
                 <>
                   <SelectChip options={[{ value: 'all', label: `Todas (${tasks.length})` }, ...statuses.map((item) => ({ value: item.value, label: item.label }))]} selectedValue={filter} onSelect={setFilter} containerStyle={styles.filter} />
                   <Text style={styles.sectionTitle}>Gantt</Text>
                   <GanttChart tasks={filteredTasks} projectId={visibleProjectId} />
                   {filteredTasks.map((task) => <TaskRow key={task.id} task={task} canWrite={canWrite} onEdit={openEdit} onDelete={openDelete} onAddChild={() => openCreate(task.id)} />)}
                   {!filteredTasks.length && <Card><Text style={styles.emptyText}>Este proyecto no tiene tareas.</Text></Card>}
                 </>
               )}
            </>}
          </>
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType={panel === 'confirm' ? 'fade' : 'slide'} onRequestClose={handleModalRequestClose}><ResponsiveModalSurface>
        {panel === 'detail' && detailTask ? (
          <KanbanTaskDetailView
            task={detailTask}
            subtasks={tasks.filter((task) => task.parentId === detailTask.id)}
            canWrite={canWrite}
            isSaving={isSaving}
            onClose={closePanel}
            onEdit={openDetailEdit}
            onDelete={openDetailDelete}
            onAddSubtask={() => openDetailCreateSubtask(detailTask.id)}
            onSaveDescription={(html) => saveDescription(detailTask, html)}
          />
        ) : panel === 'editor' && dateField === null ? (
          <ScrollView contentContainerStyle={styles.modalContent}><View style={styles.editorHeader}><View style={styles.editorHeaderIcon}><Ionicons name={isSubtask ? 'layers-outline' : 'time-outline'} size={28} color={Colors.primary} /></View><View><Text style={styles.modalTitle}>{editingTask ? (isSubtask ? 'Editar subtarea' : 'Editar tarea') : isSubtask ? 'Nueva subtarea' : 'Nueva tarea'}</Text><Text style={styles.editorSubtitle}>{isSubtask ? 'Completa el detalle de esta subtarea.' : 'Define el alcance y fechas de la tarea.'}</Text></View></View>{!editingTask && isSubtask && lockParent && <Text testID="schedule-parent-fixed" style={styles.caption}>Tarea principal: {tasks.find((task) => task.id === form.parentId)?.title ?? 'Tarea principal'}</Text>}{!editingTask && isSubtask && !lockParent && !tasks.some((task) => !task.parentId) && <Text style={styles.emptyText}>Crea primero una tarea principal para agregar una subtarea.</Text>}{editingTask?.parentId && <Text style={styles.caption}>Tarea principal: {tasks.find((task) => task.id === editingTask.parentId)?.title ?? 'No disponible'}</Text>}{formError && <Text testID="schedule-form-error" style={styles.formErrorText}>{formError}</Text>}<Input label="Título" required value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} /><Text style={styles.editorLabel}>Descripción (opcional)</Text><TaskDescriptionEditor key={editingTask?.id ?? (isSubtask ? `subtask-${form.parentId ?? ''}` : 'task')} testID="schedule-task-description" initialHtml={form.description} readOnly={isSaving} onChange={(description) => setForm((current) => ({ ...current, description }))} />{isSubtask ? <Text testID="schedule-subtask-hint" style={styles.caption}>La subtarea hereda su relación con la tarea principal seleccionada.</Text> : null}{editingTask && !editingTask.parentId && hasSubtasks(tasks, editingTask.id) ? <Text testID="schedule-root-progress-hint" style={styles.caption}>El progreso se calcula automáticamente como el promedio de sus subtareas y no se puede editar aquí.</Text> : <Input testID="schedule-progress-input" label="Progreso (%)" keyboardType="numeric" value={form.progressPct} onChangeText={(progressPct) => setForm((current) => ({ ...current, progressPct }))} /> }<View style={styles.dateRow}><DateField label="Inicio" value={form.startDate} onPress={() => setDateField('startDate')} testID="schedule-start-date" /><DateField label="Fin" value={form.endDate} onPress={() => { if (!form.startDate) { setFormError('Selecciona primero la fecha de inicio.'); return; } setDateField('endDate'); }} testID="schedule-end-date" /></View><SelectChip testID="schedule-task-status" label="Estado" options={statuses} selectedValue={form.status} onSelect={(status) => setForm((current) => ({ ...current, status: status as TaskStatus }))} /><Button testID="schedule-save-task" label={isSaving ? 'Guardando...' : 'Guardar'} loading={isSaving} onPress={() => void saveTask()} /><Button label="Cancelar" variant="ghost" onPress={returnToDetail} /></ScrollView>
        ) : panel === 'confirm' && confirmTask ? (
          <View style={styles.confirmContent}><Text style={styles.modalTitle}>Eliminar tarea</Text><Text style={styles.confirmText}>¿Quieres eliminar “{confirmTask.title}”? Si tiene subtareas, la API conservará la tarea y devolverá un conflicto.</Text>{deleteError && <Text testID="schedule-delete-error" style={styles.formErrorText}>{deleteError}</Text>}<Button testID="schedule-confirm-delete" label={isSaving ? 'Eliminando...' : 'Eliminar'} variant="danger" loading={isSaving} onPress={() => void removeTask()} /><Button label="Cancelar" variant="ghost" onPress={returnToDetail} /></View>
        ) : null}
        <DatePickerModal embedded visible={panel === 'editor' && dateField !== null} value={dateField ? form[dateField] : ''} minDate={dateField === 'endDate' ? form.startDate : undefined} onChange={(date) => { if (dateField && date) { setForm((current) => ({ ...current, [dateField]: date, ...(dateField === 'startDate' && current.endDate && current.endDate < date ? { endDate: '' } : {}) })); setFormError(null); } }} onClose={() => setDateField(null)} title={dateField === 'startDate' ? 'Fecha de inicio' : 'Fecha de fin'} testID="schedule-date-picker" />
      </ResponsiveModalSurface></Modal>
    </View>
  );
}

function DateField({ label, value, onPress, testID }: { label: string; value: string; onPress: () => void; testID: string }) {
  return (
    <View style={styles.dateInput}>
      <Text style={dateStyles.label}>{label} <Text style={dateStyles.required}>*</Text></Text>
      <TouchableOpacity style={dateStyles.button} onPress={onPress} testID={testID} accessibilityRole="button" accessibilityLabel={`Seleccionar fecha de ${label.toLowerCase()}`} accessibilityHint={value ? formatReadableDate(value) : 'Sin fecha seleccionada'}>
        <Text style={[dateStyles.value, !value && dateStyles.placeholder]} numberOfLines={1}>{value ? formatReadableDate(value) : 'Seleccionar fecha'}</Text>
        <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const dateStyles = StyleSheet.create({
  label: { ...Typography.bodyBold, fontSize: 13, color: Colors.text, marginBottom: Spacing.xs },
  required: { color: Colors.danger },
  button: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.xs, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radii.md, paddingHorizontal: Spacing.md, backgroundColor: Colors.surface },
  value: { ...Typography.body, color: Colors.text, flex: 1 },
  placeholder: { color: Colors.textMuted },
});

function TaskRow({ task, canWrite, onEdit, onDelete, onAddChild }: { task: ProjectTask; canWrite: boolean; onEdit: (task: ProjectTask) => void; onDelete: (task: ProjectTask) => void; onAddChild: () => void }) {
  return <Card style={[styles.taskCard, Boolean(task.parentId) && styles.childCard]}><View style={styles.taskHeader}><View style={styles.taskText}><Text style={styles.taskTitle}>{task.title}</Text><Text style={styles.dateText}>{task.startDate} al {task.endDate}</Text></View><Badge label={statusLabel(task.status)} variant={statusVariant(task.status)} /></View><View style={styles.progressRow}><View style={styles.taskTrack}><View style={[styles.taskFill, { width: `${task.progressPct}%` }]} /></View><Text style={styles.taskPercent}>{task.progressPct}%</Text></View>{canWrite && <View style={styles.actions}><Button label="Editar" variant="outline" size="sm" onPress={() => onEdit(task)} />{!task.parentId && <Button label="Subtarea" variant="ghost" size="sm" onPress={onAddChild} />}<Button label="Eliminar" variant="ghost" size="sm" onPress={() => onDelete(task)} textStyle={styles.dangerText} /></View>}</Card>;
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: Colors.background }, scrollContent: { padding: Spacing.md, paddingBottom: 48 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl, backgroundColor: Colors.background }, title: { ...Typography.headline, color: Colors.text }, caption: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.md }, projectDropdown: { borderWidth: 1, borderColor: Colors.borderMedium, borderRadius: Radii.md, backgroundColor: Colors.surface, marginBottom: Spacing.md }, dropdownState: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', padding: Spacing.md }, projectOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border }, projectOptionText: { ...Typography.body, color: Colors.text }, activeProjectCard: { marginBottom: Spacing.md }, activeProjectLabel: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700', textTransform: 'uppercase' }, activeProjectName: { ...Typography.title, color: Colors.text }, summaryCard: { marginBottom: Spacing.md }, summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.md }, summaryLabel: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700' }, summaryPercent: { ...Typography.display, color: Colors.secondary }, summarySub: { ...Typography.caption, color: Colors.textSecondary }, summaryTrack: { height: 8, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden', marginTop: Spacing.sm }, summaryFill: { height: '100%', borderRadius: Radii.full, backgroundColor: Colors.primary }, stateRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', padding: Spacing.md }, stateText: { ...Typography.body, color: Colors.textSecondary }, errorCard: { borderColor: Colors.danger }, errorText: { ...Typography.body, color: Colors.dangerDark, textAlign: 'center' }, filter: { marginBottom: Spacing.md }, sectionTitle: { ...Typography.title, color: Colors.text, marginBottom: Spacing.sm }, taskCard: { marginBottom: Spacing.sm }, childCard: { marginLeft: Spacing.lg, borderLeftWidth: 3, borderLeftColor: Colors.info }, taskHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }, taskText: { flex: 1 },
taskTitle: { ...Typography.bodyBold, color: Colors.text }, dateText: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.xs }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md }, taskTrack: { flex: 1, height: 7, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden' }, taskFill: { height: '100%', borderRadius: Radii.full, backgroundColor: Colors.primary }, taskPercent: { ...Typography.caption, color: Colors.text, fontWeight: '700', width: 38, textAlign: 'right' }, actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.sm }, modalContent: { padding: Spacing.lg, gap: Spacing.sm }, editorHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm }, editorHeaderIcon: { width: 52, height: 52, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight }, modalTitle: { ...Typography.headline, color: Colors.text }, editorSubtitle: { ...Typography.body, color: Colors.textSecondary, marginTop: 2 }, editorLabel: { ...Typography.bodyBold, color: Colors.text, marginTop: Spacing.sm }, dateRow: { flexDirection: 'row', gap: Spacing.sm }, dateInput: { flex: 1 }, confirmContent: { padding: Spacing.lg, gap: Spacing.md }, confirmText: { ...Typography.body, color: Colors.textSecondary }, dangerText: { color: Colors.dangerDark }, formErrorText: { ...Typography.caption, color: Colors.dangerDark, fontWeight: '700' }, emptyText: { ...Typography.body, color: Colors.textSecondary },
});
