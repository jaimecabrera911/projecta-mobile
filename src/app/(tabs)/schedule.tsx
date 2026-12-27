import { ProjectStateNotice } from '@/features/projects/components/ProjectStateNotice';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { DateRangePicker } from '@/components/ui/DateRangePicker';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { GanttChart } from '@/components/schedule/GanttChart';
import { KanbanBoard } from '@/components/schedule/KanbanBoard';
import { KanbanTaskDetailView } from '@/components/schedule/KanbanTaskDetailView';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { hasSubtasks, overallProgress, resolveDetailReturn, resolveSubtaskParent, type DetailScope } from '@/components/schedule/kanban-detail-nav';
import { SelectChip } from '@/components/ui/SelectChip';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { platformApi, type TenantMember } from '@/lib/platform-api';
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

interface SubtaskDraft { key: string; title: string; description: string; assigneeId: string | null; progressPct: string; startDate: string; endDate: string; }

const emptyForm = { title: '', description: '', startDate: '', endDate: '', progressPct: '0', status: 'pending' as TaskStatus, parentId: null as string | null, assigneeId: null as string | null };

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

const editorStatusTone: Record<TaskStatus, { bg: string; fg: string }> = {
  pending: { bg: Colors.surfaceSubtle, fg: Colors.textSecondary },
  in_progress: { bg: Colors.infoLight, fg: Colors.info },
  completed: { bg: Colors.successLight, fg: Colors.successDark },
  delayed: { bg: Colors.dangerLight, fg: Colors.dangerDark },
};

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
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [isSubtask, setIsSubtask] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [lockParent, setLockParent] = useState(false);
  const [subtaskDrafts, setSubtaskDrafts] = useState<SubtaskDraft[]>([]);
  const [members, setMembers] = useState<TenantMember[]>([]);
  const assigneeOptions = useMemo(() => [{ value: '', label: 'Sin responsable' }, ...members.filter((m) => m.activo !== false).map((m) => ({ value: m.userId, label: m.name && m.email ? `${m.name} (${m.email})` : (m.name || m.email || m.userId) }))], [members]);
  const canLoadMembers = Boolean(activeTenant?.id) && hasPermission('schedule.manage') && hasPermission('members.view');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    if (!canLoadMembers) { setMembers([]); return; }
    let cancelled = false;
    void platformApi.listMembers({ limit: 100 }).then((res) => { if (!cancelled) setMembers(res.data); }).catch(() => { if (!cancelled) setMembers([]); });
    return () => { cancelled = true; };
  }, [activeTenant?.id, canLoadMembers]);
  const [confirmTask, setConfirmTask] = useState<ProjectTask | null>(null);
  const [detailScope, setDetailScope] = useState<DetailScope | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [moveFailure, setMoveFailure] = useState<string | null>(null);
  const [projectsReadySessionKey, setProjectsReadySessionKey] = useState('');
  const sessionKey = `${activeTenant?.id ?? ''}:${user?.id ?? ''}`;
  const canView = hasPermission('projects.view') && hasPermission('schedule.view');
  const canWrite = hasPermission('schedule.manage');
  // El residente solo reporta avance.
  const canReportProgress = canWrite || hasPermission('schedule.progress');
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
      setEditingTask(null);
      setIsSubtask(false);
      setForm(emptyForm);
    setSubtaskDrafts([]);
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
  const detailTask = detailTaskId ? tasks.find((task) => task.id === detailTaskId) ?? null : null;

  const resetScheduleForm = () => {
    setPanel(null);
    setModalVisible(false);
    setEditingTask(null);
    setIsSubtask(false);
    setForm(emptyForm);
    setSubtaskDrafts([]);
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
    setSubtaskDrafts([]);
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

  const openSubtaskDetail = (subtask: ProjectTask) => {
    if (!subtask.parentId || !visibleProjectId || subtask.projectId !== visibleProjectId) return;
    const current = useTaskScheduleStore.getState();
    if (current.projectId !== visibleProjectId || current.sessionKey !== sessionKey || !current.tasks.some((item) => item.id === subtask.id)) return;
    setDetailScope({ projectId: visibleProjectId, sessionKey, detailTaskId: subtask.id });
    setPanel('detail');
    setModalVisible(true);
  };

  const returnToDetail = () => {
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
    setForm({ title: task.title, description: task.description ?? '', startDate: task.startDate, endDate: task.endDate, progressPct: String(task.progressPct), status: task.status, parentId: task.parentId, assigneeId: task.assignee?.id ?? null });
    setSubtaskDrafts([]);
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
    setForm({ title: task.title, description: task.description ?? '', startDate: task.startDate, endDate: task.endDate, progressPct: String(task.progressPct), status: task.status, parentId: task.parentId, assigneeId: task.assignee?.id ?? null });
    setSubtaskDrafts([]);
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
    const validSubtasks = !form.parentId ? subtaskDrafts.filter((draft) => draft.title.trim().length > 0) : [];
    for (const draft of validSubtasks) {
      const subProgress = Number(draft.progressPct);
      if (!/^\d+$/.test(draft.progressPct.trim()) || !Number.isInteger(subProgress) || subProgress < 0 || subProgress > 100) {
        setFormError('El progreso de cada subtarea debe ser un entero entre 0 y 100.');
        return;
      }
      const subStart = draft.startDate || form.startDate;
      const subEnd = draft.endDate || form.endDate;
      if (!isValidDate(subStart) || !isValidDate(subEnd) || subEnd < subStart) {
        setFormError('Las fechas de cada subtarea deben ser válidas y fin no puede ser anterior a inicio.');
        return;
      }
    }
    const parentHasSubtasks = Boolean(editingTask && !editingTask.parentId && hasSubtasks(tasks, editingTask.id));
    const draftAvgProgress = validSubtasks.length > 0 ? Math.round(validSubtasks.reduce((sum, d) => sum + Number(d.progressPct), 0) / validSubtasks.length) : null;
    const progressPct = draftAvgProgress ?? Number(form.progressPct);
    if (!parentHasSubtasks && draftAvgProgress === null && (!/^\d+$/.test(form.progressPct.trim()) || !Number.isInteger(progressPct) || progressPct < 0 || progressPct > 100)) {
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
          await updateTask(requestProjectId, requestSessionKey, editingTask.id, { title: form.title.trim(), description: form.description.trim() || null, startDate: form.startDate, endDate: form.endDate, ...(parentHasSubtasks ? {} : { progressPct }), status: form.status, assigneeId: form.assigneeId });
      } else {
        const createdTask = await createTask(requestProjectId, requestSessionKey, { parentId: form.parentId, title: form.title.trim(), description: form.description.trim() || null, startDate: form.startDate, endDate: form.endDate, progressPct, status: form.status, assigneeId: form.assigneeId });
        if (!form.parentId) {
          for (const draft of subtaskDrafts) {
            const subTitle = draft.title.trim();
            if (!subTitle) continue;
            const subProgress = Number(draft.progressPct);
            const subStart = draft.startDate || form.startDate;
            const subEnd = draft.endDate || form.endDate;
            const subStatus: TaskStatus = subProgress >= 100 ? 'completed' : subProgress > 0 ? 'in_progress' : 'pending';
            await createTask(requestProjectId, requestSessionKey, { parentId: createdTask.id, title: subTitle, description: draft.description.trim() || null, startDate: subStart, endDate: subEnd, progressPct: subProgress, status: subStatus, assigneeId: draft.assigneeId });
          }
        }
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

  const saveAssignee = async (task: ProjectTask, assigneeId: string | null) => {
    if (!visibleProjectId || !canWrite || useTaskScheduleStore.getState().isSaving) return;
    try {
      await updateTask(visibleProjectId, sessionKey, task.id, { assigneeId });
    } catch {
      // Error ya registrado en el store.
    }
  };

  const saveProgress = async (task: ProjectTask, progressPct: number) => {
    if (!visibleProjectId || !canReportProgress || useTaskScheduleStore.getState().isSaving) return;
    try {
      await updateTask(visibleProjectId, sessionKey, task.id, { progressPct });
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
      <ProjectStateNotice />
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
            onSelectSubtask={openSubtaskDetail}
            onBackToParent={detailTask.parentId ? () => {
              const parentTask = tasks.find((item) => item.id === detailTask.parentId);
              if (parentTask) openDetail(parentTask);
            } : undefined}
            onSaveDescription={(html) => saveDescription(detailTask, html)}
            assigneeOptions={assigneeOptions}
            onChangeAssignee={(assigneeId) => saveAssignee(detailTask, assigneeId)}
            onChangeProgress={canReportProgress ? (target, progressPct) => saveProgress(target, progressPct) : undefined}
          />
        ) : panel === 'editor' ? (
          <ScrollView contentContainerStyle={styles.modalContent}><View style={styles.editorHeader}><View style={styles.editorHeaderIcon}><Ionicons name={isSubtask ? 'layers-outline' : 'time-outline'} size={34} color={Colors.primary} /></View><View style={styles.editorHeaderText}><Text style={styles.modalTitle} numberOfLines={2}>{editingTask ? (isSubtask ? 'Editar subtarea' : 'Editar tarea') : isSubtask ? 'Nueva subtarea' : 'Nueva tarea'}</Text><Text style={styles.editorSubtitle}>{form.startDate && form.endDate ? `${form.startDate} al ${form.endDate}` : isSubtask ? 'Completa el detalle de esta subtarea.' : 'Define el alcance y fechas de la tarea.'}</Text></View><View style={[styles.statusPill, { backgroundColor: editorStatusTone[form.status].bg }]}><Text style={[styles.statusPillText, { color: editorStatusTone[form.status].fg }]}>{statusLabel(form.status)}</Text></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar editor" onPress={returnToDetail} style={styles.closeIconButton}><Ionicons name="close" size={24} color={Colors.text} /></TouchableOpacity></View><View style={styles.editorDivider} />{!editingTask && isSubtask && lockParent && <Text testID="schedule-parent-fixed" style={styles.caption}>Tarea principal: {tasks.find((task) => task.id === form.parentId)?.title ?? 'Tarea principal'}</Text>}{!editingTask && isSubtask && !lockParent && !tasks.some((task) => !task.parentId) && <Text style={styles.emptyText}>Crea primero una tarea principal para agregar una subtarea.</Text>}{editingTask?.parentId && <Text style={styles.caption}>Tarea principal: {tasks.find((task) => task.id === editingTask.parentId)?.title ?? 'No disponible'}</Text>}{formError && <Text testID="schedule-form-error" style={styles.formErrorText}>{formError}</Text>}<Input label="Título" required value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} /><View style={[styles.fieldRow, styles.fieldRowElevated]}><View style={styles.fieldHalf}><SearchableSelect testID="schedule-task-assignee" label="Responsable (opcional)" options={assigneeOptions} value={form.assigneeId ?? ''} placeholder="Buscar usuario del tenant..." onChange={(assigneeId) => setForm((current) => ({ ...current, assigneeId: assigneeId || null }))} /></View><View style={styles.fieldHalf}><DateRangePicker startDate={form.startDate} endDate={form.endDate} onChange={(startDate, endDate) => { setForm((current) => ({ ...current, startDate, endDate })); setFormError(null); }} /></View></View><View style={styles.fieldRow}><View style={styles.fieldHalf}><SelectChip testID="schedule-task-status" label="Estado" options={statuses} selectedValue={form.status} onSelect={(status) => setForm((current) => ({ ...current, status: status as TaskStatus }))} /></View><View style={styles.fieldHalf}>{editingTask && !editingTask.parentId && hasSubtasks(tasks, editingTask.id) ? <Text testID="schedule-root-progress-hint" style={styles.caption}>El progreso se calcula automáticamente como el promedio de sus subtareas y no se puede editar aquí.</Text> : !editingTask && !isSubtask && subtaskDrafts.some((d) => d.title.trim().length > 0) ? <Text testID="schedule-draft-progress-hint" style={styles.caption}>Progreso total calculado según subtareas: {Math.round(subtaskDrafts.filter((d) => d.title.trim().length > 0).reduce((acc, d) => acc + (Number(d.progressPct) || 0), 0) / subtaskDrafts.filter((d) => d.title.trim().length > 0).length)}%</Text> : <Input testID="schedule-progress-input" label="Progreso (%)" keyboardType="numeric" value={form.progressPct} onChangeText={(progressPct) => setForm((current) => ({ ...current, progressPct }))} /> }</View></View><View style={styles.fieldLabelRow}><Ionicons name="document-text-outline" size={18} color={Colors.text} /><Text style={styles.editorLabel}>Descripción (opcional)</Text></View><RichTextEditor key={editingTask?.id ?? (isSubtask ? `subtask-${form.parentId ?? ''}` : 'task')} testID="schedule-task-description" initialHtml={form.description} readOnly={isSaving} onChange={(description) => setForm((current) => ({ ...current, description }))} />{isSubtask ? <Text testID="schedule-subtask-hint" style={styles.caption}>La subtarea hereda su relación con la tarea principal seleccionada.</Text> : null}{!editingTask && !isSubtask && <View style={styles.subtasksSection}><View style={styles.subtasksHeader}><View style={styles.fieldLabelRow}><Ionicons name="layers-outline" size={22} color={Colors.text} /><Text style={styles.sectionTitleInline}>Subtareas ({subtaskDrafts.length})</Text></View><TouchableOpacity testID="schedule-add-subtask-draft" accessibilityRole="button" accessibilityLabel="Agregar subtarea" onPress={() => setSubtaskDrafts((curr) => [...curr, { key: `sub-${Date.now()}-${curr.length}`, title: '', description: '', assigneeId: null, progressPct: '0', startDate: form.startDate, endDate: form.endDate }])} style={styles.addSubtaskPill}><Ionicons name="add" size={18} color={Colors.primary} /><Text style={styles.addSubtaskPillText}>Agregar subtarea</Text></TouchableOpacity></View>{subtaskDrafts.length === 0 && <Text style={styles.emptyText}>Sin subtareas. Agrega una para desglosar el trabajo de esta tarea.</Text>}{subtaskDrafts.map((draft, idx) => <View key={draft.key} style={[styles.subtaskDraftCard, { zIndex: subtaskDrafts.length - idx + 2 }]}><View style={styles.subtaskDraftRow}><View style={styles.subtaskDraftInput}><Input label={`Subtarea ${idx + 1}`} value={draft.title} placeholder="Ej. Replanteo de muro" onChangeText={(title) => setSubtaskDrafts((curr) => curr.map((item) => item.key === draft.key ? { ...item, title } : item))} /></View><View style={styles.subtaskProgressInput}><Input testID={`schedule-subtask-progress-${idx}`} label="Progreso (%)" keyboardType="numeric" value={draft.progressPct} onChangeText={(progressPct) => setSubtaskDrafts((curr) => curr.map((item) => item.key === draft.key ? { ...item, progressPct } : item))} /></View><TouchableOpacity accessibilityRole="button" accessibilityLabel={`Eliminar subtarea ${idx + 1}`} onPress={() => setSubtaskDrafts((curr) => curr.filter((item) => item.key !== draft.key))} style={styles.closeIconButton}><Ionicons name="trash-outline" size={20} color={Colors.dangerDark} /></TouchableOpacity></View><View style={[styles.fieldRow, styles.subtaskFieldsRow]}><View style={styles.fieldHalf}><SearchableSelect testID={`schedule-subtask-assignee-${idx}`} label="Responsable subtarea (opcional)" options={assigneeOptions} value={draft.assigneeId ?? ''} placeholder="Buscar usuario del tenant..." onChange={(assigneeId) => setSubtaskDrafts((curr) => curr.map((item) => item.key === draft.key ? { ...item, assigneeId: assigneeId || null } : item))} /></View><View style={styles.fieldHalf}><DateRangePicker testID={`schedule-subtask-date-range-${idx}`} startDate={draft.startDate} endDate={draft.endDate} onChange={(startDate, endDate) => setSubtaskDrafts((curr) => curr.map((item) => item.key === draft.key ? { ...item, startDate, endDate } : item))} /></View></View><View style={styles.fieldLabelRow}><Ionicons name="document-text-outline" size={16} color={Colors.text} /><Text style={styles.subtaskDescriptionLabel}>Descripción (opcional)</Text></View><RichTextEditor key={draft.key} testID={`schedule-subtask-description-${idx}`} initialHtml={draft.description} readOnly={isSaving} onChange={(description) => setSubtaskDrafts((curr) => curr.map((item) => item.key === draft.key ? { ...item, description } : item))} /></View>)}</View>}<View style={styles.editorFooter}><Button testID="schedule-save-task" label={isSaving ? 'Guardando...' : 'Guardar'} loading={isSaving} onPress={() => void saveTask()} /><Button label="Cancelar" variant="ghost" onPress={returnToDetail} /></View></ScrollView>
        ) : panel === 'confirm' && confirmTask ? (
          <View style={styles.confirmContent}><Text style={styles.modalTitle}>Eliminar tarea</Text><Text style={styles.confirmText}>¿Quieres eliminar “{confirmTask.title}”? Si tiene subtareas, la API conservará la tarea y devolverá un conflicto.</Text>{deleteError && <Text testID="schedule-delete-error" style={styles.formErrorText}>{deleteError}</Text>}<Button testID="schedule-confirm-delete" label={isSaving ? 'Eliminando...' : 'Eliminar'} variant="danger" loading={isSaving} onPress={() => void removeTask()} /><Button label="Cancelar" variant="ghost" onPress={returnToDetail} /></View>
        ) : null}

      </ResponsiveModalSurface></Modal>
    </View>
  );
}


function TaskRow({ task, canWrite, onEdit, onDelete, onAddChild }: { task: ProjectTask; canWrite: boolean; onEdit: (task: ProjectTask) => void; onDelete: (task: ProjectTask) => void; onAddChild: () => void }) {
  return <Card style={[styles.taskCard, Boolean(task.parentId) && styles.childCard]}><View style={styles.taskHeader}><View style={styles.taskText}><Text style={styles.taskTitle}>{task.title}</Text><Text style={styles.dateText}>{task.startDate} al {task.endDate}</Text></View><Badge label={statusLabel(task.status)} variant={statusVariant(task.status)} /></View><View style={styles.progressRow}><View style={styles.taskTrack}><View style={[styles.taskFill, { width: `${task.progressPct}%` }]} /></View><Text style={styles.taskPercent}>{task.progressPct}%</Text></View>{canWrite && <View style={styles.actions}><Button label="Editar" variant="outline" size="sm" onPress={() => onEdit(task)} />{!task.parentId && <Button label="Subtarea" variant="ghost" size="sm" onPress={onAddChild} />}<Button label="Eliminar" variant="ghost" size="sm" onPress={() => onDelete(task)} textStyle={styles.dangerText} /></View>}</Card>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background }, scrollContent: { padding: Spacing.md, paddingBottom: 48 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl, backgroundColor: Colors.background }, title: { ...Typography.headline, color: Colors.text }, caption: { ...Typography.body, color: Colors.textSecondary, marginBottom: Spacing.md }, projectDropdown: { borderWidth: 1, borderColor: Colors.borderMedium, borderRadius: Radii.md, backgroundColor: Colors.surface, marginBottom: Spacing.md }, dropdownState: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', padding: Spacing.md }, projectOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border }, projectOptionText: { ...Typography.body, color: Colors.text }, activeProjectCard: { marginBottom: Spacing.md }, activeProjectLabel: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700', textTransform: 'uppercase' }, activeProjectName: { ...Typography.title, color: Colors.text }, summaryCard: { marginBottom: Spacing.md }, summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.md }, summaryLabel: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700' }, summaryPercent: { ...Typography.display, color: Colors.secondary }, summarySub: { ...Typography.caption, color: Colors.textSecondary }, summaryTrack: { height: 8, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden', marginTop: Spacing.sm }, summaryFill: { height: '100%', borderRadius: Radii.full, backgroundColor: Colors.primary }, stateRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', padding: Spacing.md }, stateText: { ...Typography.body, color: Colors.textSecondary }, errorCard: { borderColor: Colors.danger }, errorText: { ...Typography.body, color: Colors.dangerDark, textAlign: 'center' }, filter: { marginBottom: Spacing.md }, sectionTitle: { ...Typography.title, color: Colors.text, marginBottom: Spacing.sm }, taskCard: { marginBottom: Spacing.sm }, childCard: { marginLeft: Spacing.lg, borderLeftWidth: 3, borderLeftColor: Colors.info }, taskHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }, taskText: { flex: 1 },
