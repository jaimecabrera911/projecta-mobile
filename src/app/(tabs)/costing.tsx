// src/app/(tabs)/costing.tsx
// Tab 3: Control Financiero de Obras (Job Costing) y Órdenes de Cambio.
import { TextSheet } from '@/features/flow/TextSheet';
import { flowApi } from '@/features/flow/api';
import { notify } from '@/lib/notify';
import { errorMessage } from '@/lib/error-message';
import type { ChangeOrder } from '@/stores/costing-store';
import type { PortalSignature } from '@/features/portal/api';
import { SignSheet } from '@/features/portal/components/SignSheet';
import { PendingExpensesBanner } from '@/features/costing/offline/PendingExpensesBanner';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { CostingModals, useCostingScreen, type ExpenseCategory } from '@/features/costing';
import { ProjectTeamModal } from '@/features/costing/components/ProjectTeamModal';
import { useAuthStore } from '@/stores/auth-store';
import { costingStyles as styles } from '@/features/costing/components/costing-styles';
import { formatMoney, calcLine, round2 } from '@/lib/budget-math';
import { findBudgetChapterByCostingName } from '@/features/costing/transfer-budget';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  material: 'Material',
  labor: 'Mano de Obra',
  equipment: 'Equipo',
  subcontract: 'Subcontrato',
};

const EXPENSE_CATEGORY_OPTIONS = (
  Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]
).map((value) => ({ value, label: EXPENSE_CATEGORY_LABELS[value] }));

const isProtectedReceiptPath = (uri: string) =>
  uri.startsWith('/crm/') || uri.startsWith('/designs/');

const CO_STATUS = { draft: 'Por valorar', pending_signature: 'Pendiente Firma', approved: 'Firmado', rejected: 'Rechazado' } as const;

