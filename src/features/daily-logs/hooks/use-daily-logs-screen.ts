// src/features/daily-logs/hooks/use-daily-logs-screen.ts
// Hook que encapsula el estado, carga, formulario y acciones de la Bitácora Diaria.
import { toLocalDate } from '@/lib/date';
import { useEffect, useMemo, useState } from 'react';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { buildProjectSelector } from '@/lib/project-selector';
import { useAuthStore } from '@/stores/auth-store';
import {
  useDailyLogStore,
  type DailyLogEntry,
  type WeatherType,
} from '@/stores/daily-log-store';
import { useProjectStore } from '@/stores/project-store';

export interface PendingPhoto {
  id: string;
  uri: string;
  caption: string;
}

export function useDailyLogsScreen() {
  const {
    logs,
    isLoading,
    isSaving,
    error,
    fetchDailyLogs,
    createLogRemote,
    updateLogRemote,
    setLogVisibilityRemote,
    deleteLogRemote,
  } = useDailyLogStore();

  const {
    activeProjectId,
    projects,
    isLoading: projectsLoading,
    error: projectsError,
    setActiveProjectId,
    fetchProjects,
  } = useProjectStore();

  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewProjects = hasPermission('projects.view');
  const canViewDailyLogs = hasPermission('dailylogs.view');
  const canCreate = canViewDailyLogs;
  const canDelete = hasPermission('dailylogs.manage');

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const [projectSearch, setProjectSearch] = useState('');
  const [projectDropdownVisible, setProjectDropdownVisible] = useState(false);
  const dropdownProjects = useMemo(
    () => buildProjectSelector(projects, projectSearch).dropdown,
    [projects, projectSearch]
  );

  const [formVisible, setFormVisible] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editingLog, setEditingLog] = useState<DailyLogEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyLogEntry | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [detailLog, setDetailLog] = useState<DailyLogEntry | null>(null);

  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [officials, setOfficials] = useState('3');
  const [helpers, setHelpers] = useState('2');
  const [downtimeHours, setDowntimeHours] = useState('0');
  const [downtimeReason, setDowntimeReason] = useState('');
  const [notes, setNotes] = useState('');
  const [visibleToClient, setVisibleToClient] = useState(true);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (canViewProjects) {
      void fetchProjects();
    }
  }, [canViewProjects, fetchProjects]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    setPage(1);
    if (!activeProjectId || !canViewDailyLogs) return;
    void fetchDailyLogs(activeProjectId);
  }, [activeProjectId, canViewDailyLogs, fetchDailyLogs]);

  const resetForm = () => {
    setWeather('sunny');
    setOfficials('3');
    setHelpers('2');
    setDowntimeHours('0');
    setDowntimeReason('');
    setNotes('');
    setVisibleToClient(true);
    setPendingPhotos([]);
    setFormError(null);
  };

  const openCreateForm = () => {
    setEditingLog(null);
    resetForm();
    setFormVisible(true);
  };

  const openEditForm = (log: DailyLogEntry) => {
    setEditingLog(log);
    setWeather(log.weather);
    setOfficials(String(log.officials_count));
    setHelpers(String(log.helpers_count));
    setDowntimeHours(String(log.downtime_hours));
    setDowntimeReason(log.downtime_reason);
    setNotes(log.notes);
    setVisibleToClient(log.visible_to_client);
    setPendingPhotos([]);
    setFormError(null);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setEditingLog(null);
    resetForm();
  };

  const handleAddPhoto = async (source: 'camera' | 'library') => {
    setIsCapturing(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200 });
    setIsCapturing(false);
    if (uri) {
      setPendingPhotos((prev) => [
        ...prev,
        { id: `photo_${Date.now()}_${prev.length}`, uri, caption: 'Foto de avance diario' },
      ]);
    }
  };

  const handleSaveLog = async () => {
    if (!notes.trim()) {
      setFormError('Describe las actividades y avances de la jornada antes de guardar.');
      return;
    }
    if (!activeProjectId) {
      setFormError('Selecciona una obra activa para registrar la bitácora.');
      return;
    }

    const offCount = parseInt(officials, 10) || 0;
    const helpCount = parseInt(helpers, 10) || 0;
    const downtime = parseFloat(downtimeHours) || 0;
    const input = {
      date: toLocalDate(),
      weather,
      officialsCount: offCount,
      helpersCount: helpCount,
      downtimeHours: weather === 'rainy' ? downtime : 0,
      downtimeReason: weather === 'rainy' ? downtimeReason.trim() : '',
      notes: notes.trim(),
      visibleToClient,
      authorName: user?.name || 'Usuario',
      authorRole: activeTenant?.role || 'Miembro',
    };

    setFormError(null);
    try {
      if (editingLog) {
        await updateLogRemote(
          activeProjectId,
          editingLog.id,
          { ...input, date: editingLog.date },
          pendingPhotos
        );
      } else {
        await createLogRemote(activeProjectId, input, pendingPhotos);
      }
      closeForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la bitácora.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !activeProjectId) return;
    try {
      await deleteLogRemote(activeProjectId, deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    }
  };

  const handleRefresh = () => {
    if (activeProjectId) void fetchDailyLogs(activeProjectId);
  };

  return {
    logs,
    isLoading,
    isSaving,
    error,
    activeProjectId,
    activeProject,
    projectsLoading,
    projectsError,
    setActiveProjectId,
    fetchProjects,
    setLogVisibilityRemote,
    canViewDailyLogs,
    canCreate,
    canDelete,
    projectSearch,
    setProjectSearch,
    projectDropdownVisible,
    setProjectDropdownVisible,
    dropdownProjects,
    formVisible,
    editingLog,
    isEditing: Boolean(editingLog),
    deleteTarget,
    setDeleteTarget,
    selectedPhoto,
    setSelectedPhoto,
    detailLog,
    setDetailLog,
    weather,
    setWeather,
    officials,
    setOfficials,
    helpers,
    setHelpers,
    downtimeHours,
    setDowntimeHours,
    downtimeReason,
    setDowntimeReason,
    notes,
    setNotes,
    visibleToClient,
    setVisibleToClient,
    pendingPhotos,
    setPendingPhotos,
    formError,
    isCapturing,
    openCreateForm,
    openEditForm,
    closeForm,
    handleAddPhoto,
    handleSaveLog,
    handleConfirmDelete,
    handleRefresh,
    page,
    setPage,
    limit,
    setLimit: (next: number) => {
      setLimit(next);
      setPage(1);
    },
  };
}
