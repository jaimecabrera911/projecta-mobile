// src/app/(tabs)/index.tsx
// Tab 1: CRM Comercial y Embudo de Ventas de ObraFlow.
// Implementa HU-01, HU-02 y HU-03 con Drag & Drop entre tableros y acciones de solo iconos.
import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Card, Badge, Button, SelectChip, Toast, XStack, YStack } from '@/components/ui';
import {
  useLeadStore,
  LEAD_STAGES_CONFIG,
  LEAD_TO_BACKEND_STAGE,
  type Lead,
  type LeadStage,
} from '@/stores/lead-store';
import { useCrmStore, getCrmErrorMessage } from '@/stores/crm-store';
import { toCents } from '@/lib/crm-api';
import { isPlatformSuperAdminContext, useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/budget-math';
import { PublicCaptureModal } from '@/components/leads/PublicCaptureModal';
import { StagePickerModal } from '@/components/leads/StagePickerModal';
import { EditLeadModal } from '@/components/leads/EditLeadModal';
import { KanbanCard } from '@/components/leads/KanbanCard';
import { LeadsDataTable } from '@/components/leads/LeadsDataTable';
import { LeadActionMenuModal } from '@/components/leads/LeadActionMenuModal';
import { LeadDeleteConfirmModal } from '@/components/leads/LeadDeleteConfirmModal';
import { CreateBudgetModal } from '@/components/budgets/CreateBudgetModal';
import {
  CreateDesignProjectModal,
  type CreateDesignProjectInput,
} from '@/components/designs/CreateDesignProjectModal';
import { useDesignStore } from '@/stores/design-store';
import type { Budget } from '@/stores/budget-store';

export default function CRMScreen() {
  const router = useRouter();
  const { leads, setLocalDealMeta } = useLeadStore();
  const designProjects = useDesignStore((s) => s.projects);
  const fetchDesigns = useDesignStore((s) => s.fetchDesigns);
  const getDesignByLeadId = useDesignStore((s) => s.getProjectByLeadId);
  const createDesignProject = useDesignStore((s) => s.createProject);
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
      ]);
    },
    [fetchCRMData, fetchDesigns, canViewBranches, canViewClients, canViewDeals, canViewActivities]
  );

  useFocusEffect(
    useCallback(() => {
      if (!isPlatformContext) { void loadCrm(); }
    }, [loadCrm])
  );

  // Filtros y modo de visualización (Lista vs Kanban)
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [listSearch, setListSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [listLimit, setListLimit] = useState(10);

  // Estado de Drag and Drop entre tableros
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [hoveredColumnStage, setHoveredColumnStage] = useState<LeadStage | null>(null);
  const [quickMoveLead, setQuickMoveLead] = useState<Lead | null>(null);

  // Modales
  const [publicCaptureModalVisible, setPublicCaptureModalVisible] = useState(false);
  const [stageModalLead, setStageModalLead] = useState<Lead | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [createBudgetModalVisible, setCreateBudgetModalVisible] = useState(false);
  const [budgetLead, setBudgetLead] = useState<Lead | null>(null);
  const [actionMenuLead, setActionMenuLead] = useState<Lead | null>(null);
  const [deleteConfirmLead, setDeleteConfirmLead] = useState<Lead | null>(null);
  const [designModalLead, setDesignModalLead] = useState<Lead | null>(null);

  const designLeadIds = useMemo(
    () => new Set(designProjects.map((p) => p.leadId).filter(Boolean)),
    [designProjects]
  );

  // Toast feedback
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'danger' = 'success') => {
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
    // La API CRM no expone borrado de deals; se marca como perdido para conservar trazabilidad.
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
    setDesignModalLead(lead);
  };

  const handleCreateDesignProject = (data: CreateDesignProjectInput) => {
    const created = createDesignProject({
      leadId: data.leadId || designModalLead?.id || `lead_gen_${Date.now()}`,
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
    if (budgetLead && canManageDeals && (budgetLead.stage === 'new' || budgetLead.stage === 'visit_scheduled')) {
      try {
        await moveDealStage(budgetLead.id, 'budgeting');
      } catch (err) {
        showToast(getCrmErrorMessage(err, 'Presupuesto creado, pero no se pudo mover la etapa en CRM.'), 'warning');
      }
    }
    setCreateBudgetModalVisible(false);
    setBudgetLead(null);
    showToast(`Presupuesto para ${newBudget.client_name} creado`, 'success');
    router.push(`/budgets/${newBudget.id}` as any);
  };

  // Conteo dinámico de prospectos
  const countByStage = (stage: LeadStage) => leads.filter((l) => l.stage === stage).length;
  const webLeadsCount = leads.filter((l) => l.origin === 'web').length;

  // Chips de etapas con conteo en vivo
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

  // Filtrado de prospectos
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

  // Cálculos de métricas del pipeline
  const totalPipelineValue = useMemo(() => {
    return leads
      .filter((l) => l.stage !== 'lost')
      .reduce((acc, l) => acc + (l.estimated_budget || 0), 0);
  }, [leads]);

  const activeLeadsCount = useMemo(() => {
    return leads.filter((l) => l.stage !== 'lost' && l.stage !== 'won').length;
  }, [leads]);

  const filteredStageValue = useMemo(() => {
    return filteredLeads
      .filter((l) => l.stage !== 'lost')
      .reduce((acc, l) => acc + (l.estimated_budget || 0), 0);
  }, [filteredLeads]);

  // Comunicación rápida (HU-02)
  const handleCall = (phone: string) => {
    const cleanNumber = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanNumber}`).catch(() => {
      showToast('No se pudo iniciar la llamada en este dispositivo.', 'danger');
    });
  };

  const handleWhatsApp = (phone: string, clientName: string, projectType: string, address: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(
      `Hola ${clientName}, te escribimos de ObraFlow respecto a tu solicitud de cotización para el proyecto de ${projectType} en ${address}. ¿Cuándo te vendría bien coordinar la visita técnica?`
    );
    Linking.openURL(`https://wa.me/${cleanPhone}?text=${msg}`).catch(() => {
      showToast('No se pudo abrir WhatsApp en este dispositivo.', 'danger');
    });
  };

  // Drag & Drop: Asignar prospecto a una nueva columna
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

  // Etapas del Tablero Kanban horizontal
  const kanbanStages: LeadStage[] = [
    'new',
    'visit_scheduled',
    'in_budget',
    'proposal_sent',
    'negotiation',
    'won',
    'lost',
  ];

  if (isPlatformContext) { return <Redirect href="/(tabs)/platform" />; }

  return (
    <View style={styles.container}>
      {/* Cabecera Superior: Métricas en Vivo */}
      <YStack style={styles.topMetricsContainer}>
        <XStack style={styles.metricsRow}>
          <Card elevated={false} style={styles.metricCard}>
            <Text style={styles.metricLabel}>VALOR EN PIPELINE</Text>
            <Text style={styles.metricValue}>{formatMoney(totalPipelineValue)}</Text>
          </Card>
          <Card elevated={false} style={styles.metricCard}>
            <Text style={styles.metricLabel}>PROSPECTOS ACTIVOS</Text>
            <Text style={styles.metricValue}>{activeLeadsCount}</Text>
          </Card>
          {selectedFilter !== 'all' && (
            <Card elevated={false} style={[styles.metricCard, styles.metricCardHighlight]}>
              <Text style={styles.metricLabel}>EN ESTA ETAPA</Text>
              <Text style={[styles.metricValue, styles.metricValueHighlight]}>
                {formatMoney(filteredStageValue)}
              </Text>
            </Card>
          )}
        </XStack>

        {/* Fila de Herramientas: Captación Web (HU-02), Directorio de Clientes y Selector Kanban/Lista */}
        <XStack style={styles.toolsRow}>
          <XStack style={styles.toolsLeftGroup}>
            {/* Botón Captación Web */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setPublicCaptureModalVisible(true)}
              style={styles.webCaptureBtn}
              accessibilityRole="button"
              accessibilityLabel="Enlace y captación web de prospectos"
              testID="crm-web-capture-link-btn"
            >
              <Ionicons name="globe-outline" size={16} color={Colors.info} />
              <Text style={styles.webCaptureBtnText}>Captación Web</Text>
              <Badge
                label={`${webLeadsCount} Web`}
                variant="neutral"
                size="sm"
              />
            </TouchableOpacity>

            {/* Botón Directorio de Clientes */}
            {canViewClients && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/clients' as any)}
                style={styles.clientsDirectoryBtn}
                accessibilityRole="button"
                accessibilityLabel="Abrir directorio completo de clientes"
                testID="crm-clients-directory-btn"
              >
                <Ionicons name="people-outline" size={16} color={Colors.primaryHover} />
                <Text style={styles.clientsDirectoryBtnText}>Clientes</Text>
                <Badge
                  label={String(crmClientsCount)}
                  variant="primary"
                  size="sm"
                />
              </TouchableOpacity>
            )}
          </XStack>

          {/* Toggle de Vista: Kanban vs Lista */}
          <XStack style={styles.viewToggleGroup}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setViewMode('kanban')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'kanban' && styles.viewToggleBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Ver en tablero Kanban"
              testID="view-toggle-kanban"
            >
              <Ionicons
                name="grid-outline"
                size={14}
                color={viewMode === 'kanban' ? Colors.textInverse : Colors.textMuted}
              />
              <Text
                style={[
                  styles.viewToggleText,
                  viewMode === 'kanban' && styles.viewToggleTextActive,
                ]}
              >
                Kanban
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setViewMode('list')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'list' && styles.viewToggleBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Ver en lista"
              testID="view-toggle-list"
            >
              <Ionicons
                name="list"
                size={15}
                color={viewMode === 'list' ? Colors.textInverse : Colors.textMuted}
              />
              <Text
                style={[
                  styles.viewToggleText,
                  viewMode === 'list' && styles.viewToggleTextActive,
                ]}
              >
                Lista
              </Text>
            </TouchableOpacity>
          </XStack>
        </XStack>

        {/* Chips Horizontales de Etapas (HU-03) */}
        <SelectChip
          testID="crm-stage-filter-chips"
          options={filterOptions}
          selectedValue={selectedFilter}
          onSelect={(val) => {
            setSelectedFilter(val);
            setListPage(1);
          }}
          scrollable
          containerStyle={styles.chipsFilter}
        />
      </YStack>

      {/* Banner de Arrastre Activo si se está moviendo una tarjeta */}
      {draggedLeadId && (
        <XStack style={styles.dragNoticeBanner}>
          <Ionicons name="move" size={16} color={Colors.primary} />
          <Text style={styles.dragNoticeText}>
            Arrastra y suelta la tarjeta sobre la columna de destino
          </Text>
        </XStack>
      )}

      {/* Estado de carga / error del CRM */}
      {crmLoading && leads.length === 0 ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Cargando CRM...</Text>
        </View>
      ) : crmError && leads.length === 0 ? (
        <View style={styles.stateBox}>
          <Ionicons name="cloud-offline-outline" size={36} color={Colors.textMuted} />
          <Text style={styles.stateTitle}>No se pudo cargar el CRM</Text>
          <Text style={styles.stateText}>{crmError}</Text>
          <Button
            label="Reintentar"
            variant="outline"
            size="md"
            onPress={() => loadCrm()}
            style={{ marginTop: Spacing.md }}
          />
        </View>
      ) : /* Vista de Tablero Kanban con Drag & Drop entre Columnas */
      viewMode === 'kanban' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.kanbanScrollContent}
          testID="crm-kanban-board-scroll"
        >
          {kanbanStages.map((stageKey) => {
            const stageConfig = LEAD_STAGES_CONFIG[stageKey];
            const stageLeads = leads.filter((l) => l.stage === stageKey);
            const stageSum = stageLeads.reduce((acc, l) => acc + (l.estimated_budget || 0), 0);

            const isHovered = hoveredColumnStage === stageKey;
            const isFilteredStage = selectedFilter === 'all' || selectedFilter === stageKey;

            const columnContent = (
              <>
                {/* Cabecera de la Columna */}
                <View
                  style={[
                    styles.kanbanColumnHeader,
                    { borderTopColor: stageConfig.color },
                    isHovered && styles.kanbanColumnHeaderHovered,
                  ]}
                >
                  <XStack style={styles.kanbanHeaderTitleRow}>
                    <View style={[styles.stageDot, { backgroundColor: stageConfig.color }]} />
                    <Text style={styles.kanbanColumnTitle}>{stageConfig.label}</Text>
                    <Badge
                      label={String(stageLeads.length)}
                      size="sm"
                      style={{
                        backgroundColor: stageConfig.bg,
                        borderWidth: 0,
                        paddingHorizontal: 7,
                      }}
                      textStyle={{
                        color: stageConfig.color,
                        fontWeight: '700',
                        fontSize: 11,
                      }}
                    />
                  </XStack>
                  <Text style={styles.kanbanColumnSum}>
                    {stageSum > 0 ? formatMoney(stageSum) : '$0'}
                  </Text>
                </View>

                {/* Zona de Soltado / Drop Zone cuando hay un arrastre activo */}
                {draggedLeadId && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleDropLead(draggedLeadId, stageKey)}
                    style={[
                      styles.dropZoneArea,
                      isHovered && styles.dropZoneAreaActive,
                    ]}
                  >
                    <Ionicons
                      name="download-outline"
                      size={16}
                      color={isHovered ? Colors.primary : Colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.dropZoneText,
                        isHovered && styles.dropZoneTextActive,
                      ]}
                    >
                      {isHovered ? '¡Soltar aquí!' : `Mover a ${stageConfig.label}`}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Lista de Tarjetas en la Columna */}
                <ScrollView
                  style={styles.kanbanColumnList}
                  showsVerticalScrollIndicator={false}
                >
                  {stageLeads.length === 0 ? (
                    <YStack style={styles.kanbanEmptyBox}>
                      <Ionicons name="file-tray-outline" size={28} color={Colors.borderMedium} />
                      <Text style={styles.kanbanEmptyText}>Sin prospectos</Text>
                    </YStack>
                  ) : (
                    stageLeads.map((lead) => (
                      <KanbanCard
                        key={lead.id}
                        lead={lead}
                        isKanbanCard
                        isDragging={draggedLeadId === lead.id}
                        hasDesign={designLeadIds.has(lead.id)}
                        onCall={handleCall}
                        onWhatsApp={handleWhatsApp}
                        onVisit={(id) => router.push(`/leads/${id}/visit` as any)}
                        onOpenDesign={handleOpenDesign}
                        onEdit={(l) => setEditingLead(l)}
                        onCreateBudget={handleOpenCreateBudget}
                        onDelete={handleDeleteLead}
                        onOpenMenu={(l) => setActionMenuLead(l)}
                        onDragStart={(id) => setDraggedLeadId(id)}
                        onDragEnd={() => {
                          setDraggedLeadId(null);
                          setHoveredColumnStage(null);
                        }}
                      />
                    ))
                  )}
                </ScrollView>
              </>
            );

            if (Platform.OS === 'web') {
              return React.createElement(
                'div',
                {
                  key: stageKey,
                  'data-testid': `kanban-column-${stageKey}`,
                  onDragOver: (e: any) => {
                    e.preventDefault();
                    if (e?.dataTransfer) {
                      e.dataTransfer.dropEffect = 'move';
                    }
                    if (hoveredColumnStage !== stageKey) {
                      setHoveredColumnStage(stageKey);
                    }
                  },
                  onDragLeave: (e: any) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                      setHoveredColumnStage(null);
                    }
                  },
                  onDrop: (e: any) => {
                    e.preventDefault();
                    const droppedId = e?.dataTransfer?.getData('text/plain') || draggedLeadId;
                    if (droppedId) {
                      handleDropLead(droppedId, stageKey);
                    }
                  },
                  style: {
                    display: 'flex',
                    flexDirection: 'column',
                    width: 295,
                    maxHeight: '100%',
                    marginRight: 12,
                    borderRadius: 12,
                    backgroundColor: isHovered ? '#EFF6FF' : Colors.surface,
                    borderColor: isHovered ? Colors.primary : Colors.border,
                    borderWidth: 1,
                    borderStyle: isHovered ? 'dashed' : 'solid',
                    padding: 8,
                    transition: 'all 0.15s ease',
                    boxShadow: isHovered
                      ? '0 0 0 3px rgba(37, 99, 235, 0.25), 0 8px 16px -4px rgba(0, 0, 0, 0.1)'
                      : '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                  },
                },
                columnContent
              );
            }



  return (
              <View
                key={stageKey}
                style={[
                  styles.kanbanColumn,
                  !isFilteredStage && styles.kanbanColumnDimmed,
                  isHovered && styles.kanbanColumnHovered,
                ]}
                testID={`kanban-column-${stageKey}`}
              >
                {columnContent}
              </View>
            );
          })}
        </ScrollView>
      ) : (
        /* Vista de Lista en formato DataTable con Paginación */
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          testID="crm-leads-list-scroll"
          refreshControl={
            <RefreshControl
              refreshing={crmRefreshing}
              onRefresh={() => loadCrm(true)}
              tintColor={Colors.primary}
            />
          }
        >
          <View style={styles.listSearchBar}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
            <TextInput
              value={listSearch}
              onChangeText={(text) => {
                setListSearch(text);
                setListPage(1);
              }}
              placeholder="Buscar prospecto por nombre, dirección, teléfono o proyecto..."
              placeholderTextColor={Colors.textMuted}
              style={styles.listSearchInput}
              testID="crm-list-search-input"
            />
            {listSearch.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  setListSearch('');
                  setListPage(1);
                }}
                style={styles.clearListSearchBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda de leads"
                testID="crm-list-clear-search-btn"
              >
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {listFilteredLeads.length === 0 ? (
            <YStack style={styles.emptyContainer} testID="crm-empty-state">
              <Ionicons name="funnel-outline" size={42} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>
                {listSearch ? 'Sin resultados para tu búsqueda' : 'No hay prospectos en esta etapa'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {listSearch
                  ? 'Prueba buscando otro nombre, teléfono o dirección.'
                  : 'Usa el botón flotante (+) para registrar un lead o simula uno desde el módulo de Captación Web.'}
              </Text>
              <Button
                label={listSearch ? 'Limpiar Búsqueda' : 'Ver Todos los Prospectos'}
                variant="outline"
                size="md"
                onPress={() => {
                  if (listSearch) {
                    setListSearch('');
                    setListPage(1);
                  } else {
                    setSelectedFilter('all');
                    setListPage(1);
                  }
                }}
                style={styles.clearFilterBtn}
                testID="clear-filter-btn"
              />
            </YStack>
          ) : (
            <LeadsDataTable
              leads={paginatedListLeads}
              designLeadIds={designLeadIds}
              page={listSafePage}
              limit={listLimit}
              total={listFilteredLeads.length}
              totalPages={listTotalPages}
              onCall={handleCall}
              onWhatsApp={handleWhatsApp}
              onVisit={(id) => router.push(`/leads/${id}/visit` as any)}
              onOpenDesign={handleOpenDesign}
              onEdit={(l) => setEditingLead(l)}
              onChangeStage={(l) => setStageModalLead(l)}
              onDelete={handleDeleteLead}
              onOpenMenu={(l) => setActionMenuLead(l)}
              onPageChange={(next) => setListPage(next)}
              onLimitChange={(nextLimit) => {
                setListLimit(nextLimit);
                setListPage(1);
              }}
            />
          )}
        </ScrollView>
      )}

      {/* FAB: Captura Rápida de Lead (<15 segundos - HU-01) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/leads/new' as any)}
        style={styles.fab}
        accessibilityRole="button"
        accessibilityLabel="Crear nuevo prospecto rápido"
        testID="crm-fab-new-lead"
      >
        <Ionicons name="add" size={26} color={Colors.textInverse} />
        <Text style={styles.fabText}>Nuevo Lead</Text>
      </TouchableOpacity>

      {/* Bandeja Táctil Rápida para Mover Tablero en Móvil */}
      {quickMoveLead && (
        <YStack style={styles.quickMoveTray}>
          <XStack style={styles.quickMoveHeader}>
            <Text style={styles.quickMoveTitle} numberOfLines={1}>
              Mover &quot;{quickMoveLead.name}&quot; al tablero:
            </Text>
            <TouchableOpacity
              onPress={() => setQuickMoveLead(null)}
              style={styles.quickMoveCloseBtn}
            >
              <Ionicons name="close" size={20} color={Colors.text} />
            </TouchableOpacity>
          </XStack>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickMoveList}>
            {kanbanStages.map((stageKey) => {
              const conf = LEAD_STAGES_CONFIG[stageKey];
              const isCurrent = quickMoveLead.stage === stageKey;
  

  return (
                <TouchableOpacity
                  key={stageKey}
                  activeOpacity={0.8}
                  disabled={isCurrent}
                  onPress={() => handleDropLead(quickMoveLead.id, stageKey)}
                  style={[
                    styles.quickMovePill,
                    { borderLeftColor: conf.color },
                    isCurrent && styles.quickMovePillCurrent,
                  ]}
                >
                  <View style={[styles.stageDot, { backgroundColor: conf.color }]} />
                  <Text style={[styles.quickMovePillText, isCurrent && styles.quickMovePillTextCurrent]}>
                    {conf.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </YStack>
      )}

      {/* Modal de Captación y Enlace Web Público (HU-02) */}
      <PublicCaptureModal
        visible={publicCaptureModalVisible}
        onClose={() => setPublicCaptureModalVisible(false)}
        onShowToast={(msg) => showToast(msg, 'success')}
      />

      {/* Modal Selector de Etapa Comercial (HU-03) */}
      <StagePickerModal
        visible={!!stageModalLead}
        lead={stageModalLead}
        onClose={() => setStageModalLead(null)}
        onSelectStage={async (id, stage, reason) => {
          if (!canManageDeals) {
            showToast('No tienes permiso para mover tratos en el CRM.', 'warning');
            return;
          }
          try {
            await moveDealStage(id, LEAD_TO_BACKEND_STAGE[stage], reason);
            const stageName = LEAD_STAGES_CONFIG[stage].label;
            showToast(`Etapa actualizada a "${stageName}"`, 'success');
            setStageModalLead(null);
          } catch (err) {
            showToast(getCrmErrorMessage(err, 'No se pudo mover la etapa en CRM.'), 'danger');
          }
        }}
      />

      {/* Modal de edición completa de prospecto */}
      <EditLeadModal
        visible={!!editingLead}
        lead={editingLead}
        onClose={() => setEditingLead(null)}
        onSave={async (id, updates) => {
          const lead = leads.find((l) => l.id === id);
          if (!lead) return;
          try {
            if (canManageDeals) {
              await updateDeal(id, {
                title: updates.name?.trim() || lead.dealTitle || lead.name,
                estimatedValue:
                  updates.estimated_budget !== undefined
                    ? toCents(updates.estimated_budget)
                    : undefined,
                notes: updates.notes !== undefined ? (updates.notes || null) : undefined,
              });
            }
            if (lead.clientId && canManageClients) {
              const patch: {
                name?: string;
                phone?: string | null;
                 email?: string | null;
                 address?: string | null;
                 departmentId?: string | null;
                 cityId?: string | null;
                 city?: string | null;
               } = {};
              if (updates.name !== undefined) patch.name = updates.name.trim();
              if (updates.phone !== undefined) patch.phone = updates.phone || null;
              if (updates.email !== undefined) patch.email = updates.email || null;
               if (updates.address !== undefined) patch.address = updates.address || null;
               if (updates.departmentId !== undefined) patch.departmentId = updates.departmentId || null;
               if (updates.cityId !== undefined) patch.cityId = updates.cityId || null;
               if (updates.city !== undefined) patch.city = updates.city || null;
               if (Object.keys(patch).length > 0) {
                await updateClient(lead.clientId, patch);
              }
            }
            if (updates.project_type) {
              setLocalDealMeta(id, { project_type: updates.project_type });
            }
            await loadCrm(true);
            setEditingLead(null);
            showToast(`Datos de ${updates.name || 'prospecto'} actualizados`, 'success');
          } catch (err) {
            showToast(getCrmErrorMessage(err, 'No se pudo actualizar el prospecto en CRM.'), 'danger');
          }
        }}
      />

      {/* Modal de Creación de Presupuesto desde el CRM (HU-06) */}
      <CreateBudgetModal
        visible={createBudgetModalVisible}
        prefillClientName={budgetLead?.name || ''}
        prefillTitle={budgetLead ? `Presupuesto - ${budgetLead.project_type} ${budgetLead.name}` : ''}
        prefillLeadId={budgetLead?.id}
        onClose={() => {
          setCreateBudgetModalVisible(false);
          setBudgetLead(null);
        }}
        onCreated={handleBudgetCreated}
        testID="crm-create-budget-modal"
      />

      {/* Modal de Acciones Rápidas del Prospecto (Bottom Sheet) */}
      <LeadActionMenuModal
        visible={Boolean(actionMenuLead)}
        lead={actionMenuLead}
        onClose={() => setActionMenuLead(null)}
        onEdit={(l) => setEditingLead(l)}
        onWhatsApp={(l) => handleWhatsApp(l.phone, l.name, l.project_type, l.address)}
        onCall={(l) => handleCall(l.phone)}
        onVisit={(id) => router.push(`/leads/${id}/visit` as any)}
        onOpenDesign={handleOpenDesign}
        onCreateBudget={handleOpenCreateBudget}
        onDelete={handleDeleteLead}
        testID="lead-action-menu-modal"
      />

      {/* Modal Nuevo Proyecto de Diseño desde Card del CRM */}
      <CreateDesignProjectModal
        visible={Boolean(designModalLead)}
        leads={leads}
        initialLead={designModalLead}
        onClose={() => setDesignModalLead(null)}
        onSave={handleCreateDesignProject}
      />

      {/* Modal de Confirmación Segura para Eliminar Prospecto */}
      <LeadDeleteConfirmModal
        visible={Boolean(deleteConfirmLead)}
        lead={deleteConfirmLead}
        onClose={() => setDeleteConfirmLead(null)}
        onConfirm={handleConfirmDeleteLead}
        testID="lead-delete-confirm-modal"
      />

      {/* Toast Flotante no Bloqueante */}
      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="crm-action-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topMetricsContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metricCardHighlight: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  metricLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    marginBottom: 2,
    letterSpacing: 0.4,
  },
  metricValue: {
    ...Typography.title,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.secondary,
  },
  metricValueHighlight: {
    color: Colors.info,
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginVertical: Spacing.xs,
    gap: Spacing.sm,
  },
  toolsLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  clientsDirectoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    minHeight: 40,
  },
  clientsDirectoryBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  webCaptureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    minHeight: 40,
  },
  webCaptureBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  webLeadsPill: {
    backgroundColor: Colors.info,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  webLeadsPillText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textInverse,
  },
  viewToggleGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.full,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  viewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  viewToggleBtnActive: {
    backgroundColor: Colors.secondary,
  },
  viewToggleText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  viewToggleTextActive: {
    color: Colors.textInverse,
  },
  listSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm + 4,
    minHeight: 46,
    marginBottom: Spacing.sm + 2,
    gap: 8,
  },
  listSearchInput: {
    flex: 1,
    fontSize: 13.5,
    color: Colors.text,
    minHeight: 42,
  },
  clearListSearchBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsFilter: {
    marginVertical: Spacing.xs,
  },
  dragNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: '#FFF7ED',
    paddingVertical: 6,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
  },
  dragNoticeText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 95,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: Spacing.lg,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.secondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  stateTitle: {
    ...Typography.title,
    color: Colors.secondary,
    textAlign: 'center',
  },
  stateText: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  clearFilterBtn: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radii.md,
  },
  clearFilterText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  kanbanScrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 95,
  },
  kanbanColumn: {
    width: 295,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    maxHeight: '100%',
  },
  kanbanColumnDimmed: {
    opacity: 0.65,
  },
  kanbanColumnHovered: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF7ED',
  },
  kanbanColumnHeader: {
    padding: Spacing.sm + 2,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  kanbanColumnHeaderHovered: {
    backgroundColor: '#FFEDD5',
  },
  kanbanHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  kanbanColumnTitle: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
    flex: 1,
  },
  stageDot: {
    width: 6,
    height: 6,
    borderRadius: Radii.full,
  },
  columnCountBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  columnCountText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
  },
  kanbanColumnSum: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.successDark,
  },
  dropZoneArea: {
    margin: Spacing.xs,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dropZoneAreaActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  dropZoneText: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  dropZoneTextActive: {
    color: Colors.primaryHover,
  },
  kanbanColumnList: {
    padding: Spacing.sm,
  },
  kanbanEmptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  kanbanEmptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 16,
    minHeight: 56,
    minWidth: 135,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.full,
    gap: Spacing.xs,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  fabText: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
    fontWeight: '800',
  },
  quickMoveTray: {
    position: 'absolute',
    bottom: 80,
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  quickMoveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  quickMoveTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
    flex: 1,
  },
  quickMoveCloseBtn: {
    padding: 2,
  },
  quickMoveList: {
    marginTop: 4,
  },
  quickMovePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    marginRight: Spacing.xs,
  },
  quickMovePillCurrent: {
    opacity: 0.4,
  },
  quickMovePillText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
    fontSize: 11,
  },
  quickMovePillTextCurrent: {
    color: Colors.textMuted,
  },
});