export default function CostingScreen() {
  const costing = useCostingScreen();
  const [teamVisible, setTeamVisible] = useState(false);
  const [collapsedBudgetItemIds, setCollapsedBudgetItemIds] = useState<Record<string, boolean>>({});
  const canManageTeam = useAuthStore((st) => st.hasPermission('projects.manage'));
  const { router, projects, activeProjectId, setActiveProjectId, fetchProjects, activeProject, projectsLoading, projectsError, chapters, expenses, changeOrders, fetchProjectCosting, approveChangeOrderRemote, costingLoading, costingError, budgets, linkedBudget, linkedBudgetIds, canViewCosting, canManageCosting, canViewMargins, selectedReceipt, setSelectedReceipt, projectSelectorVisible, projectSearch, setProjectSearch, collapsedChapterIds, setCollapsedChapterIds, createProjectVisible, setCreateProjectVisible, createChapterVisible, setCreateChapterVisible, selectedExpense, setSelectedExpense, editingExpense, setEditingExpense, expenseToDelete, setExpenseToDelete, editConcept, setEditConcept, editVendor, setEditVendor, editCategory, setEditCategory, editChapterId, setEditChapterId, editNotes, setEditNotes, editReceiptPhoto, isPickingEditReceipt, editExpenseError, deleteExpenseError, isSavingExpense, isDeletingExpense, newProjectName, setNewProjectName, newProjectAddress, setNewProjectAddress, newProjectClient, setNewProjectClient, newProjectBudgetId, setNewProjectBudgetId, newProjectInitialBudget, setNewProjectInitialBudget, createProjectError, isSavingProject, newChapterName, setNewChapterName, newChapterBaseCost, setNewChapterBaseCost, createChapterError, setCreateChapterError, isSavingChapter, openCreateProjectModal, handleCreateProject, handleCreateChapter, summary, chapterNameById, filteredProjects, openProjectSelector, closeProjectSelector, chapterOptions, openExpenseDetail, openExpenseEdit, handleReplaceEditReceipt, requestDeleteExpense, handleSaveExpenseEdit, handleConfirmDeleteExpense } = costing;
  const [signingOrder, setSigningOrder] = useState<ChangeOrder | null>(null);
  const [signingBusy, setSigningBusy] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [quoting, setQuoting] = useState<ChangeOrder | null>(null);

  const runFlow = async (action: Promise<unknown>, done: string) => {
    try {
      await action;
      notify(done, 'success');
      if (activeProjectId) await fetchProjectCosting(activeProjectId);
      return true;
    } catch (err) {
      notify(errorMessage(err), 'danger');
      return false;
    }
  };

  const signOrder = async (signature: PortalSignature) => {
    if (!signingOrder || !activeProjectId) return;
    setSigningBusy(true);
    try {
      await approveChangeOrderRemote(activeProjectId, signingOrder.id, {
        signerName: signature.signerName,
        signerIdNumber: signature.signerIdNumber,
        clientSignature: signature.signaturePng,
      });
      setSigningOrder(null);
      notify('Adicional firmado y aprobado.', 'success');
    } catch (err) {
      notify(`No se registró la firma. ${errorMessage(err)}`, 'danger');
    } finally {
      setSigningBusy(false);
    }
  };

  const getStatusColor = (status: 'normal' | 'warning' | 'danger') => {
    switch (status) {
      case 'danger': return Colors.danger;
      case 'warning': return Colors.warning;
      default: return Colors.success;
    }
  };
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Encabezado del Proyecto Activo con Selector y Creación */}
        <View style={styles.projectHeaderBanner}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={openProjectSelector}
            style={styles.projectSelectorBtn}
            testID="costing-project-selector-btn"
            accessibilityLabel="Seleccionar proyecto u obra"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.projectBannerEyebrow}>OBRA ACTIVA</Text>
              <Text style={styles.projectBannerTitle} numberOfLines={1}>
                {activeProject ? activeProject.name : 'Sin obra seleccionada'}
              </Text>
              <Text style={styles.projectBannerAddress} numberOfLines={1}>
                {activeProject
                  ? `${activeProject.address}${activeProject.client_name ? ` · ${activeProject.client_name}` : ''}`
                  : 'Selecciona o crea una obra para iniciar el control de costos'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={Colors.secondary} />
          </TouchableOpacity>

          {canManageTeam && Boolean(activeProjectId) && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setTeamVisible(true)}
              style={styles.addProjectBtn}
              testID="costing-team-btn"
              accessibilityLabel="Asignar equipo de la obra"
            >
              <Ionicons name="people-outline" size={18} color={Colors.textInverse} />
              <Text style={styles.addProjectBtnText}>Equipo</Text>
            </TouchableOpacity>
          )}

          {canManageCosting && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={openCreateProjectModal}
              style={styles.addProjectBtn}
              testID="costing-add-project-btn"
              accessibilityLabel="Agregar nueva obra"
            >
              <Ionicons name="add" size={18} color={Colors.textInverse} />
              <Text style={styles.addProjectBtnText}>Obra</Text>
            </TouchableOpacity>
          )}
        </View>

        {(projectsLoading || costingLoading) && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Sincronizando costos con el servidor...</Text>
          </View>
        )}

        <PendingExpensesBanner />

        {(projectsError || costingError) && (
          <View style={styles.errorBanner} testID="costing-error-banner">
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorBannerText}>{projectsError || costingError}</Text>
          </View>
        )}

        {/* ================= RESUMEN DE JOB COSTING ================= */}
        {canViewMargins ? (
          <Card style={styles.kpiContainer}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>PRESUPUESTO META</Text>
                <Text style={styles.kpiValueSecondary}>
                  {formatMoney(summary.totalBudget)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>COSTO REAL EJECUTADO</Text>
                <Text style={styles.kpiValueSpent}>
                  {formatMoney(summary.totalSpent)}
                </Text>
              </View>
            </View>

            <View style={styles.kpiDivider} />

            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>SALDO DISPONIBLE</Text>
                <Text
                  style={[
                    styles.kpiValueRemaining,
                    summary.remaining < 0 && styles.kpiValueDanger,
                  ]}
                >
                  {formatMoney(summary.remaining)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>UTILIZACIÓN</Text>
                <Text
                  style={[
                    styles.kpiValuePercentage,
                    {
                      color:
                        summary.utilizationPct >= 100
                          ? Colors.danger
                          : summary.utilizationPct >= 85
                          ? Colors.warning
                          : Colors.success,
                    },
                  ]}
                >
                  {summary.utilizationPct}%
                </Text>
              </View>
            </View>

            {/* Barra de Progreso Presupuestal */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(summary.utilizationPct, 100)}%`,
                    backgroundColor:
                      summary.utilizationPct >= 100
                        ? Colors.danger
                        : summary.utilizationPct >= 85
                        ? Colors.warning
                        : Colors.success,
                  },
                ]}
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.kpiContainer}>
            <View style={styles.fieldRestrictedNotice}>
              <Ionicons name="shield-checkmark" size={24} color="#1D4ED8" />
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={styles.fieldNoticeTitle}>Modo Operativo de Campo</Text>
                <Text style={styles.fieldNoticeDesc}>
                  Como residente o maestro, puedes registrar compras menores con foto de factura y reportar novedades de obra.
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Botón Principal de Acción de Campo: Registrar Gasto con Cámara */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/expenses/new' as any)}
          style={styles.quickExpenseBtn}
        >
          <View style={styles.expenseBtnIconBox}>
            <Ionicons name="camera" size={20} color={Colors.textInverse} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.expenseBtnTitle}>Registrar Gasto de Obra</Text>
            <Text style={styles.expenseBtnSub}>Captura foto obligatoria del recibo o factura</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textInverse} />
        </TouchableOpacity>

        {/* ================= CONTROL POR SECCIONES ================= */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <Text style={styles.sectionTitle}>Control por Secciones</Text>
            <Text style={styles.sectionCount}>{chapters.length} secciones</Text>
          </View>
          {canManageCosting && Boolean(activeProjectId) && (
            <TouchableOpacity
              onPress={() => {
                setCreateChapterError(null);
                setCreateChapterVisible(true);
              }}
              style={styles.addCoBtn}
              testID="costing-add-chapter-btn"
              accessibilityLabel="Agregar sección de costos"
            >
              <Ionicons name="add" size={16} color={Colors.primary} />
              <Text style={styles.addCoText}>Sección</Text>
            </TouchableOpacity>
          )}
        </View>

        {chapters.map((ch) => {
          const chapterExpenses = expenses.filter((expense) => expense.chapter_id === ch.chapter_id);
          const chapterExpensesTotal = chapterExpenses.reduce(
            (total, expense) => total + expense.amount,
            0
          );
          const isExpensesExpanded = !collapsedChapterIds[ch.chapter_id];
          const budgetChapter = linkedBudget
            ? findBudgetChapterByCostingName(linkedBudget.chapters, ch.name)
            : undefined;
          const chapterItems = budgetChapter?.items ?? [];
          const isItemsExpanded = !collapsedBudgetItemIds[ch.chapter_id];
          const budgetItemIds = new Set(chapterItems.map((item) => item.id));
          const unassignedExpensesTotal = round2(
            chapterExpenses
              .filter(
                (expense) =>
                  !expense.budget_item_id || !budgetItemIds.has(expense.budget_item_id)
              )
              .reduce((total, expense) => total + expense.amount, 0)
          );

          return (
          <Card key={ch.chapter_id} style={styles.chapterCard}>
            <View style={styles.chapterTop}>
              <Text style={styles.chapterName} numberOfLines={1}>
                {ch.name}
              </Text>
              <Badge
                label={
                  ch.status === 'danger'
                    ? 'Sobrecosto'
                    : ch.status === 'warning'
                    ? 'Alerta 85%'
                    : 'En Margen'
                }
                variant={ch.status === 'danger' ? 'danger' : ch.status === 'warning' ? 'warning' : 'success'}
              />
            </View>

            {canViewMargins ? (
              <View style={styles.chapterFinancials}>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>PRESUPUESTO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.current_budget)}</Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>GASTADO</Text>
                  <Text style={[styles.chFinVal, { color: getStatusColor(ch.status) }]}>
                    {formatMoney(ch.actual_spent)}
                  </Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>SALDO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.variance)}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.chFieldOnlyText}>
                {chapterExpenses.length} gastos imputados a esta sección
              </Text>
            )}

            {/* Barra de progreso por capítulo */}
            <View style={styles.chProgressBarTrack}>
              <View
                style={[
                  styles.chProgressBarFill,
                  {
                    width: `${Math.min(ch.utilization_pct, 100)}%`,
                    backgroundColor: getStatusColor(ch.status),
                  },
                ]}
              />
            </View>

            {/* Detalle de partidas del presupuesto firmado vinculado al proyecto */}
            {chapterItems.length > 0 ? (
              <View
                style={styles.chapterBudgetItemsSection}
                testID={`costing-chapter-budget-items-${ch.chapter_id}`}
              >
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    setCollapsedBudgetItemIds((prev) => ({
                      ...prev,
                      [ch.chapter_id]: !prev[ch.chapter_id],
                    }))
                  }
                  style={styles.chapterBudgetItemsToggle}
                  testID={`costing-chapter-budget-items-toggle-${ch.chapter_id}`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isItemsExpanded }}
                  accessibilityLabel={`${isItemsExpanded ? 'Ocultar' : 'Mostrar'} las ${
                    chapterItems.length
                  } partidas del presupuesto en la sección ${ch.name}`}
                >
                  <Ionicons name="list-outline" size={16} color={Colors.info} />
                  <Text style={styles.chapterBudgetItemsToggleText} numberOfLines={1}>
                    {chapterItems.length}{' '}
                    {chapterItems.length === 1
                      ? 'partida del presupuesto'
                      : 'partidas del presupuesto'}
                  </Text>
                  <Ionicons
                    name={isItemsExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>

                {isItemsExpanded ? (
                  <View style={styles.chapterBudgetItemsList}>
                    {chapterItems.map((item) => {
                      const line = calcLine(item);
                      const targetCost = line.directSubtotal;
                      const actualSpent = round2(
                        expenses
                          .filter((expense) => expense.budget_item_id === item.id)
                          .reduce((acc, expense) => acc + expense.amount, 0)
                      );
                      const diff = round2(actualSpent - targetCost);
                      const meta = [
                        item.code,
                        `${item.quantity} ${item.unit}`,
                        item.kind === 'acabado'
                          ? 'Acabado'
                          : item.kind === 'insumo'
                            ? 'Insumo'
                            : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <View
                          key={item.id}
                          style={styles.chapterBudgetItemRow}
                          testID={`costing-budget-item-${item.id}`}
                        >
                          <View style={styles.chapterBudgetItemMain}>
                            <Text style={styles.chapterBudgetItemDesc}>
                              {item.description}
                            </Text>
                            <Text style={styles.chapterBudgetItemMeta}>{meta}</Text>
                            {canViewMargins ? (
                              <View style={styles.chapterBudgetItemFigures}>
                                <Text style={styles.chapterBudgetItemFigure}>
                                  Meta {formatMoney(targetCost)}
                                </Text>
                                <Text style={styles.chapterBudgetItemFigure}>
                                  Real {formatMoney(actualSpent)}
                                </Text>
                                <Text
                                  style={[
                                    styles.chapterBudgetItemFigure,
                                    diff > 0 && styles.chapterBudgetItemOver,
                                    diff < 0 && styles.chapterBudgetItemUnder,
                                  ]}
                                >
                                  {actualSpent === 0
                                    ? 'Sin gastos aún'
                                    : diff > 0
                                      ? `Sobrecosto ${formatMoney(diff)}`
                                      : diff < 0
                                        ? `Ahorro ${formatMoney(-diff)}`
                                        : 'En meta'}
                                </Text>
                              </View>
                            ) : null}
                            {actualSpent === 0 ? (
                              <TouchableOpacity
                                activeOpacity={0.75}
                                onPress={() =>
                                  router.push({
                                    pathname: '/expenses/new',
                                    params: {
                                      chapterId: ch.chapter_id,
                                      budgetItemId: item.id,
                                      concept: item.description,
                                      unit: item.unit,
                                      quantity: String(item.quantity),
                                      unitPrice: canViewMargins ? String(item.unit_cost_internal ?? 0) : '',
                                    },
                                  } as any)
                                }
                                style={styles.chapterBudgetItemAddBtn}
                                testID={`costing-budget-item-add-expense-${item.id}`}
                                accessibilityRole="button"
                                accessibilityLabel={`Registrar gasto para la partida ${item.description}`}
                              >
                                <Ionicons
                                  name="add-circle-outline"
                                  size={16}
                                  color={Colors.info}
                                />
                                <Text style={styles.chapterBudgetItemAddText}>
                                  Registrar gasto
                                </Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                    {canViewMargins && unassignedExpensesTotal > 0 ? (
                      <View
                        style={styles.chapterBudgetUnassignedRow}
                        testID={`costing-chapter-unassigned-${ch.chapter_id}`}
                      >
                        <Text style={styles.chapterBudgetUnassignedLabel}>
                          Gastos sin partida asignada
                        </Text>
                        <Text style={styles.chapterBudgetItemAmount}>
                          {formatMoney(unassignedExpensesTotal)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Gastos imputados y acción rápida de esta sección */}
            <View style={styles.chapterFooterRow}>
              {chapterExpenses.length > 0 ? (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    setCollapsedChapterIds((prev) => ({
                      ...prev,
                      [ch.chapter_id]: !prev[ch.chapter_id],
                    }))
                  }
                  style={styles.chapterExpensesToggle}
                  testID={`costing-chapter-expenses-toggle-${ch.chapter_id}`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpensesExpanded }}
                  accessibilityLabel={`${isExpensesExpanded ? 'Ocultar' : 'Mostrar'} los ${
                    chapterExpenses.length
                  } gastos de la sección ${ch.name}`}
                >
                  <Ionicons name="receipt-outline" size={16} color={Colors.info} />
                  <Text style={styles.chapterExpensesToggleText} numberOfLines={1}>
                    {chapterExpenses.length}{' '}
                    {chapterExpenses.length === 1 ? 'gasto imputado' : 'gastos imputados'}
                  </Text>
                  {canViewMargins && (
                    <Text style={styles.chapterExpensesTotal}>
                      {formatMoney(chapterExpensesTotal)}
                    </Text>
                  )}
                  <Ionicons
                    name={isExpensesExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={Colors.textMuted}
                  />
                </TouchableOpacity>
              ) : (
                <Text style={styles.emptyChapterExpenses}>
                  Sin gastos imputados a esta sección.
                </Text>
              )}

              {Boolean(activeProjectId) && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => router.push(`/expenses/new?chapterId=${ch.chapter_id}` as any)}
                  style={styles.chapterAddExpenseBtn}
                  testID={`costing-chapter-add-expense-${ch.chapter_id}`}
                  accessibilityLabel={`Registrar gasto en la sección ${ch.name}`}
                >
                  <Ionicons name="add-circle-outline" size={16} color={Colors.primaryHover} />
                  <Text style={styles.chapterAddExpenseText}>Gasto</Text>
                </TouchableOpacity>
              )}
            </View>

            {chapterExpenses.length > 0 && isExpensesExpanded && (
              <View style={styles.chapterExpensesList}>
                {chapterExpenses.map((expense) => (
                  <View key={expense.id} style={styles.chapterExpenseRow}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => openExpenseDetail(expense)}
                      style={styles.chapterExpenseMain}
                      testID={`costing-chapter-expense-${expense.id}`}
                      accessibilityLabel={`Ver detalle del gasto ${expense.concept}`}
                    >
                      <AuthenticatedImage
                        uri={expense.receipt_url}
                        requiresAuth={isProtectedReceiptPath(expense.receipt_url)}
                        style={styles.chapterExpenseThumb}
                      />
                      <View style={styles.chapterExpenseInfo}>
                        <Text style={styles.chapterExpenseConcept} numberOfLines={1}>
                          {expense.concept}
                        </Text>
                        <Text style={styles.chapterExpenseMeta} numberOfLines={1}>
                          {expense.vendor} · {expense.date}
                        </Text>
                      </View>
                      {canViewMargins && (
                        <Text style={styles.chapterExpenseAmount}>
                          {formatMoney(expense.amount)}
                        </Text>
                      )}
                    </TouchableOpacity>

                    {canManageCosting && (
                      <View style={styles.expenseIconActions}>
                        <TouchableOpacity
                          onPress={() => openExpenseEdit(expense)}
                          style={styles.iconOnlyBtn}
                          testID={`costing-expense-edit-${expense.id}`}
                          accessibilityLabel={`Editar gasto ${expense.concept}`}
                        >
                          <Ionicons name="pencil" size={17} color={Colors.info} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => requestDeleteExpense(expense)}
                          style={styles.iconOnlyBtn}
                          testID={`costing-expense-delete-${expense.id}`}
                          accessibilityLabel={`Eliminar gasto ${expense.concept}`}
                        >
                          <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </Card>
          );
        })}

        {/* ================= ÓRDENES DE CAMBIO (ADICIONALES) ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Órdenes de Cambio (Adicionales)</Text>
          <TouchableOpacity
            onPress={() => (canManageCosting ? router.push('/change-orders/new' as any) : setRequesting(true))}
            style={styles.addCoBtn}
          >
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addCoText}>{canManageCosting ? 'Adicional' : 'Solicitar adicional'}</Text>
          </TouchableOpacity>
        </View>

        {changeOrders.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              No hay órdenes de cambio registradas. Todo trabajo extra debe formalizarse para blindar su cobro.
            </Text>
          </Card>
        ) : (
          changeOrders.map((co) => (
            <Card key={co.id} style={styles.coCard}>
              <View style={styles.coHeader}>
                <Text style={styles.coTitle}>{co.title}</Text>
                <Badge
                  label={CO_STATUS[co.status]}
                  variant={co.status === 'approved' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.coDesc}>{co.description}</Text>
              {co.rejection_comment ? <Text style={styles.coDesc}>Cliente: {co.rejection_comment}</Text> : null}
              {canViewMargins && (
                <View style={styles.coPrices}>
                  <Text style={styles.coCost}>Costo: {formatMoney(co.cost_amount)}</Text>
                  <Text style={styles.coSale}>Precio Cliente: {formatMoney(co.sale_amount)}</Text>
                </View>
              )}
              {co.status === 'pending_signature' && canManageCosting && activeProjectId && (
                <TouchableOpacity
                  onPress={() => setSigningOrder(co)}
                  style={styles.approveCoBtn}
                  testID={`costing-approve-co-${co.id}`}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={Colors.successDark} />
                  <Text style={styles.approveCoText}>Firmar con el cliente</Text>
                </TouchableOpacity>
              )}
              {co.status === 'draft' && canManageCosting && activeProjectId && (
                <View style={styles.coPrices}>
                  <Button testID={`costing-quote-co-${co.id}`} label="Valorar y enviar a firma" onPress={() => setQuoting(co)} />
                  <Button
                    testID={`costing-reject-co-${co.id}`}
                    label="Descartar"
                    variant="ghost"
                    onPress={() => void runFlow(flowApi.rejectChangeOrder(activeProjectId, co.id), 'Solicitud descartada.')}
                  />
                </View>
              )}
            </Card>
          ))
        )}

        {/* ================= GASTOS RECIENTES CON FOTOS ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Últimos Gastos con Factura</Text>
          <Text style={styles.sectionCount}>{expenses.length} recibos</Text>
        </View>

        {expenses.map((exp) => (
          <Card key={exp.id} style={styles.expenseCard}>
            {exp.approval_status && exp.approval_status !== 'approved' && (
              <View style={styles.coPrices} testID={`costing-expense-review-${exp.id}`}>
                <Badge
                  label={exp.approval_status === 'pending' ? 'Supera el presupuesto: por aprobar' : 'No aprobado'}
                  variant="warning"
                />
                {exp.approval_status === 'pending' && canManageCosting && activeProjectId && (
                  <>
                    <Button
                      testID={`costing-expense-approve-${exp.id}`}
                      label="Aprobar"
                      onPress={() => void runFlow(flowApi.reviewExpense(activeProjectId, exp.id, 'approve'), 'Gasto aprobado.')}
                    />
                    <Button
                      testID={`costing-expense-reject-${exp.id}`}
                      label="No aprobar"
                      variant="ghost"
                      onPress={() => void runFlow(flowApi.reviewExpense(activeProjectId, exp.id, 'reject'), 'Gasto no aprobado.')}
                    />
                  </>
                )}
              </View>
            )}
            <View style={styles.expenseRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => openExpenseDetail(exp)}
                style={styles.expenseMain}
                testID={`costing-expense-card-${exp.id}`}
                accessibilityLabel={`Ver detalle del gasto ${exp.concept}`}
              >
                {/* Foto de recibo / Factura */}
                <View style={styles.receiptThumbBox}>
                  <AuthenticatedImage
                    uri={exp.receipt_url}
                    requiresAuth={isProtectedReceiptPath(exp.receipt_url)}
                    style={styles.receiptThumb}
                  />
                  <View style={styles.zoomBadge}>
                    <Ionicons name="search" size={10} color={Colors.textInverse} />
                  </View>
                </View>

                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseConcept}>{exp.concept}</Text>
                  <Text style={styles.expenseChapter} numberOfLines={1}>
                    {chapterNameById.get(exp.chapter_id) ?? 'Sin sección asignada'}
                  </Text>
                  <Text style={styles.expenseVendor}>{exp.vendor} · {exp.date}</Text>
                  <Text style={styles.expenseAuthor}>Registrado por {exp.registered_by}</Text>
                </View>

                {canViewMargins && (
                  <Text style={styles.expenseAmount}>{formatMoney(exp.amount)}</Text>
                )}
              </TouchableOpacity>

              {canManageCosting && (
                <View style={styles.expenseIconActions}>
                  <TouchableOpacity
                    onPress={() => openExpenseEdit(exp)}
                    style={styles.iconOnlyBtn}
                    testID={`costing-expense-card-edit-${exp.id}`}
                    accessibilityLabel={`Editar gasto ${exp.concept}`}
                  >
                    <Ionicons name="pencil" size={17} color={Colors.info} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => requestDeleteExpense(exp)}
                    style={styles.iconOnlyBtn}
                    testID={`costing-expense-card-delete-${exp.id}`}
                    accessibilityLabel={`Eliminar gasto ${exp.concept}`}
                  >
                    <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Card>
        ))}
      </ScrollView>

      <CostingModals costing={costing} />
      {requesting && activeProjectId && (
        <TextSheet
          testID="costing-request-co"
          title="Solicitar un adicional"
          help="El dueño le pondrá precio y lo enviará a firma del cliente."
          fields={[
            { key: 'title', label: 'Qué se necesita' },
            { key: 'description', label: 'Por qué se necesita', multiline: true },
          ]}
          submitLabel="Enviar solicitud"
          onClose={() => setRequesting(false)}
          onSubmit={(v) =>
            runFlow(
              flowApi.requestChangeOrder(activeProjectId, { title: v.title.trim(), description: v.description.trim() }),
              'Solicitud enviada.'
            )
          }
        />
      )}
      {quoting && activeProjectId && (
        <TextSheet
          testID="costing-quote-co"
          title={quoting.title}
          help={quoting.description}
          fields={[
            { key: 'cost', label: 'Costo interno (COP)', numeric: true },
            { key: 'sale', label: 'Precio para el cliente (COP)', numeric: true },
          ]}
          submitLabel="Enviar a firma"
          onClose={() => setQuoting(null)}
          onSubmit={(v) =>
            runFlow(
              flowApi.quoteChangeOrder(activeProjectId, quoting.id, {
                costAmount: Number(v.cost.replace(/\D/g, '')),
                saleAmount: Number(v.sale.replace(/\D/g, '')),
              }),
              'Adicional listo para firma.'
            )
          }
        />
      )}
      {signingOrder && (
        <SignSheet
          key={signingOrder.id}
          title={signingOrder.title}
          busy={signingBusy}
          onCancel={() => setSigningOrder(null)}
          onSign={(signature) => void signOrder(signature)}
        />
      )}
      <ProjectTeamModal
        visible={teamVisible}
        projectId={activeProjectId || null}
        projectName={activeProject?.name ?? ''}
        onClose={() => setTeamVisible(false)}
      />
    </View>
  );
}

