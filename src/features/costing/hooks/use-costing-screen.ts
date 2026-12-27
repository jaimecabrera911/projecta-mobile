// src/features/costing/hooks/use-costing-screen.ts
// Hook que encapsula toda la lógica de estado, carga y acciones del Control Financiero (Job Costing).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { captureOrPickPhoto } from '@/lib/image-utils';
import {
  calcExpenseCostBreakdown,
  parseCurrencyInput,
  parseDecimalInput,
} from '../expense-cost';
import { ApiError } from '@/services/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useBudgetStore } from '@/stores/budget-store';
import {
  useCostingStore,
  type ExpenseCategory,
  type ExpenseRecord,
} from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';

export function useCostingScreen() {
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
  const linkedBudget = activeProject?.budget_id
    ? budgets.find((budget) => budget.id === activeProject.budget_id)
    : undefined;
  const linkedBudgetIds = useMemo(
    () => new Set(projects.map((project) => project.budget_id).filter(Boolean)),
    [projects]
  );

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
  const [editQuantity, setEditQuantity] = useState('1');
  const [editUnit, setEditUnit] = useState('un');
  const [editUnitPrice, setEditUnitPrice] = useState('');
  const [editTaxEnabled, setEditTaxEnabled] = useState(false);
  const [editTaxPercentage, setEditTaxPercentage] = useState('19');
  const [editVendor, setEditVendor] = useState('');
  const [editCategory, setEditCategory] = useState<ExpenseCategory>('material');
  const [editChapterId, setEditChapterId] = useState('');
  const [editBudgetItemId, setEditBudgetItemId] = useState('');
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

  useFocusEffect(
    useCallback(() => {
      if (activeProjectId && canViewCosting) {
        void fetchProjectCosting(activeProjectId);
      }
    }, [activeProjectId, canViewCosting, fetchProjectCosting])
  );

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
    const expenseQuantity =
      expense.quantity && expense.quantity > 0 ? expense.quantity : 1;
    const expenseTaxPct =
      expense.tax_percentage && expense.tax_percentage > 0
        ? expense.tax_percentage
        : 0;
    setEditConcept(expense.concept);
    setEditQuantity(String(expenseQuantity));
    setEditUnit(expense.unit || 'un');
    setEditUnitPrice(
      String(
        expense.unit_price && expense.unit_price > 0
          ? expense.unit_price
          : expense.amount
      )
    );
    setEditTaxEnabled(expenseTaxPct > 0);
    setEditTaxPercentage(expenseTaxPct > 0 ? String(expenseTaxPct) : '19');
    setEditVendor(expense.vendor);
    setEditCategory(expense.category);
    setEditChapterId(expense.chapter_id ?? '');
    setEditBudgetItemId(expense.budget_item_id ?? '');
    setEditNotes(expense.notes ?? '');
    setEditReceiptPhoto(expense.receipt_url);
    setEditExpenseError(null);
  };

  const handleReplaceEditReceipt = async (source: 'camera' | 'library') => {
    setIsPickingEditReceipt(true);
    const uri = await captureOrPickPhoto({ source, maxDimension: 1200 });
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

    if (!editConcept.trim()) {
      setEditExpenseError('El concepto del gasto es obligatorio.');
      return;
    }
    if (!editUnit.trim()) {
      setEditExpenseError('Indica la unidad de medida del gasto.');
      return;
    }
    const breakdown = calcExpenseCostBreakdown({
      quantity: parseDecimalInput(editQuantity),
      unitPrice: parseCurrencyInput(editUnitPrice),
      taxEnabled: editTaxEnabled,
      taxPercentage: parseDecimalInput(editTaxPercentage),
    });
    if (breakdown.quantity <= 0) {
      setEditExpenseError('Ingresa una cantidad mayor a cero.');
      return;
    }
    if (breakdown.unitPrice <= 0) {
      setEditExpenseError('Ingresa un valor unitario mayor a cero.');
      return;
    }

    setIsSavingExpense(true);
    setEditExpenseError(null);
    try {
      let receiptUrl = editingExpense.receipt_url;
      if (editReceiptPhoto && editReceiptPhoto !== editingExpense.receipt_url) {
        const uploadedReceipt = await uploadExpenseReceiptRemote(activeProjectId, {
          uri: editReceiptPhoto,
        });
        receiptUrl = uploadedReceipt.url;
      }

      await updateExpenseRemote(activeProjectId, editingExpense.id, {
        ...(editChapterId ? { chapterId: editChapterId } : {}),
        budgetItemId: editBudgetItemId || null,
        supplierId: editingExpense.supplier_id,
        concept: editConcept.trim(),
        category: editCategory,
        registeredBy: editingExpense.registered_by,
        amount: breakdown.total,
        quantity: breakdown.quantity,
        unit: editUnit.trim(),
        unitPrice: breakdown.unitPrice,
        taxPercentage: breakdown.taxPercentage,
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

  return {
    router,
    projects,
    activeProjectId,
    setActiveProjectId,
    fetchProjects,
    activeProject,
    projectsLoading,
    projectsError,
    chapters,
    expenses,
    changeOrders,
    fetchProjectCosting,
    approveChangeOrderRemote,
    costingLoading,
    costingError,
    budgets,
    linkedBudget,
    linkedBudgetIds,
    canViewCosting,
    canManageCosting,
    canViewMargins,
    selectedReceipt,
    setSelectedReceipt,
    projectSelectorVisible,
    projectSearch,
    setProjectSearch,
    collapsedChapterIds,
    setCollapsedChapterIds,
    createProjectVisible,
    setCreateProjectVisible,
    createChapterVisible,
    setCreateChapterVisible,
    selectedExpense,
    setSelectedExpense,
    editingExpense,
    setEditingExpense,
    expenseToDelete,
    setExpenseToDelete,
    editConcept,
    setEditConcept,
    editQuantity,
    setEditQuantity,
    editUnit,
    setEditUnit,
    editUnitPrice,
    setEditUnitPrice,
    editTaxEnabled,
    setEditTaxEnabled,
    editTaxPercentage,
    setEditTaxPercentage,
    editVendor,
    setEditVendor,
    editCategory,
    setEditCategory,
    editChapterId,
    setEditChapterId,
    editBudgetItemId,
    setEditBudgetItemId,
    editNotes,
    setEditNotes,
    editReceiptPhoto,
    isPickingEditReceipt,
    editExpenseError,
    deleteExpenseError,
    isSavingExpense,
    isDeletingExpense,
    newProjectName,
    setNewProjectName,
    newProjectAddress,
    setNewProjectAddress,
    newProjectClient,
    setNewProjectClient,
    newProjectBudgetId,
    setNewProjectBudgetId,
    newProjectInitialBudget,
    setNewProjectInitialBudget,
    createProjectError,
    isSavingProject,
    newChapterName,
    setNewChapterName,
    newChapterBaseCost,
    setNewChapterBaseCost,
    createChapterError,
    setCreateChapterError,
    isSavingChapter,
    openCreateProjectModal,
    handleCreateProject,
    handleCreateChapter,
    summary,
    chapterNameById,
    filteredProjects,
    openProjectSelector,
    closeProjectSelector,
    chapterOptions,
    openExpenseDetail,
    openExpenseEdit,
    handleReplaceEditReceipt,
    requestDeleteExpense,
    handleSaveExpenseEdit,
    handleConfirmDeleteExpense,
  };
}
