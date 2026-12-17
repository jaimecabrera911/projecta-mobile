// src/features/budgets/hooks/use-budgets-screen.ts
// Hook que encapsula el estado, filtros, paginación y acciones de Presupuestos, Plantillas y Catálogo.
import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/auth-store';
import { useBudgetStore, type Budget, type BudgetTemplate } from '@/stores/budget-store';
import { useCatalogStore, type CatalogItem } from '@/stores/catalog-store';

export function useBudgetsScreen() {
  const router = useRouter();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const {
    budgets,
    templates,
    fetchBudgets,
    getTemplateTotals,
    deleteBudget,
    deleteTemplate,
    createTemplateFromBudget,
  } = useBudgetStore();
  const {
    items: catalogItems,
    fetchCatalog,
    seedDefaults: seedCatalogDefaults,
    addItem,
    updateItem,
    deleteItem,
  } = useCatalogStore();

  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewQuotes = hasPermission('budgets.view');
  const canManageQuotes = hasPermission('budgets.manage');
  const canViewMargins = hasPermission('budgets.margins.view');
  const canEditBudgets = canManageQuotes;
  // El catálogo tiene su propio permiso en el backend (catalog.manage), distinto de budgets.manage.
  const canManageCatalog = hasPermission('catalog.manage');

  useFocusEffect(
    useCallback(() => {
      if (canViewQuotes) {
        void fetchBudgets();
        void fetchCatalog();
      }
    }, [canViewQuotes, fetchBudgets, fetchCatalog])
  );

  const mainView = view === 'catalog' || view === 'templates' ? view : 'budgets';
  const setMainView = (nextView: 'budgets' | 'templates' | 'catalog') => {
    router.setParams({ view: nextView });
  };

  const [budgetSearch, setBudgetSearch] = useState<string>('');
  const [budgetViewMode, setBudgetViewMode] = useState<'cards' | 'list'>('cards');
  const [budgetPage, setBudgetPage] = useState<number>(1);
  const [budgetLimit, setBudgetLimit] = useState<number>(10);
  const [catalogFilter, setCatalogFilter] = useState<string>('all');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogPage, setCatalogPage] = useState<number>(1);
  const [catalogLimit, setCatalogLimit] = useState<number>(10);

  const [createBudgetModalVisible, setCreateBudgetModalVisible] = useState(false);
  const [prefillTemplateId, setPrefillTemplateId] = useState<string | undefined>(undefined);
  const [createTemplateModalVisible, setCreateTemplateModalVisible] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateFilter, setTemplateFilter] = useState('all');

  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<CatalogItem | null>(null);
  const [detailCatalogItem, setDetailCatalogItem] = useState<CatalogItem | null>(null);

  const [actionMenuBudget, setActionMenuBudget] = useState<Budget | null>(null);
  const [deleteConfirmBudget, setDeleteConfirmBudget] = useState<Budget | null>(null);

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

  const handleOpenNewBudget = (templateId?: string) => {
    setPrefillTemplateId(templateId);
    setCreateBudgetModalVisible(true);
  };

  const handleBudgetCreated = (newBudget: Budget) => {
    setCreateBudgetModalVisible(false);
    setPrefillTemplateId(undefined);
    showToast(`Presupuesto "${newBudget.title}" creado exitosamente`, 'success');
    router.push(`/budgets/${newBudget.id}` as any);
  };

  const handleTemplateCreated = (newTpl: BudgetTemplate) => {
    setCreateTemplateModalVisible(false);
    showToast(`Plantilla "${newTpl.name}" creada`, 'success');
    router.push(`/budgets/${newTpl.id}` as any);
  };

  const handleSaveBudgetAsTemplate = (budget: Budget) => {
    const tpl = createTemplateFromBudget(
      budget.id,
      `Plantilla ${budget.title}`,
      `Generada desde cotización de ${budget.client_name}`
    );
    showToast(`Presupuesto guardado como plantilla "${tpl.name}"`, 'success');
    setMainView('templates');
  };

  const handleConfirmDeleteBudget = () => {
    if (!deleteConfirmBudget) return;
    const title = deleteConfirmBudget.title;
    deleteBudget(deleteConfirmBudget.id);
    setDeleteConfirmBudget(null);
    showToast(`Presupuesto "${title}" eliminado`, 'info');
  };

  const handleDeleteTemplate = (templateId: string, name: string) => {
    deleteTemplate(templateId);
    showToast(`Plantilla "${name}" eliminada`, 'info');
  };

  const handleOpenCreate = () => {
    setSelectedCatalogItem(null);
    setItemModalVisible(true);
  };

  const handleOpenEdit = (item: CatalogItem) => {
    setSelectedCatalogItem(item);
    setItemModalVisible(true);
  };

  const handleOpenDelete = (item: CatalogItem) => {
    setDeleteConfirmItem(item);
  };

  const handleSaveItem = (data: Omit<CatalogItem, 'id' | 'created_at'>) => {
    if (selectedCatalogItem) {
      updateItem(selectedCatalogItem.id, data);
      showToast(`Insumo "${data.name}" actualizado exitosamente`, 'success');
    } else {
      addItem(data);
      showToast(`Insumo "${data.name}" agregado al catálogo`, 'success');
    }
    setItemModalVisible(false);
    setSelectedCatalogItem(null);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmItem) {
      const name = deleteConfirmItem.name;
      deleteItem(deleteConfirmItem.id);
      showToast(`Insumo "${name}" eliminado del catálogo`, 'info');
      setDeleteConfirmItem(null);
    }
  };

  const catalogCategories = [
    { value: 'all', label: `Todos (${catalogItems.length})` },
    { value: 'material', label: 'Materiales' },
    { value: 'labor', label: 'Mano de Obra' },
    { value: 'equipment', label: 'Equipos' },
    { value: 'subcontract', label: 'Subcontratos' },
  ];

  const templateCategories = [
    { value: 'all', label: `Todas (${templates.length})` },
    { value: 'Baño', label: 'Baños' },
    { value: 'Cocina', label: 'Cocinas' },
    { value: 'Pintura', label: 'Pintura & Drywall' },
    { value: 'Remodelación Total', label: 'Total' },
  ];

  const filteredCatalog = catalogItems.filter((item) => {
    const matchesCat = catalogFilter === 'all' || item.category === catalogFilter;
    const matchesSearch =
      !catalogSearch ||
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.code && item.code.toLowerCase().includes(catalogSearch.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const totalCatalogPages = Math.max(1, Math.ceil(filteredCatalog.length / catalogLimit));
  const safeCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const pagedCatalog = filteredCatalog.slice(
    (safeCatalogPage - 1) * catalogLimit,
    safeCatalogPage * catalogLimit
  );

  const filteredBudgets = budgets.filter((b) => {
    const q = budgetSearch.trim().toLowerCase();
    if (!q) return true;
    const statusLabel =
      b.status === 'approved'
        ? 'aprobado'
        : b.status === 'sent'
          ? 'enviado'
          : b.status === 'frozen'
            ? 'congelado'
            : 'borrador';
    return (
      b.title.toLowerCase().includes(q) ||
      b.client_name.toLowerCase().includes(q) ||
      b.tax_scheme.toLowerCase().includes(q) ||
      statusLabel.includes(q)
    );
  });

  const totalBudgetPages = Math.max(1, Math.ceil(filteredBudgets.length / budgetLimit));
  const safeBudgetPage = Math.min(budgetPage, totalBudgetPages);
  const pagedBudgets = filteredBudgets.slice(
    (safeBudgetPage - 1) * budgetLimit,
    safeBudgetPage * budgetLimit
  );

  const filteredTemplates = templates.filter((tpl) => {
    const matchesCat = templateFilter === 'all' || tpl.project_type === templateFilter;
    const matchesSearch =
      !templateSearch ||
      tpl.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
      tpl.description.toLowerCase().includes(templateSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return {
    router,
    budgets,
    templates,
    getTemplateTotals,
    catalogItems,
    seedCatalogDefaults,
    canViewQuotes,
    canManageQuotes,
    canViewMargins,
    canEditBudgets,
    canManageCatalog,
    mainView,
    setMainView,
    budgetSearch,
    setBudgetSearch,
    budgetViewMode,
    setBudgetViewMode,
    budgetPage,
    setBudgetPage,
    budgetLimit,
    setBudgetLimit,
    catalogFilter,
    setCatalogFilter: (val: string) => {
      setCatalogFilter(val);
      setCatalogPage(1);
    },
    catalogSearch,
    setCatalogSearch: (val: string) => {
      setCatalogSearch(val);
      setCatalogPage(1);
    },
    catalogPage,
    setCatalogPage,
    catalogLimit,
    setCatalogLimit: (next: number) => {
      setCatalogLimit(next);
      setCatalogPage(1);
    },
    totalCatalogPages,
    safeCatalogPage,
    pagedCatalog,
    createBudgetModalVisible,
    setCreateBudgetModalVisible,
    prefillTemplateId,
    setPrefillTemplateId,
    createTemplateModalVisible,
    setCreateTemplateModalVisible,
    templateSearch,
    setTemplateSearch,
    templateFilter,
    setTemplateFilter,
    itemModalVisible,
    setItemModalVisible,
    selectedCatalogItem,
    setSelectedCatalogItem,
    deleteConfirmItem,
    setDeleteConfirmItem,
    detailCatalogItem,
    setDetailCatalogItem,
    actionMenuBudget,
    setActionMenuBudget,
    deleteConfirmBudget,
    setDeleteConfirmBudget,
    toastVisible,
    setToastVisible,
    toastMessage,
    toastType,
    showToast,
    handleOpenNewBudget,
    handleBudgetCreated,
    handleTemplateCreated,
    handleSaveBudgetAsTemplate,
    handleConfirmDeleteBudget,
    handleDeleteTemplate,
    handleOpenCreate,
    handleOpenEdit,
    handleOpenDelete,
    handleSaveItem,
    handleConfirmDelete,
    catalogCategories,
    templateCategories,
    filteredCatalog,
    filteredBudgets,
    totalBudgetPages,
    safeBudgetPage,
    pagedBudgets,
    filteredTemplates,
  };
}