taskTitle: { ...Typography.bodyBold, color: Colors.text }, dateText: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.xs }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md }, taskTrack: { flex: 1, height: 7, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, overflow: 'hidden' }, taskFill: { height: '100%', borderRadius: Radii.full, backgroundColor: Colors.primary }, taskPercent: { ...Typography.caption, color: Colors.text, fontWeight: '700', width: 38, textAlign: 'right' }, actions: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.sm }, modalContent: { padding: Spacing.lg, gap: Spacing.sm }, editorHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm }, editorHeaderIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight }, editorHeaderText: { flex: 1, minWidth: 140, gap: 2 }, modalTitle: { ...Typography.headline, color: Colors.text }, editorSubtitle: { ...Typography.body, color: Colors.textSecondary }, statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radii.full }, statusPillText: { fontSize: 12, fontWeight: '800' }, closeIconButton: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' }, editorDivider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.xs }, fieldRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md }, fieldRowElevated: { position: 'relative', zIndex: 30 }, fieldHalf: { flex: 1, minWidth: 220, gap: Spacing.xs }, fieldLabelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: Spacing.xs }, editorLabel: { ...Typography.bodyBold, color: Colors.text }, sectionTitleInline: { ...Typography.title, color: Colors.text }, dateRow: { flexDirection: 'row', gap: Spacing.sm }, dateInput: { flex: 1 }, subtasksSection: { gap: Spacing.sm, marginTop: Spacing.md, position: 'relative', zIndex: 25 }, subtasksHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' }, addSubtaskPill: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing.md, borderRadius: Radii.full, backgroundColor: Colors.primaryLight }, addSubtaskPillText: { ...Typography.bodyBold, color: Colors.primaryHover }, subtaskDraftCard: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.lg, backgroundColor: Colors.surface, gap: Spacing.sm, position: 'relative' }, subtaskDraftRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.xs }, subtaskDraftInput: { flex: 1 }, subtaskProgressInput: { width: 110 }, subtaskDescriptionLabel: { ...Typography.caption, color: Colors.text, fontWeight: '700' }, subtaskFieldsRow: { position: 'relative', zIndex: 10 }, editorFooter: { gap: Spacing.xs, marginTop: Spacing.md, position: 'relative', zIndex: 1 }, confirmContent: { padding: Spacing.lg, gap: Spacing.md }, confirmText: { ...Typography.body, color: Colors.textSecondary }, dangerText: { color: Colors.dangerDark }, formErrorText: { ...Typography.caption, color: Colors.dangerDark, fontWeight: '700' }, emptyText: { ...Typography.body, color: Colors.textSecondary },
});
