// src/features/projects/hooks/use-projects-list.ts
// Hook para el listado del módulo Proyectos (/projects).
import { statusApi } from '@/features/projects/status-api';
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCrmAssignees } from '@/features/crm/hooks/use-crm-assignees';
import { useAuthStore } from '@/stores/auth-store';
import { useDesignStore } from '@/stores/design-store';
import { useProjectStore, type Project } from '@/stores/project-store';
import type { EditProjectInput } from '../components/EditProjectModal';

export type ProjectStatusFilter = 'all' | Project['status'];

export function useProjectsList() {
  const router = useRouter();
  const projects = useProjectStore((s) => s.projects);
  const isLoading = useProjectStore((s) => s.isLoading);
  const error = useProjectStore((s) => s.error);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const updateProjectRemote = useProjectStore((s) => s.updateProjectRemote);
  const deleteProjectRemote = useProjectStore((s) => s.deleteProjectRemote);
  const setActiveProjectId = useProjectStore((s) => s.setActiveProjectId);
  const canManageProjects = useAuthStore((s) => s.hasPermission('projects.manage'));

  const designs = useDesignStore((s) => s.projects);
  const fetchDesigns = useDesignStore((s) => s.fetchDesigns);
  const { assignees } = useCrmAssignees();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatusFilter>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [refreshing, setRefreshing] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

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
      void loadData(false);
    }, [loadData])
  );

  const assigneeNameById = useMemo(
    () => new Map(assignees.map((a) => [a.userId, a.name])),
    [assignees]
  );

  const designsCountByProjectId = useMemo(() => {
    const map = new Map<string, number>();
    for (const project of projects) {
      const count = designs.filter(
        (d) => d.projectId === project.id || (Boolean(project.lead_id) && d.leadId === project.lead_id)
      ).length;
      map.set(project.id, count);
    }
    return map;
  }, [projects, designs]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== 'all' && project.status !== statusFilter) return false;
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        project.client_name.toLowerCase().includes(q) ||
        project.address.toLowerCase().includes(q) ||
        (project.city || '').toLowerCase().includes(q) ||
        (project.project_type || '').toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedProjects = useMemo(() => {
    const start = (safePage - 1) * limit;
    return filteredProjects.slice(start, start + limit);
  }, [filteredProjects, safePage, limit]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (next: ProjectStatusFilter) => {
    setStatusFilter(next);
    setPage(1);
  };

  const handleLimitChange = (nextLimit: number) => {
    setLimit(nextLimit);
    setPage(1);
  };

  const handleOpenProject = (project: Project) => {
    setActiveProjectId(project.id);
    router.push(`/projects/${project.id}` as any);
  };

  const handleOpenCosting = (project: Project) => {
    setActiveProjectId(project.id);
    router.navigate('/(tabs)/costing' as any);
  };

  const handleOpenSchedule = (project: Project) => {
    setActiveProjectId(project.id);
    router.navigate('/(tabs)/schedule' as any);
  };

  const handleSaveEdit = async (projectId: string, input: EditProjectInput) => {
    await updateProjectRemote(projectId, input);
  };

  const handleConfirmDelete = async (project: Project) => {
    await deleteProjectRemote(project.id);
  };

  const handlePauseInstead = async (project: Project) => {
    await statusApi.change(project.id, 'paused', 'Suspendida en lugar de eliminar');
    await fetchProjects();
  };

  return {
    projects,
    filteredProjects,
    paginatedProjects,
    page: safePage,
    limit,
    total: filteredProjects.length,
    totalPages,
    setPage,
    handleLimitChange,
    canManageProjects,
    assignees,
    editingProject,
    setEditingProject,
    deletingProject,
    setDeletingProject,
    handleSaveEdit,
    handleConfirmDelete,
    handlePauseInstead,
    isLoading,
    refreshing,
    error,
    search,
    setSearch: handleSearchChange,
    statusFilter,
    setStatusFilter: handleStatusFilterChange,
    loadData,
    assigneeNameById,
    designsCountByProjectId,
    handleOpenProject,
    handleOpenCosting,
    handleOpenSchedule,
    router,
  };
}
