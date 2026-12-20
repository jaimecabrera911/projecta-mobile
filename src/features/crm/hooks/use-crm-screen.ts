// src/features/crm/hooks/use-crm-screen.ts
// Hook que encapsula el estado, filtros, métricas y handlers del tablero CRM (Kanban y Lista).
import { useCallback, useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { CreateDesignProjectInput } from '@/features/designs/components/CreateDesignProjectModal';
import { projectSpacesToDesignSeeds } from '@/features/designs/utils/project-spaces';
import { isPlatformSuperAdminContext, useAuthStore } from '@/stores/auth-store';
import type { Budget } from '@/stores/budget-store';
import { getCrmErrorMessage, useCrmStore } from '@/stores/crm-store';
import { useCrmAssignees } from './use-crm-assignees';
import type { CreateProjectFromLeadInput } from '../components/CreateProjectFromLeadModal';
import { useDesignStore } from '@/stores/design-store';
import { useProjectStore } from '@/stores/project-store';
import {
  LEAD_STAGES_CONFIG,
  LEAD_TO_BACKEND_STAGE,
  useLeadStore,
  type Lead,
  type LeadStage,
} from '@/stores/lead-store';

export function useCrmScreen() {
  const router = useRouter();
  const { leads, setLocalDealMeta } = useLeadStore();
  const designProjects = useDesignStore((s) => s.projects);
  const fetchDesigns = useDesignStore((s) => s.fetchDesigns);
  const getDesignByLeadId = useDesignStore((s) => s.getProjectByLeadId);
  const createDesignProject = useDesignStore((s) => s.createProject);
  const projects = useProjectStore((s) => s.projects);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const createProjectRemote = useProjectStore((s) => s.createProjectRemote);
  const updateProjectRemote = useProjectStore((s) => s.updateProjectRemote);
  const setActiveProjectId = useProjectStore((s) => s.setActiveProjectId);
  const crmClientsCount = useCrmStore((s) => s.clients.length);
  const fetchCRMData = useCrmStore((s) => s.fetchCRMData);
  const crmLoading = useCrmStore((s) => s.loading);
  const crmRefreshing = useCrmStore((s) => s.refreshing);
  const crmError = useCrmStore((s) => s.error);
  const moveDealStage = useCrmStore((s) => s.moveDealStage);
  const updateDeal = useCrmStore((s) => s.updateDeal);
  const updateClient = useCrmStore((s) => s.updateClient);
  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const isPlatformContext = isPlatformSuperAdminContext(user, activeTenant);

  const canViewDeals = hasPermission('crm.deals.view');
  const canManageDeals = hasPermission('crm.deals.manage');
  const canViewClients = hasPermission('crm.clients.view');
  const canManageClients = hasPermission('crm.clients.manage');
  const canViewBranches = hasPermission('branches.view');
  const canViewActivities = hasPermission('crm.activities.view');

  const loadCrm = useCallback(
    async (silent = false) => {
      await Promise.all([
        fetchCRMData({
          silent,
          canViewBranches,
          canViewClients: canViewClients || canViewDeals,
          canViewDeals,
          canViewActivities,
        }),
        canViewDeals ? fetchDesigns() : Promise.resolve(),
        canViewDeals ? fetchProjects() : Promise.resolve(),
      ]);
    },
    [fetchCRMData, fetchDesigns, fetchProjects, canViewBranches, canViewClients, canViewDeals, canViewActivities]
  );

  useFocusEffect(
    useCallback(() => {
      if (!isPlatformContext) {
        void loadCrm();
      }
    }, [isPlatformContext, loadCrm])
  );

  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [listSearch, setListSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [listLimit, setListLimit] = useState(10);

  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [hoveredColumnStage, setHoveredColumnStage] = useState<LeadStage | null>(null);
  const [quickMoveLead, setQuickMoveLead] = useState<Lead | null>(null);

  const [publicCaptureModalVisible, setPublicCaptureModalVisible] = useState(false);
  const [stageModalLead, setStageModalLead] = useState<Lead | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [createBudgetModalVisible, setCreateBudgetModalVisible] = useState(false);
  const [budgetLead, setBudgetLead] = useState<Lead | null>(null);
  const [actionMenuLead, setActionMenuLead] = useState<Lead | null>(null);
  const [assignLead, setAssignLead] = useState<Lead | null>(null);
  const { assignees } = useCrmAssignees();
  const [deleteConfirmLead, setDeleteConfirmLead] = useState<Lead | null>(null);
  const [designModalLead, setDesignModalLead] = useState<Lead | null>(null);
  const [projectModalLead, setProjectModalLead] = useState<Lead | null>(null);
  const [commentsLead, setCommentsLead] = useState<Lead | null>(null);

  const designModalInitialSpaces = useMemo(
    () =>
      designModalLead
        ? projects.find((p) => p.lead_id === designModalLead.id)?.initial_spaces || []
        : [],
    [designModalLead, projects]
  );

  const designLeadIds = useMemo(
    () => new Set(designProjects.map((p) => p.leadId).filter(Boolean)),
    [designProjects]
  );

  const projectLeadIds = useMemo(
    () => new Set(projects.map((p) => p.lead_id).filter((id): id is string => Boolean(id))),
    [projects]
  );

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'danger' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  const handleDeleteLead = (lead: Lead) => {
    setDeleteConfirmLead(lead);
  };

  const handleConfirmDeleteLead = async () => {
    if (!deleteConfirmLead) return;
    const name = deleteConfirmLead.name;
    if (!canManageDeals) {
      showToast('No tienes permiso para modificar tratos del CRM.', 'warning');
      return;
    }
    try {
      await moveDealStage(deleteConfirmLead.id, 'lost', 'Descartado desde la app móvil');
      setDeleteConfirmLead(null);
      showToast(`Prospecto "${name}" marcado como perdido`, 'info');
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo actualizar el prospecto.'), 'danger');
    }
  };

  const handleOpenCreateBudget = (lead: Lead) => {
    setBudgetLead(lead);
    setCreateBudgetModalVisible(true);
  };

  const handleOpenDesign = (lead: Lead) => {
    const existing = getDesignByLeadId(lead.id);
    if (existing) {
      router.push(`/designs/${existing.id}` as any);
      return;
    }
    const existingProject = projects.find((p) => p.lead_id === lead.id);
    if (existingProject) {
      setActiveProjectId(existingProject.id);
      setDesignModalLead(lead);
      return;
    }
    setProjectModalLead(lead);
  };

  const handleOpenProject = (lead: Lead) => {
    const existingProject = projects.find((p) => p.lead_id === lead.id);
    if (existingProject) {
      setActiveProjectId(existingProject.id);
      router.push(`/projects/${existingProject.id}` as any);
      return;
    }
    setProjectModalLead(lead);
  };

  const handleCreateProjectFromLead = async (input: CreateProjectFromLeadInput) => {
    const targetLead = leads.find((l) => l.id === input.leadId) || projectModalLead;
    const estimatedEndIso = input.estimatedEndDate
      ? `${input.estimatedEndDate}T18:00:00Z`
      : undefined;

    const createdProject = await createProjectRemote({
      name: input.name,
      clientId: input.clientId,
      address: input.address,
      clientName: input.clientName,
      clientPhone: input.clientPhone,
      department: input.department,
      city: input.city,
      projectType: input.projectType,
      assignedUserId: input.assignedUserId,
      estimatedEndDate: estimatedEndIso,
      notes: input.notes,
      initialSpaces: input.initialSpaces.map((s) => s.name),
      dealId: input.leadId,
      initialBudget: input.initialBudget || 0,
    });

    let project = createdProject;
    if (input.clientId && createdProject.client_id !== input.clientId) {
      project = await updateProjectRemote(createdProject.id, {
        clientId: input.clientId,
      }).catch(() => createdProject);
    }

    if (targetLead && targetLead.stage === 'new' && canManageDeals) {
      await moveDealStage(
        targetLead.id,
        LEAD_TO_BACKEND_STAGE.visit_scheduled,
        `Proyecto creado: ${project.name}`
      ).catch(() => undefined);
    }

    setProjectModalLead(null);

    if (input.openDesignsAfter) {
      const createdDesign = createDesignProject({
        leadId: input.leadId,
        projectId: createdProject.id,
        projectName: `Diseño ${input.name}`,
        clientName: input.clientName,
        clientPhone: input.clientPhone || 'Sin registrar',
        clientAddress: input.address || 'Dirección por confirmar',
        initialSpaces: input.initialSpaces,
      });
      showToast(`Proyecto "${project.name}" y diseño inicial creados`, 'success');
      setTimeout(() => {
        router.push(`/designs/${createdDesign.id}` as any);
      }, 300);
      return;
    }

    showToast(`Proyecto "${project.name}" creado correctamente`, 'success');
  };

  const handleCreateDesignProject = (data: CreateDesignProjectInput) => {
    const resolvedLeadId = data.leadId || designModalLead?.id || `lead_gen_${Date.now()}`;
    const existingProject = projects.find((p) => p.lead_id === resolvedLeadId);
    const created = createDesignProject({
      leadId: resolvedLeadId,
      ...(existingProject
        ? {
            projectId: existingProject.id,
            initialSpaces: projectSpacesToDesignSeeds(existingProject.initial_spaces),
          }
        : {}),
      projectName: data.projectName,
      clientName: data.clientName,
      clientPhone: data.clientPhone || 'Sin registrar',
      clientAddress: data.clientAddress || 'Dirección por confirmar',
    });
    setDesignModalLead(null);
    showToast(`Proyecto de diseño "${created.projectName}" creado`, 'success');
    setTimeout(() => {
      router.push(`/designs/${created.id}` as any);
    }, 350);
  };

  const handleBudgetCreated = async (newBudget: Budget) => {
    if (
      budgetLead &&
      canManageDeals &&
      (budgetLead.stage === 'new' || budgetLead.stage === 'visit_scheduled')
    ) {
      try {
        await moveDealStage(budgetLead.id, 'budgeting');
      } catch (err) {
        showToast(
          getCrmErrorMessage(err, 'Presupuesto creado, pero no se pudo mover la etapa en CRM.'),
          'warning'
        );
      }
    }
    setCreateBudgetModalVisible(false);
    setBudgetLead(null);
    showToast(`Presupuesto para ${newBudget.client_name} creado`, 'success');
    router.push(`/budgets/${newBudget.id}` as any);
  };

  const countByStage = (stage: LeadStage) => leads.filter((l) => l.stage === stage).length;
  const webLeadsCount = leads.filter((l) => l.origin === 'web').length;

  const filterOptions = [
    { value: 'all', label: `Todos (${leads.length})` },
    { value: 'new', label: `Nuevos (${countByStage('new')})` },
    { value: 'visit_scheduled', label: `Visita (${countByStage('visit_scheduled')})` },
    { value: 'in_budget', label: `En Presupuesto (${countByStage('in_budget')})` },
    { value: 'proposal_sent', label: `Propuesta (${countByStage('proposal_sent')})` },
    { value: 'negotiation', label: `Negociación (${countByStage('negotiation')})` },
    { value: 'won', label: `Ganadas (${countByStage('won')})` },
    { value: 'lost', label: `Perdidas (${countByStage('lost')})` },
  ];

  const filteredLeads = useMemo(() => {
    if (selectedFilter === 'all') return leads;
    return leads.filter((lead) => lead.stage === selectedFilter);
  }, [leads, selectedFilter]);

  const listFilteredLeads = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return filteredLeads;
    return filteredLeads.filter((lead) =>
      [lead.name, lead.address, lead.phone, lead.project_type, lead.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [filteredLeads, listSearch]);

  const listTotalPages = Math.max(1, Math.ceil(listFilteredLeads.length / listLimit));
  const listSafePage = Math.min(listPage, listTotalPages);
  const paginatedListLeads = useMemo(() => {
    const start = (listSafePage - 1) * listLimit;
    return listFilteredLeads.slice(start, start + listLimit);
  }, [listFilteredLeads, listSafePage, listLimit]);

  const totalPipelineValue = useMemo(
    () =>
      leads
        .filter((l) => l.stage !== 'lost')
        .reduce((acc, l) => acc + (l.estimated_budget || 0), 0),
    [leads]
  );

  const activeLeadsCount = useMemo(
    () => leads.filter((l) => l.stage !== 'lost' && l.stage !== 'won').length,
    [leads]
  );

  const filteredStageValue = useMemo(
    () =>
      filteredLeads
        .filter((l) => l.stage !== 'lost')
        .reduce((acc, l) => acc + (l.estimated_budget || 0), 0),
    [filteredLeads]
  );

  const handleCall = (phone: string) => {
    const cleanNumber = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanNumber}`).catch(() => {
      showToast('No se pudo iniciar la llamada en este dispositivo.', 'danger');
    });
  };

  const handleWhatsApp = (
    phone: string,
    clientName: string,
    projectType: string,
    address: string
  ) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(
      `Hola ${clientName}, te escribimos de ObraFlow respecto a tu solicitud de cotización para el proyecto de ${projectType} en ${address}. ¿Cuándo te vendría bien coordinar la visita técnica?`
    );
    Linking.openURL(`https://wa.me/${cleanPhone}?text=${msg}`).catch(() => {
      showToast('No se pudo abrir WhatsApp en este dispositivo.', 'danger');
    });
  };

  const handleDropLead = async (leadId: string, targetStage: LeadStage) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;

    if (lead.stage === targetStage) {
      setDraggedLeadId(null);
      setHoveredColumnStage(null);
      return;
    }

    if (!canManageDeals) {
      showToast('No tienes permiso para mover tratos en el CRM.', 'warning');
      setDraggedLeadId(null);
      setHoveredColumnStage(null);
      setQuickMoveLead(null);
      return;
    }

    try {
      await moveDealStage(
        leadId,
        LEAD_TO_BACKEND_STAGE[targetStage],
        targetStage === 'lost' ? 'Perdido desde CRM móvil' : undefined
      );
      const targetLabel = LEAD_STAGES_CONFIG[targetStage].label;
      showToast(`${lead.name} movido a "${targetLabel}"`, 'success');
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo mover la etapa en CRM.'), 'danger');
    } finally {
      setDraggedLeadId(null);
      setHoveredColumnStage(null);
      setQuickMoveLead(null);
    }
  };

  const kanbanStages: LeadStage[] = [
    'new',
    'visit_scheduled',
    'in_budget',
    'proposal_sent',
    'negotiation',
    'won',
    'lost',
  ];

  const assigneeNameById = useMemo(
    () => new Map(assignees.map((m) => [m.userId, m.name])),
    [assignees],
  );

  const handleAssignLead = async (lead: Lead, userId: string | null) => {
    if (!canManageDeals) {
      showToast('No tienes permiso para modificar tratos del CRM.', 'warning');
      return;
    }
    try {
      await updateDeal(lead.id, { assignedUserId: userId });
      showToast(
        userId
          ? `Vendedor asignado: ${assigneeNameById.get(userId) ?? 'usuario'}`
          : 'Vendedor removido del prospecto',
        'success',
      );
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo asignar el vendedor.'), 'danger');
    }
  };

  return {
    assignees,
    assigneeNameById,
    assignLead,
    setAssignLead,
    handleAssignLead,
    router,
    leads,
    setLocalDealMeta,
    crmClientsCount,
    crmLoading,
    crmRefreshing,
    crmError,
    updateDeal,
    updateClient,
    moveDealStage,
    isPlatformContext,
    canViewDeals,
    canManageDeals,
    canViewClients,
    canManageClients,
    loadCrm,
    selectedFilter,
    setSelectedFilter,
    viewMode,
    setViewMode,
    listSearch,
    setListSearch,
    listPage,
    setListPage,
    listLimit,
    setListLimit,
    draggedLeadId,
    setDraggedLeadId,
    hoveredColumnStage,
    setHoveredColumnStage,
    quickMoveLead,
    setQuickMoveLead,
    publicCaptureModalVisible,
    setPublicCaptureModalVisible,
    stageModalLead,
    setStageModalLead,
    editingLead,
    setEditingLead,
    createBudgetModalVisible,
    setCreateBudgetModalVisible,
    budgetLead,
    setBudgetLead,
    actionMenuLead,
    setActionMenuLead,
    deleteConfirmLead,
    setDeleteConfirmLead,
    designModalLead,
    setDesignModalLead,
    designModalInitialSpaces,
    projectModalLead,
    setProjectModalLead,
    commentsLead,
    setCommentsLead,
    designLeadIds,
    projectLeadIds,
    toastVisible,
    setToastVisible,
    toastMessage,
    toastType,
    showToast,
    handleDeleteLead,
    handleConfirmDeleteLead,
    handleOpenCreateBudget,
    handleOpenDesign,
    handleOpenProject,
    handleCreateProjectFromLead,
    handleCreateDesignProject,
    handleBudgetCreated,
    webLeadsCount,
    filterOptions,
    filteredLeads,
    listFilteredLeads,
    listTotalPages,
    listSafePage,
    paginatedListLeads,
    totalPipelineValue,
    activeLeadsCount,
    filteredStageValue,
    handleCall,
    handleWhatsApp,
    handleDropLead,
    kanbanStages,
  };
}
