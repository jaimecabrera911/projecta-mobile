// src/app/(tabs)/index.tsx
// Tab 1: CRM Comercial y Embudo de Ventas de ObraFlow.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Platform, ActivityIndicator, RefreshControl } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing } from '@/theme/tokens';
import { Card, Badge, Button, SelectChip, Toast, XStack, YStack } from '@/components/ui';
import { LEAD_STAGES_CONFIG, LEAD_TO_BACKEND_STAGE } from '@/stores/lead-store';
import { getCrmErrorMessage } from '@/stores/crm-store';
import { toCents } from '@/lib/crm-api';
import { formatMoney } from '@/lib/budget-math';
import { PublicCaptureModal } from '@/features/crm/components/PublicCaptureModal';
import { StagePickerModal } from '@/features/crm/components/StagePickerModal';
import { EditLeadModal } from '@/features/crm/components/EditLeadModal';
import { AssigneePickerModal } from '@/features/crm/components/AssigneePickerModal';
import { KanbanCard } from '@/features/crm/components/KanbanCard';
import { LeadsDataTable } from '@/features/crm/components/LeadsDataTable';
import { LeadActionMenuModal } from '@/features/crm/components/LeadActionMenuModal';
import { LeadCommentsModal } from '@/features/comments/components/LeadCommentsModal';
import { LeadDeleteConfirmModal } from '@/features/crm/components/LeadDeleteConfirmModal';
import { CreateBudgetModal } from '@/features/budgets/components/CreateBudgetModal';
import { CreateDesignProjectModal } from '@/features/designs/components/CreateDesignProjectModal';
import { CreateProjectFromLeadModal } from '@/features/crm/components/CreateProjectFromLeadModal';
import { KanbanDragGhost, useCrmScreen, useKanbanNativeDrag } from '@/features/crm';
import { crmStyles as styles } from '@/features/crm/components/crm-styles';

