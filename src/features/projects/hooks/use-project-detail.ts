// src/features/projects/hooks/use-project-detail.ts
// Hook para el detalle de un proyecto (/projects/[id]) y sus diseños vinculados.
import { statusApi } from '@/features/projects/status-api';
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCrmAssignees } from '@/features/crm/hooks/use-crm-assignees';
import type { CreateDesignProjectInput } from '@/features/designs/components/CreateDesignProjectModal';
import { projectSpacesToDesignSeeds } from '@/features/designs/utils/project-spaces';
import { useAuthStore } from '@/stores/auth-store';
import { useDesignStore } from '@/stores/design-store';
import { useProjectStore, type Project } from '@/stores/project-store';
import type { EditProjectInput } from '../components/EditProjectModal';

export function useProjectDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = typeof id === 'string' ? id : '';

  const projects = useProjectStore((s) => s.projects);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const updateProjectRemote = useProjectStore((s) => s.updateProjectRemote);
  const deleteProjectRemote = useProjectStore((s) => s.deleteProjectRemote);
  const setActiveProjectId = useProjectStore((s) => s.setActiveProjectId);
  const canManageProjects = useAuthStore((s) => s.hasPermission('projects.manage'));

  const designs = useDesignStore((s) => s.projects);
  const fetchDesigns = useDesignStore((s) => s.fetchDesigns);
  const createDesignProject = useDesignStore((s) => s.createProject);
  const { assignees } = useCrmAssignees();

  const [createDesignVisible, setCreateDesignVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (asRefresh = false) => {
      if (asRefresh) setRefreshing(true);
      try {
        await Promise.all([fetchProjects(), fetchDesigns()]);
      } finally {
        if (asRefresh) setRefreshing(false);
      }
    },
    [fetchProjects, fetchDesigns]
  );

  useFocusEffect(
    useCallback(() => {
      if (projectId) setActiveProjectId(projectId);
      void loadData(false);
    }, [projectId, setActiveProjectId, loadData])
  );

  const project = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId]
  );

  const linkedDesigns = useMemo(() => {
    if (!project) return [];
    return designs.filter(
      (d) => d.projectId === project.id || (Boolean(project.lead_id) && d.leadId === project.lead_id)
    );
  }, [designs, project]);

  const assigneeName = useMemo(() => {
    if (!project?.assigned_user_id) return null;
    return assignees.find((a) => a.userId === project.assigned_user_id)?.name ?? null;
  }, [assignees, project]);

  const handleCreateDesign = (data: CreateDesignProjectInput) => {
    if (!project) return;
    const created = createDesignProject({
      leadId: project.lead_id || data.leadId || '',
      projectId: project.id,
      projectName: data.projectName,
      clientName: data.clientName,
      clientPhone: data.clientPhone || project.client_phone || 'Sin registrar',
      clientAddress: data.clientAddress || project.address || 'Dirección por confirmar',
      initialSpaces: projectSpacesToDesignSeeds(project.initial_spaces),
    });
    setCreateDesignVisible(false);
    router.push(`/designs/${created.id}` as any);
  };

  const handleOpenCosting = () => {
    if (project) setActiveProjectId(project.id);
    router.navigate('/(tabs)/costing' as any);
  };

  const handleOpenSchedule = () => {
    if (project) setActiveProjectId(project.id);
    router.navigate('/(tabs)/schedule' as any);
  };

  const handleSaveEdit = async (targetId: string, input: EditProjectInput) => {
    await updateProjectRemote(targetId, input);
  };

  const handleConfirmDelete = async (target: Project) => {
    await deleteProjectRemote(target.id);
    router.replace('/projects' as any);
  };

  const handlePauseInstead = async (target: Project) => {
    await statusApi.change(target.id, 'paused', 'Suspendida en lugar de eliminar');
    await fetchProjects();
  };

  return {
    router,
    project,
    linkedDesigns,
    assignees,
    assigneeName,
    canManageProjects,
    refreshing,
    loadData,
    createDesignVisible,
    setCreateDesignVisible,
    editVisible,
    setEditVisible,
    deleteVisible,
    setDeleteVisible,
    handleSaveEdit,
    handleConfirmDelete,
    handlePauseInstead,
    handleCreateDesign,
    handleOpenCosting,
    handleOpenSchedule,
  };
}
