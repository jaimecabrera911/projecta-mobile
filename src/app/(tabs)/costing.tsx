// src/app/(tabs)/costing.tsx
// Tab 3: Control Financiero de Obras (Job Costing) y Órdenes de Cambio.
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { formatMoney } from '@/lib/budget-math';
import { ApiError } from '@/lib/api-client';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { useBudgetStore } from '@/stores/budget-store';
import {
  useCostingStore,
  type ExpenseCategory,
  type ExpenseRecord,
} from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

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

export default function CostingScreen() {
  const router = useRouter();
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    fetchProjects,
    createProjectRemote,
    getActiveProject,
    isLoading: projectsLoading,
    error: projectsError,
  } = useProjectStore();
  const activeProject = getActiveProject();
  const {
    chapters,
    expenses,
    changeOrders,
    getProjectSummary,
    fetchProjectCosting,
    createChapterRemote,
    updateExpenseRemote,
    deleteExpenseRemote,
    uploadExpenseReceiptRemote,
    approveChangeOrderRemote,
    clearCosting,
    isLoading: costingLoading,
    error: costingError,
  } = useCostingStore();
  const { budgets, fetchBudgets } = useBudgetStore();
  const linkedBudgetIds = useMemo(() => new Set(projects.map((project) => project.budget_id).filter(Boolean)), [projects]);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewProjects = hasPermission('projects.view');
  const canViewBudgets = hasPermission('budgets.view');
  const canViewCosting = hasPermission('costing.view');
  const canManageCosting = hasPermission('costing.manage');
  const canViewMargins = hasPermission('budgets.margins.view');

  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [projectSelectorVisible, setProjectSelectorVisible] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');
  const [collapsedChapterIds, setCollapsedChapterIds] = useState<Record<string, boolean>>({});
  const [createProjectVisible, setCreateProjectVisible] = useState(false);
  const [createChapterVisible, setCreateChapterVisible] = useState(false);

  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseRecord | null>(null);
  const [editConcept, setEditConcept] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editVendor, setEditVendor] = useState('');
  const [editCategory, setEditCategory] = useState<ExpenseCategory>('material');
  const [editChapterId, setEditChapterId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editReceiptPhoto, setEditReceiptPhoto] = useState<string | null>(null);
  const [isPickingEditReceipt, setIsPickingEditReceipt] = useState(false);
  const [editExpenseError, setEditExpenseError] = useState<string | null>(null);
  const [deleteExpenseError, setDeleteExpenseError] = useState<string | null>(null);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [isDeletingExpense, setIsDeletingExpense] = useState(false);

  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectAddress, setNewProjectAddress] = useState('');
  const [newProjectClient, setNewProjectClient] = useState('');
  const [newProjectBudgetId, setNewProjectBudgetId] = useState<string>('');
  const [newProjectInitialBudget, setNewProjectInitialBudget] = useState('');
  const [createProjectError, setCreateProjectError] = useState<string | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const savingProjectRef = useRef(false);

  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterBaseCost, setNewChapterBaseCost] = useState('');
  const [createChapterError, setCreateChapterError] = useState<string | null>(null);
  const [isSavingChapter, setIsSavingChapter] = useState(false);

  useEffect(() => {
    if (canViewProjects) {
      void fetchProjects();
    }
    if (canViewBudgets) {
      void fetchBudgets();
    }
  }, [canViewProjects, canViewBudgets, fetchProjects, fetchBudgets]);

  useEffect(() => {
    if (activeProjectId && canViewCosting) {
      void fetchProjectCosting(activeProjectId);
    } else {
      clearCosting();
    }
  }, [activeProjectId, canViewCosting, fetchProjectCosting, clearCosting]);

  const openCreateProjectModal = () => {
    setProjectSelectorVisible(false);
    setProjectSearch('');
    setNewProjectName('');
    setNewProjectAddress('');
    setNewProjectClient('');
    setNewProjectBudgetId('');
    setNewProjectInitialBudget('');
    setCreateProjectError(null);
    setCreateProjectVisible(true);
  };

  const handleCreateProject = async () => {
    if (savingProjectRef.current) return;
    const trimmedName = newProjectName.trim();
    if (trimmedName.length < 2) {
      setCreateProjectError('Ingresa un nombre de obra válido (mínimo 2 caracteres).');
      return;
    }

    const parsedBudget = parseInt(newProjectInitialBudget.replace(/[^0-9]/g, ''), 10);
    if (newProjectBudgetId && linkedBudgetIds.has(newProjectBudgetId)) {
      setCreateProjectError('Este presupuesto ya está vinculado a una obra.');
      return;
    }
    savingProjectRef.current = true;
    setIsSavingProject(true);
    setCreateProjectError(null);
    try {
      await createProjectRemote({
        name: trimmedName,
        address: newProjectAddress.trim() || undefined,
        clientName: newProjectClient.trim() || undefined,
        budgetId: newProjectBudgetId || undefined,
        initialBudget: !newProjectBudgetId && parsedBudget > 0 ? parsedBudget : undefined,
      });
      setCreateProjectVisible(false);
    } catch (err) {
      setCreateProjectError(
        err instanceof ApiError && err.errorCode === 'BUDGET_ALREADY_HAS_PROJECT'
          ? 'Este presupuesto ya está vinculado a una obra. Actualiza la lista e intenta con otro.'
          : err instanceof Error
            ? err.message
            : 'No se pudo crear la obra en el servidor.'
      );
      void fetchProjects();
    } finally {
      savingProjectRef.current = false;
      setIsSavingProject(false);
    }
  };

  const handleCreateChapter = async () => {
    if (!activeProjectId) return;
    const trimmedName = newChapterName.trim();
    if (!trimmedName) {
      setCreateChapterError('Ingresa el nombre de la sección.');
      return;
    }
    const baseCost = parseInt(newChapterBaseCost.replace(/[^0-9]/g, ''), 10) || 0;
    setIsSavingChapter(true);
    setCreateChapterError(null);
    try {
      await createChapterRemote(activeProjectId, {
        name: trimmedName,
        baseCost,
      });
      setCreateChapterVisible(false);
      setNewChapterName('');
      setNewChapterBaseCost('');
    } catch (err) {
      setCreateChapterError(
        err instanceof Error ? err.message : 'No se pudo agregar la sección.'
      );
    } finally {
      setIsSavingChapter(false);
    }
  };

  const summary = getProjectSummary(activeProjectId);

  const chapterNameById = new Map(chapters.map((chapter) => [chapter.chapter_id, chapter.name]));

  const normalizedProjectQuery = projectSearch.trim().toLowerCase();
  const filteredProjects = normalizedProjectQuery
    ? projects.filter((project) =>
        `${project.name} ${project.address} ${project.client_name}`
          .toLowerCase()
          .includes(normalizedProjectQuery)
      )
    : projects;

  const openProjectSelector = () => {
    setProjectSearch('');
    setProjectSelectorVisible(true);
  };

  const closeProjectSelector = () => {
    setProjectSelectorVisible(false);
    setProjectSearch('');
  };

  const chapterOptions = chapters.map((chapter) => ({
    value: chapter.chapter_id,
    label: chapter.name,
  }));

  const openExpenseDetail = (expense: ExpenseRecord) => {
    setSelectedExpense(expense);
  };

  const openExpenseEdit = (expense: ExpenseRecord) => {
    setSelectedExpense(null);
    setEditingExpense(expense);
    setEditConcept(expense.concept);
    setEditAmount(String(expense.amount));
    setEditVendor(expense.vendor);
    setEditCategory(expense.category);
    setEditChapterId(expense.chapter_id ?? '');
    setEditNotes(expense.notes ?? '');
    setEditReceiptPhoto(expense.receipt_url);
    setEditExpenseError(null);
  };

  const handleReplaceEditReceipt = async (source: 'camera' | 'library') => {
    setIsPickingEditReceipt(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200, quality: 0.7 });
    setIsPickingEditReceipt(false);
    if (uri) {
      setEditReceiptPhoto(uri);
    }
  };

  const requestDeleteExpense = (expense: ExpenseRecord) => {
    setSelectedExpense(null);
    setEditingExpense(null);
    setDeleteExpenseError(null);
    setExpenseToDelete(expense);
  };

  const handleSaveExpenseEdit = async () => {
    if (!editingExpense || !activeProjectId) return;

    const cleanAmount = parseInt(editAmount.replace(/[^0-9]/g, ''), 10);
    if (!editConcept.trim()) {
      setEditExpenseError('El concepto del gasto es obligatorio.');
      return;
    }
    if (!cleanAmount || cleanAmount <= 0) {
      setEditExpenseError('Ingresa un monto válido mayor a cero.');
      return;
    }

    setIsSavingExpense(true);
    setEditExpenseError(null);
    try {
      // Si el usuario reemplazó la foto, primero se sube el nuevo comprobante.
      // Sin comprobante no se permite guardar (RN-003).
      let receiptUrl = editingExpense.receipt_url;
      if (editReceiptPhoto && editReceiptPhoto !== editingExpense.receipt_url) {
        const uploadedReceipt = await uploadExpenseReceiptRemote(activeProjectId, {
          uri: editReceiptPhoto,
        });
        receiptUrl = uploadedReceipt.url;
      }

      await updateExpenseRemote(activeProjectId, editingExpense.id, {
        ...(editChapterId ? { chapterId: editChapterId } : {}),
        concept: editConcept.trim(),
        category: editCategory,
        registeredBy: editingExpense.registered_by,
        amount: cleanAmount,
        receiptUrl,
        vendor: editVendor.trim() || 'Proveedor Local',
        date: editingExpense.date,
        ...(editNotes.trim() ? { notes: editNotes.trim() } : {}),
      });
      setEditingExpense(null);
    } catch (err) {
      setEditExpenseError(
        err instanceof Error ? err.message : 'No se pudo actualizar el gasto en el servidor.'
      );
    } finally {
      setIsSavingExpense(false);
    }
  };

  const handleConfirmDeleteExpense = async () => {
    if (!expenseToDelete || !activeProjectId) return;

    setIsDeletingExpense(true);
    setDeleteExpenseError(null);
    try {
      await deleteExpenseRemote(activeProjectId, expenseToDelete.id);
      setExpenseToDelete(null);
    } catch (err) {
      setDeleteExpenseError(
        err instanceof Error ? err.message : 'No se pudo eliminar el gasto en el servidor.'
      );
    } finally {
      setIsDeletingExpense(false);
    }
  };

  const getStatusColor = (status: 'normal' | 'warning' | 'danger') => {
    switch (status) {
      case 'danger':
        return Colors.danger;
      case 'warning':
        return Colors.warning;
      case 'normal':
      default:
        return Colors.success;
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
            onPress={() => router.push('/change-orders/new' as any)}
            style={styles.addCoBtn}
          >
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addCoText}>Adicional</Text>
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
                  label={co.status === 'approved' ? 'Firmado' : 'Pendiente Firma'}
                  variant={co.status === 'approved' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.coDesc}>{co.description}</Text>
              {canViewMargins && (
                <View style={styles.coPrices}>
                  <Text style={styles.coCost}>Costo: {formatMoney(co.cost_amount)}</Text>
                  <Text style={styles.coSale}>Precio Cliente: {formatMoney(co.sale_amount)}</Text>
                </View>
              )}
              {co.status === 'pending_signature' && canManageCosting && activeProjectId && (
                <TouchableOpacity
                  onPress={() => void approveChangeOrderRemote(activeProjectId, co.id)}
                  style={styles.approveCoBtn}
                  testID={`costing-approve-co-${co.id}`}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={Colors.successDark} />
                  <Text style={styles.approveCoText}>Aprobar / Marcar Firmado</Text>
                </TouchableOpacity>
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

      {/* Lightbox Modal de Recibo / Factura */}
      <Modal
        visible={Boolean(selectedReceipt)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReceipt(null)}
      >
        <View style={styles.lightboxContainer}>
          <TouchableOpacity
            style={styles.lightboxCloseBtn}
            onPress={() => setSelectedReceipt(null)}
            testID="costing-lightbox-close-btn"
          >
            <Ionicons name="close" size={24} color={Colors.textInverse} />
          </TouchableOpacity>
          {selectedReceipt && (
            <AuthenticatedImage
              uri={selectedReceipt}
              requiresAuth={isProtectedReceiptPath(selectedReceipt)}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* Modal Selector de Proyecto / Obra */}
      <Modal
        visible={projectSelectorVisible}
        transparent
        animationType="fade"
        onRequestClose={closeProjectSelector}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-project-selector-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar Obra</Text>
              <TouchableOpacity
                onPress={closeProjectSelector}
                style={styles.modalCloseBtn}
                testID="costing-project-selector-close-btn"
                accessibilityLabel="Cerrar selector de obras"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {projects.length > 0 && (
              <Input
                placeholder="Buscar por obra, dirección o cliente..."
                value={projectSearch}
                onChangeText={setProjectSearch}
                autoCorrect={false}
                returnKeyType="search"
                testID="costing-project-search-input"
                containerStyle={styles.projectSearchContainer}
                leftAccessory={<Ionicons name="search" size={18} color={Colors.textMuted} />}
                rightAccessory={
                  projectSearch.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setProjectSearch('')}
                      style={styles.searchClearBtn}
                      testID="costing-project-search-clear-btn"
                      accessibilityLabel="Limpiar búsqueda de obras"
                    >
                      <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  ) : undefined
                }
              />
            )}

            <ScrollView
              style={styles.projectListScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {projects.length === 0 ? (
                <Text style={styles.emptyModalText}>
                  No hay obras registradas aún. Crea una nueva obra para iniciar el control de costos.
                </Text>
              ) : filteredProjects.length === 0 ? (
                <View style={styles.emptySearchBox} testID="costing-project-search-empty">
                  <Ionicons name="search-outline" size={28} color={Colors.textMuted} />
                  <Text style={styles.emptyModalText}>
                    No hay obras que coincidan con &quot;{projectSearch.trim()}&quot;.
                  </Text>
                  <Button
                    label="Limpiar búsqueda"
                    variant="outline"
                    size="sm"
                    onPress={() => setProjectSearch('')}
                    testID="costing-project-search-reset-btn"
                  />
                </View>
              ) : (
                filteredProjects.map((p) => {
                  const isSelected = p.id === activeProjectId;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => {
                        setActiveProjectId(p.id);
                        closeProjectSelector();
                      }}
                      style={[styles.projectOption, isSelected && styles.projectOptionActive]}
                      testID={`costing-project-option-${p.id}`}
                      accessibilityLabel={`Seleccionar obra ${p.name}`}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.projectOptionTitle, isSelected && styles.projectOptionTitleActive]}>
                          {p.name}
                        </Text>
                        <Text style={styles.projectOptionSub} numberOfLines={1}>
                          {p.address}
                          {p.client_name ? ` · ${p.client_name}` : ''}
                        </Text>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            {canManageCosting && (
              <Button
                label="Crear Nueva Obra"
                onPress={openCreateProjectModal}
                testID="costing-open-create-project-btn"
                style={{ marginTop: Spacing.sm }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Crear Nueva Obra */}
      <Modal
        visible={createProjectVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateProjectVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-create-project-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Obra</Text>
              <TouchableOpacity
                onPress={() => setCreateProjectVisible(false)}
                style={styles.modalCloseBtn}
                testID="create-project-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {createProjectError && (
                <View style={styles.errorBanner} testID="create-project-error">
                  <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                  <Text style={styles.errorBannerText}>{createProjectError}</Text>
                </View>
              )}

              <Input
                label="Nombre de la obra *"
                placeholder="Ej. Remodelación Apto 502 Chicó"
                value={newProjectName}
                onChangeText={setNewProjectName}
                testID="create-project-name-input"
              />
              <Input
                label="Dirección"
                placeholder="Ej. Calle 127 # 15-40"
                value={newProjectAddress}
                onChangeText={setNewProjectAddress}
                testID="create-project-address-input"
              />
              <Input
                label="Cliente"
                placeholder="Ej. Arq. Mariana Silva"
                value={newProjectClient}
                onChangeText={setNewProjectClient}
                testID="create-project-client-input"
              />

              {budgets.length > 0 && (
                <View style={styles.budgetPickerGroup}>
                  <Text style={styles.budgetPickerLabel}>Vincular presupuesto (opcional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <TouchableOpacity
                      onPress={() => setNewProjectBudgetId('')}
                      style={[
                        styles.budgetChip,
                        newProjectBudgetId === '' && styles.budgetChipActive,
                      ]}
                      testID="create-project-budget-none"
                    >
                      <Text
                        style={[
                          styles.budgetChipText,
                          newProjectBudgetId === '' && styles.budgetChipTextActive,
                        ]}
                      >
                        Sin presupuesto
                      </Text>
                    </TouchableOpacity>
                    {budgets.map((b) => {
                      const active = newProjectBudgetId === b.id;
                      const linked = linkedBudgetIds.has(b.id);
                      return (
                        <TouchableOpacity
                          key={b.id}
                          disabled={linked}
                          onPress={() => {
                            setNewProjectBudgetId(b.id);
                            if (!newProjectClient.trim() && b.client_name) {
                              setNewProjectClient(b.client_name);
                            }
                          }}
                          style={[styles.budgetChip, active && styles.budgetChipActive, linked && styles.budgetChipDisabled]}
                          testID={`create-project-budget-${b.id}`}
                        >
                          <Text
                            style={[styles.budgetChipText, active && styles.budgetChipTextActive, linked && styles.budgetChipTextDisabled]}
                            numberOfLines={1}
                          >
                            {linked ? `${b.title} · Ya vinculado` : b.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {!newProjectBudgetId && (
                <Input
                  label="Presupuesto inicial ($)"
                  placeholder="Ej. 12000000"
                  keyboardType="numeric"
                  value={newProjectInitialBudget}
                  onChangeText={setNewProjectInitialBudget}
                  testID="create-project-initial-budget-input"
                />
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setCreateProjectVisible(false)}
                testID="create-project-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isSavingProject ? 'Guardando...' : 'Crear Obra'}
                onPress={handleCreateProject}
                disabled={isSavingProject}
                testID="create-project-submit-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Agregar Sección de Costos */}
      <Modal
        visible={createChapterVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateChapterVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-create-chapter-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Sección de Costos</Text>
              <TouchableOpacity
                onPress={() => setCreateChapterVisible(false)}
                style={styles.modalCloseBtn}
                testID="create-chapter-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {createChapterError && (
              <View style={styles.errorBanner} testID="create-chapter-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{createChapterError}</Text>
              </View>
            )}

            <Input
              label="Nombre de la sección *"
              placeholder="Ej. 01. Demoliciones"
              value={newChapterName}
              onChangeText={setNewChapterName}
              testID="create-chapter-name-input"
            />
            <Input
              label="Presupuesto base ($)"
              placeholder="Ej. 1500000"
              keyboardType="numeric"
              value={newChapterBaseCost}
              onChangeText={setNewChapterBaseCost}
              testID="create-chapter-cost-input"
            />

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setCreateChapterVisible(false)}
                testID="create-chapter-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isSavingChapter ? 'Guardando...' : 'Agregar'}
                onPress={handleCreateChapter}
                disabled={isSavingChapter}
                testID="create-chapter-submit-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Detalle de Gasto */}
      <Modal
        visible={Boolean(selectedExpense)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedExpense(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-detail-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detalle del Gasto</Text>
              <TouchableOpacity
                onPress={() => setSelectedExpense(null)}
                style={styles.modalCloseBtn}
                testID="expense-detail-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {selectedExpense && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.expenseDetailScroll}
              >
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setSelectedReceipt(selectedExpense.receipt_url)}
                  style={styles.expenseDetailImageBox}
                  testID="expense-detail-receipt-btn"
                  accessibilityLabel="Ampliar comprobante del gasto"
                >
                  <AuthenticatedImage
                    uri={selectedExpense.receipt_url}
                    requiresAuth={isProtectedReceiptPath(selectedExpense.receipt_url)}
                    style={styles.expenseDetailImage}
                    resizeMode="cover"
                  />
                  <View style={styles.expenseDetailZoom}>
                    <Ionicons name="expand-outline" size={14} color={Colors.textInverse} />
                    <Text style={styles.expenseDetailZoomText}>Ver comprobante</Text>
                  </View>
                </TouchableOpacity>

                <Text style={styles.expenseDetailConcept}>{selectedExpense.concept}</Text>

                <View style={styles.expenseDetailBadgeRow}>
                  <Badge
                    label={EXPENSE_CATEGORY_LABELS[selectedExpense.category]}
                    variant="neutral"
                    size="sm"
                  />
                  <Badge
                    label={chapterNameById.get(selectedExpense.chapter_id) ?? 'Sin sección'}
                    variant="primary"
                    size="sm"
                  />
                </View>

                <View style={styles.expenseDetailGrid}>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Monto</Text>
                    <Text style={styles.expenseDetailValue}>
                      {canViewMargins
                        ? formatMoney(selectedExpense.amount)
                        : 'Restringido'}
                    </Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Fecha</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.date}</Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Proveedor</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.vendor}</Text>
                  </View>
                  <View style={styles.expenseDetailCol}>
                    <Text style={styles.expenseDetailLabel}>Registrado por</Text>
                    <Text style={styles.expenseDetailValue}>{selectedExpense.registered_by}</Text>
                  </View>
                </View>

                {selectedExpense.notes ? (
                  <View style={styles.expenseDetailNotesBox}>
                    <Text style={styles.expenseDetailLabel}>Notas</Text>
                    <Text style={styles.expenseDetailNotes}>{selectedExpense.notes}</Text>
                  </View>
                ) : null}
              </ScrollView>
            )}

            <View style={styles.modalFooter}>
              <Button
                label="Cerrar"
                variant="outline"
                onPress={() => setSelectedExpense(null)}
                testID="expense-detail-close-footer-btn"
                style={{ flex: 1 }}
              />
              {canManageCosting && selectedExpense && (
                <Button
                  label="Editar"
                  onPress={() => openExpenseEdit(selectedExpense)}
                  testID="expense-detail-edit-btn"
                  icon={<Ionicons name="pencil" size={16} color={Colors.textInverse} />}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Editar Gasto */}
      <Modal
        visible={Boolean(editingExpense)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingExpense(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-edit-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Gasto</Text>
              <TouchableOpacity
                onPress={() => setEditingExpense(null)}
                style={styles.modalCloseBtn}
                testID="expense-edit-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {editExpenseError && (
              <View style={styles.errorBanner} testID="expense-edit-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{editExpenseError}</Text>
              </View>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.expenseEditScroll}
            >
              <Text style={styles.expenseEditFieldLabel}>Comprobante / Factura *</Text>
              <View style={styles.editReceiptRow}>
                <View style={styles.editReceiptPreviewBox}>
                  {editReceiptPhoto ? (
                    <AuthenticatedImage
                      uri={editReceiptPhoto}
                      requiresAuth={isProtectedReceiptPath(editReceiptPhoto)}
                      style={styles.editReceiptPreview}
                      testID="expense-edit-receipt-preview"
                    />
                  ) : (
                    <View style={styles.editReceiptEmpty}>
                      <Ionicons name="receipt-outline" size={24} color={Colors.textMuted} />
                    </View>
                  )}
                </View>

                <View style={styles.editReceiptActions}>
                  <TouchableOpacity
                    onPress={() => handleReplaceEditReceipt('camera')}
                    disabled={isPickingEditReceipt || isSavingExpense}
                    style={[
                      styles.editReceiptBtn,
                      (isPickingEditReceipt || isSavingExpense) && styles.editReceiptBtnDisabled,
                    ]}
                    testID="expense-edit-receipt-camera-btn"
                    accessibilityLabel="Tomar nueva foto del comprobante"
                  >
                    <Ionicons name="camera-outline" size={18} color={Colors.primaryHover} />
                    <Text style={styles.editReceiptBtnText}>Tomar foto</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleReplaceEditReceipt('library')}
                    disabled={isPickingEditReceipt || isSavingExpense}
                    style={[
                      styles.editReceiptBtn,
                      (isPickingEditReceipt || isSavingExpense) && styles.editReceiptBtnDisabled,
                    ]}
                    testID="expense-edit-receipt-gallery-btn"
                    accessibilityLabel="Elegir nuevo comprobante de la galería"
                  >
                    <Ionicons name="images-outline" size={18} color={Colors.secondary} />
                    <Text style={styles.editReceiptBtnText}>Galería</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.expenseEditReceiptHint}>
                Puedes reemplazar el comprobante. El gasto siempre debe conservar una foto
                (RN-003).
              </Text>

              <Input
                label="Concepto *"
                placeholder="Ej. Compra de cemento"
                value={editConcept}
                onChangeText={setEditConcept}
                testID="expense-edit-concept-input"
              />
              <Input
                label="Monto ($) *"
                placeholder="Ej. 150000"
                keyboardType="numeric"
                value={editAmount}
                onChangeText={setEditAmount}
                testID="expense-edit-amount-input"
              />
              <Input
                label="Proveedor"
                placeholder="Ej. Ferretería El Tornillo"
                value={editVendor}
                onChangeText={setEditVendor}
                testID="expense-edit-vendor-input"
              />

              <Text style={styles.expenseEditFieldLabel}>Categoría</Text>
              <SelectChip
                options={EXPENSE_CATEGORY_OPTIONS}
                selectedValue={editCategory}
                onSelect={setEditCategory}
                testID="expense-edit-category-chip"
              />

              <Text style={[styles.expenseEditFieldLabel, { marginTop: Spacing.md }]}>
                Sección
              </Text>
              <SelectChip
                options={chapterOptions}
                selectedValue={editChapterId}
                onSelect={setEditChapterId}
                scrollable
                testID="expense-edit-chapter-chip"
              />

              <Input
                label="Notas"
                placeholder="Observaciones del gasto (opcional)"
                value={editNotes}
                onChangeText={setEditNotes}
                multiline
                style={{ minHeight: 80, textAlignVertical: 'top' }}
                testID="expense-edit-notes-input"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setEditingExpense(null)}
                disabled={isSavingExpense}
                testID="expense-edit-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={
                  isSavingExpense
                    ? 'Guardando...'
                    : isPickingEditReceipt
                    ? 'Cargando foto...'
                    : 'Guardar'
                }
                onPress={handleSaveExpenseEdit}
                disabled={isSavingExpense || isPickingEditReceipt}
                testID="expense-edit-save-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Confirmar Eliminación de Gasto */}
      <Modal
        visible={Boolean(expenseToDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setExpenseToDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} testID="costing-expense-delete-modal">
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Eliminar Gasto</Text>
              <TouchableOpacity
                onPress={() => setExpenseToDelete(null)}
                style={styles.modalCloseBtn}
                testID="expense-delete-close-btn"
              >
                <Ionicons name="close" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>

            {deleteExpenseError && (
              <View style={styles.errorBanner} testID="expense-delete-error">
                <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{deleteExpenseError}</Text>
              </View>
            )}

            <View style={styles.deleteExpenseBody}>
              <View style={styles.deleteExpenseIcon}>
                <Ionicons name="trash-outline" size={28} color={Colors.danger} />
              </View>
              <Text style={styles.deleteExpenseText}>
                ¿Eliminar el gasto{' '}
                <Text style={styles.deleteExpenseStrong}>{expenseToDelete?.concept}</Text>?
              </Text>
              {canViewMargins && expenseToDelete && (
                <Text style={styles.deleteExpenseAmount}>
                  {formatMoney(expenseToDelete.amount)}
                </Text>
              )}
              <Text style={styles.deleteExpenseHint}>
                Esta acción no se puede deshacer y ajustará el gasto real de la sección.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setExpenseToDelete(null)}
                disabled={isDeletingExpense}
                testID="expense-delete-cancel-btn"
                style={{ flex: 1 }}
              />
              <Button
                label={isDeletingExpense ? 'Eliminando...' : 'Eliminar'}
                variant="danger"
                onPress={handleConfirmDeleteExpense}
                disabled={isDeletingExpense}
                testID="expense-delete-confirm-btn"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  projectHeaderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  projectSelectorBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 56,
  },
  projectBannerEyebrow: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  projectBannerTitle: {
    ...Typography.headline,
    fontSize: 16,
    color: Colors.secondary,
  },
  projectBannerAddress: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 12,
  },
  addProjectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    minHeight: 56,
    minWidth: 84,
  },
  addProjectBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textInverse,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  approveCoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.sm,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    minHeight: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.successLight,
  },
  approveCoText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.successDark,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    ...Shadows.modal,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  modalTitle: {
    ...Typography.headline,
    fontSize: 17,
    color: Colors.secondary,
  },
  modalCloseBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectSearchContainer: {
    marginBottom: Spacing.sm,
  },
  searchClearBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectListScroll: {
    maxHeight: 320,
  },
  emptyModalText: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
  emptySearchBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  projectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    minHeight: 56,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  projectOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceSubtle,
  },
  projectOptionTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
  },
  projectOptionTitleActive: {
    color: Colors.primary,
  },
  projectOptionSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginBottom: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.danger,
    flex: 1,
  },
  budgetPickerGroup: {
    marginBottom: Spacing.md,
  },
  budgetPickerLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  budgetChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginRight: Spacing.xs,
    maxWidth: 200,
  },
  budgetChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  budgetChipText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  budgetChipTextActive: {
    color: Colors.textInverse,
  },
  budgetChipDisabled: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
    opacity: 0.65,
  },
  budgetChipTextDisabled: {
    color: Colors.textMuted,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  kpiContainer: {
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  kpiItem: {
    flex: 1,
  },
  kpiLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  kpiValueSecondary: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  kpiValueSpent: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.primaryHover,
  },
  kpiValueRemaining: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.successDark,
  },
  kpiValueDanger: {
    color: Colors.danger,
  },
  kpiValuePercentage: {
    ...Typography.headline,
    fontSize: 18,
  },
  kpiDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  fieldRestrictedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldNoticeTitle: {
    ...Typography.bodyBold,
    color: Colors.infoHover,
  },
  fieldNoticeDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  quickExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
    ...Shadows.fab,
  },
  expenseBtnIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  expenseBtnTitle: {
    ...Typography.bodyBold,
    fontSize: 15,
    color: Colors.textInverse,
  },
  expenseBtnSub: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.primarySubtle,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  sectionCount: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  addCoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  addCoText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  chapterCard: {
    marginBottom: Spacing.sm,
  },
  chapterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  chapterName: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  chapterFinancials: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: Spacing.xs,
  },
  chFinCol: {
    flex: 1,
  },
  chFinLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  chFinVal: {
    ...Typography.body,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  chFieldOnlyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginVertical: 4,
  },
  chProgressBarTrack: {
    height: 4,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  chProgressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  chapterFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  chapterExpensesToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 48,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  chapterAddExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chapterAddExpenseText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  chapterExpensesToggleText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
    flex: 1,
  },
  chapterExpensesTotal: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
  chapterExpensesList: {
    marginTop: Spacing.xs,
  },
  chapterExpenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 56,
    paddingVertical: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  chapterExpenseMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 48,
  },
  expenseIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconOnlyBtn: {
    width: 44,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
  },
  chapterExpenseThumb: {
    width: 44,
    height: 44,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceSubtle,
  },
  chapterExpenseInfo: {
    flex: 1,
  },
  chapterExpenseConcept: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  chapterExpenseMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  chapterExpenseAmount: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
    marginLeft: Spacing.xs,
  },
  emptyChapterExpenses: {
    flex: 1,
    ...Typography.caption,
    color: Colors.textMuted,
  },
  emptyCard: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  emptyCardText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  coCard: {
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  coHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  coTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  coDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  coPrices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  coCost: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  coSale: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  expenseCard: {
    marginBottom: Spacing.sm,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expenseMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  receiptThumbBox: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    marginRight: Spacing.sm,
  },
  receiptThumb: {
    width: '100%',
    height: '100%',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radii.full,
    padding: 2,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseConcept: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  expenseChapter: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.info,
    marginTop: 2,
  },
  expenseVendor: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  expenseAuthor: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  expenseAmount: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    marginLeft: Spacing.sm,
  },
  lightboxContainer: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  lightboxCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radii.full,
    padding: Spacing.sm,
    zIndex: 10,
  },
  lightboxImage: {
    width: '100%',
    height: '80%',
    borderRadius: Radii.md,
  },
  expenseDetailScroll: {
    paddingBottom: Spacing.xs,
  },
  expenseDetailImageBox: {
    position: 'relative',
    width: '100%',
    height: 160,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
    marginBottom: Spacing.sm,
  },
  expenseDetailImage: {
    width: '100%',
    height: '100%',
  },
  expenseDetailZoom: {
    position: 'absolute',
    bottom: Spacing.xs,
    right: Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: Spacing.xs,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  expenseDetailZoomText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  expenseDetailConcept: {
    ...Typography.headline,
    fontSize: 16,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  expenseDetailBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  expenseDetailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  expenseDetailCol: {
    width: '46%',
  },
  expenseDetailLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  expenseDetailValue: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginTop: 2,
  },
  expenseDetailNotesBox: {
    marginTop: Spacing.sm,
  },
  expenseDetailNotes: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  expenseEditScroll: {
    paddingBottom: Spacing.xs,
  },
  expenseEditFieldLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  editReceiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  editReceiptPreviewBox: {
    width: 88,
    height: 88,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
  editReceiptPreview: {
    width: '100%',
    height: '100%',
  },
  editReceiptEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editReceiptActions: {
    flex: 1,
    gap: Spacing.xs,
  },
  editReceiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    backgroundColor: Colors.surface,
  },
  editReceiptBtnDisabled: {
    opacity: 0.5,
  },
  editReceiptBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
  expenseEditReceiptHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  deleteExpenseBody: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  deleteExpenseIcon: {
    width: 64,
    height: 64,
    borderRadius: Radii.full,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  deleteExpenseText: {
    ...Typography.body,
    color: Colors.text,
    textAlign: 'center',
  },
  deleteExpenseStrong: {
    fontWeight: '700',
    color: Colors.text,
  },
  deleteExpenseAmount: {
    ...Typography.headline,
    fontSize: 16,
    color: Colors.secondary,
    marginTop: Spacing.xs,
  },
  deleteExpenseHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
});