export default function CRMScreen() {
  const { assignees, assigneeNameById, assignLead, setAssignLead, handleAssignLead, router, leads, setLocalDealMeta, crmClientsCount, crmLoading, crmRefreshing, crmError, updateDeal, updateClient, moveDealStage, isPlatformContext, canViewDeals, canManageDeals, canViewClients, canManageClients, loadCrm, selectedFilter, setSelectedFilter, viewMode, setViewMode, listSearch, setListSearch, listPage, setListPage, listLimit, setListLimit, draggedLeadId, setDraggedLeadId, hoveredColumnStage, setHoveredColumnStage, quickMoveLead, setQuickMoveLead, publicCaptureModalVisible, setPublicCaptureModalVisible, stageModalLead, setStageModalLead, editingLead, setEditingLead, createBudgetModalVisible, setCreateBudgetModalVisible, budgetLead, setBudgetLead, actionMenuLead, setActionMenuLead, deleteConfirmLead, setDeleteConfirmLead, designModalLead, setDesignModalLead, designModalInitialSpaces, projectModalLead, setProjectModalLead, commentsLead, setCommentsLead, designLeadIds, projectLeadIds, toastVisible, setToastVisible, toastMessage, toastType, showToast, handleDeleteLead, handleConfirmDeleteLead, handleOpenCreateBudget, handleOpenDesign, handleOpenProject, handleCreateProjectFromLead, handleCreateDesignProject, handleBudgetCreated, webLeadsCount, filterOptions, filteredLeads, listFilteredLeads, listTotalPages, listSafePage, paginatedListLeads, totalPipelineValue, activeLeadsCount, filteredStageValue, handleCall, handleWhatsApp, handleDropLead, kanbanStages } = useCrmScreen();
  const {
    attachBoard,
    attachOverlay,
    attachColumn,
    onBoardScroll,
    onBoardContentSizeChange,
    ghost: dragGhost,
    handlers: dragHandlers,
  } = useKanbanNativeDrag({
    onStart: (leadId) => setDraggedLeadId(leadId),
    onHoverStage: setHoveredColumnStage,
    onDrop: (leadId, stage) => void handleDropLead(leadId, stage),
    onCancel: () => {
      setDraggedLeadId(null);
      setHoveredColumnStage(null);
    },
  });
  const draggedLead = leads.find((l) => l.id === draggedLeadId) ?? null;

  if (isPlatformContext) { return <Redirect href="/(tabs)/platform" />; }
  // Los roles de campo no usan el CRM: entran directo a sus obras.
  if (!canViewDeals) { return <Redirect href="/projects" />; }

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
          ref={attachBoard}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.kanbanScrollContent}
          scrollEventThrottle={16}
          onScroll={onBoardScroll}
          onContentSizeChange={onBoardContentSizeChange}
          testID="crm-kanban-board-scroll"
        >
          {kanbanStages.filter((stage) => selectedFilter === 'all' || selectedFilter === stage).map((stageKey) => {
            const stageConfig = LEAD_STAGES_CONFIG[stageKey];
            const stageLeads = leads.filter((l) => l.stage === stageKey);
            const stageSum = stageLeads.reduce((acc, l) => acc + (l.estimated_budget || 0), 0);

            const isHovered = hoveredColumnStage === stageKey;

            const columnContent = (
              <>
                {/* Cabecera de la Columna */}
                <View style={styles.kanbanColumnHeader}>
                  <XStack style={styles.kanbanHeaderTitleRow}>
                    <View style={[styles.stageDot, { backgroundColor: stageConfig.color }]} />
                    <Text style={styles.kanbanColumnTitle} numberOfLines={1}>
                      {stageConfig.label}
                    </Text>
                  </XStack>
                  <View style={styles.columnCountBadge}>
                    <Text style={styles.columnCountText}>{stageLeads.length}</Text>
                  </View>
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
                        hasProject={projectLeadIds.has(lead.id)}
                        onCall={handleCall}
                        onWhatsApp={handleWhatsApp}
                        onVisit={(id) => router.push(`/leads/${id}/visit` as any)}
                        onOpenDesign={handleOpenDesign}
                        onOpenProject={handleOpenProject}
                        assigneeName={lead.assignedUserId ? assigneeNameById.get(lead.assignedUserId) ?? null : null}
                        onAssign={canManageDeals ? setAssignLead : undefined}
                        onEdit={(l) => setEditingLead(l)}
                        onCreateBudget={handleOpenCreateBudget}
                        onDelete={handleDeleteLead}
                        onOpenMenu={(l) => setActionMenuLead(l)}
                        onDragStart={(id) => setDraggedLeadId(id)}
                        onDragEnd={() => {
                          setDraggedLeadId(null);
                          setHoveredColumnStage(null);
                        }}
                        nativeDrag={
                          Platform.OS !== 'web' && canManageDeals ? dragHandlers : undefined
                        }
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
                ref={attachColumn(stageKey)}
                collapsable={false}
                style={[
                  styles.kanbanColumn,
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
              projectLeadIds={projectLeadIds}
              onCall={handleCall}
              onWhatsApp={handleWhatsApp}
              onVisit={(id) => router.push(`/leads/${id}/visit` as any)}
              onOpenDesign={handleOpenDesign}
              onOpenProject={handleOpenProject}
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
                assignedUserId:
                  updates.assignedUserId !== undefined &&
                  updates.assignedUserId !== (lead.assignedUserId ?? null)
                    ? updates.assignedUserId
                    : undefined,
              });
            }
            if (lead.clientId && canManageClients) {
              const patch: {
                clientType?: 'person' | 'company';
                documentType?: string | null;
                taxId?: string | null;
                firstName?: string | null;
                lastName?: string | null;
                name?: string;
                phone?: string | null;
                 email?: string | null;
                 address?: string | null;
                 departmentId?: string | null;
                 cityId?: string | null;
                 city?: string | null;
               } = {};
              if (updates.name !== undefined) patch.name = updates.name.trim();
              if (updates.clientType !== undefined) {
                patch.clientType = updates.clientType;
                patch.documentType = updates.documentType || null;
                patch.taxId = updates.taxId || null;
                patch.firstName = updates.firstName || null;
                patch.lastName = updates.lastName || null;
              }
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
        prefillSellerName={budgetLead?.assignedUserId ? assigneeNameById.get(budgetLead.assignedUserId) : undefined}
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
        onComments={setCommentsLead}
        onOpenDesign={handleOpenDesign}
        onOpenProject={handleOpenProject}
        hasProject={actionMenuLead ? projectLeadIds.has(actionMenuLead.id) : false}
        onAssign={canManageDeals ? setAssignLead : undefined}
        onCreateBudget={handleOpenCreateBudget}
        onDelete={handleDeleteLead}
        testID="lead-action-menu-modal"
      />

      <LeadCommentsModal
        visible={Boolean(commentsLead)}
        leadId={commentsLead?.id ?? null}
        leadName={commentsLead?.name ?? ""}
        onClose={() => setCommentsLead(null)}
      />

      <AssigneePickerModal
        visible={Boolean(assignLead)}
        lead={assignLead}
        assignees={assignees}
        onClose={() => setAssignLead(null)}
        onSelect={(l, userId) => void handleAssignLead(l, userId)}
      />

      {/* Modal de 2 pasos: Crear Proyecto padre desde un Lead del CRM */}
      <CreateProjectFromLeadModal
        visible={Boolean(projectModalLead)}
        lead={projectModalLead}
        assignees={assignees}
        onClose={() => setProjectModalLead(null)}
        onSubmit={handleCreateProjectFromLead}
      />

      {/* Modal Nuevo Proyecto de Diseño desde Card del CRM */}
      <CreateDesignProjectModal
        visible={Boolean(designModalLead)}
        leads={leads}
        initialLead={designModalLead}
        initialSpaces={designModalInitialSpaces}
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

      {/* Tarjeta fantasma del arrastre táctil (solo iOS/Android) */}
      {Platform.OS !== 'web' && (
        <View
          ref={attachOverlay}
          collapsable={false}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          testID="crm-kanban-drag-overlay"
        >
          <KanbanDragGhost lead={draggedLead} {...dragGhost} />
        </View>
      )}
    </View>
  );
}

