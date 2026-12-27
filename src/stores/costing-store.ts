// src/stores/costing-store.ts
// HU-13 / HU-14: Job Costing (Presupuesto vs Real), Gastos con Foto y Órdenes de Cambio.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { round2 } from '@/lib/budget-math';
import { costingApi, type UploadedExpenseReceipt } from '@/features/costing/api';
import { UUID_REGEX } from '@/lib/uuid';

export type ExpenseCategory = 'material' | 'labor' | 'equipment' | 'subcontract';

export interface ExpenseRecord {
  id: string;
  project_id: string;
  chapter_id: string;
  budget_item_id?: string;
  concept: string;
  category: ExpenseCategory;
  registered_by: string;
  amount: number;
  quantity?: number;
  unit?: string;
  unit_price?: number;
  tax_percentage?: number;
  receipt_url: string; // Uri de la foto del recibo o comprobante
  supplier_id?: string;
  vendor: string;
  date: string;
  notes?: string;
  created_at: string;
}

export interface ChangeOrder {
  id: string;
  project_id: string;
  chapter_id?: string;
  title: string;
  description: string;
  cost_amount: number;
  sale_amount: number;
  status: 'draft' | 'pending_signature' | 'approved' | 'rejected';
  requested_by: string;
  approved_at?: string;
  client_signature?: string;
  created_at: string;
}

export interface CostingChapter {
  chapter_id: string;
  name: string;
  order_index: number;
  base_cost: number;
  change_orders_cost: number;
  current_budget: number;
  actual_spent: number;
  variance: number;
  utilization_pct: number;
  status: 'normal' | 'warning' | 'danger';
}

export function getUtilizationStatus(utilizationPct: number): 'normal' | 'warning' | 'danger' {
  if (utilizationPct >= 100) return 'danger';
  if (utilizationPct >= 85) return 'warning';
  return 'normal';
}

export const INITIAL_CHAPTERS: CostingChapter[] = [
  {
    chapter_id: 'ch_01',
    name: '01. Demoliciones y Retiro de Escombros',
    order_index: 1,
    base_cost: 992000,
    change_orders_cost: 0,
    current_budget: 992000,
    actual_spent: 850000,
    variance: 142000,
    utilization_pct: 85.6,
    status: 'warning',
  },
  {
    chapter_id: 'ch_02',
    name: '02. Mampostería y Cielos Rasos',
    order_index: 2,
    base_cost: 2880000,
    change_orders_cost: 450000,
    current_budget: 3330000,
    actual_spent: 1980000,
    variance: 1350000,
    utilization_pct: 59.4,
    status: 'normal',
  },
  {
    chapter_id: 'ch_03',
    name: '03. Acabados y Enchapes',
    order_index: 3,
    base_cost: 2495000,
    change_orders_cost: 0,
    current_budget: 2495000,
    actual_spent: 1200000,
    variance: 1295000,
    utilization_pct: 48.1,
    status: 'normal',
  },
];

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp_01',
    project_id: 'prj_chico_01',
    chapter_id: 'ch_01',
    concept: 'Pago viaje de volqueta retiro de escombros de muros',
    category: 'equipment',
    vendor: 'Transportes El Volquetero SAS',
    amount: 280000,
    registered_by: 'Mateo Gómez (Residente)',
    receipt_url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
    date: '2026-11-19',
    notes: 'Recibo de caja menor #042 firmado por chofer',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'exp_02',
    project_id: 'prj_chico_01',
    chapter_id: 'ch_02',
    concept: 'Compra de 10 bultos de Cemento Gris Argos y lija',
    category: 'material',
    vendor: 'Homecenter Calle 80',
    amount: 345000,
    registered_by: 'Mateo Gómez (Residente)',
    receipt_url: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?auto=format&fit=crop&w=600&q=80',
    date: '2026-11-20',
    notes: 'Factura POS #88493 pagada en efectivo de caja de obra',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const INITIAL_CHANGE_ORDERS: ChangeOrder[] = [
  {
    id: 'co_01',
    project_id: 'prj_chico_01',
    chapter_id: 'ch_02',
    title: 'Adicional: Refuerzo acústico en cielo raso de habitación',
    description: 'Instalación de lana mineral de vidrio de 2 pulgadas para aislamiento sonoro solicitado por el cliente.',
    cost_amount: 450000,
    sale_amount: 680000,
    status: 'approved',
    requested_by: 'Carlos Mendoza',
    approved_at: new Date(Date.now() - 86400000).toISOString(),
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

interface CostingState {
  chapters: CostingChapter[];
  expenses: ExpenseRecord[];
  changeOrders: ChangeOrder[];
  isLoading: boolean;
  error: string | null;
  fetchProjectCosting: (projectId: string) => Promise<void>;
  createChapterRemote: (projectId: string, input: { name: string; baseCost: number }) => Promise<CostingChapter>;
  createExpenseRemote: (
    projectId: string,
    input: {
      chapterId?: string;
      budgetItemId?: string | null;
      concept: string;
      category: ExpenseCategory;
      registeredBy: string;
      amount: number;
      quantity?: number;
      unit?: string;
      unitPrice?: number;
      taxPercentage?: number;
      receiptUrl: string;
      supplierId?: string;
      vendor: string;
      date: string;
      notes?: string;
    }
  ) => Promise<ExpenseRecord>;
  updateExpenseRemote: (
    projectId: string,
    expenseId: string,
    input: {
      chapterId?: string;
      budgetItemId?: string | null;
      concept: string;
      category: ExpenseCategory;
      registeredBy: string;
      amount: number;
      quantity?: number;
      unit?: string;
      unitPrice?: number;
      taxPercentage?: number;
      receiptUrl: string;
      supplierId?: string;
      vendor: string;
      date: string;
      notes?: string;
    }
  ) => Promise<ExpenseRecord>;
  deleteExpenseRemote: (projectId: string, expenseId: string) => Promise<void>;
  uploadExpenseReceiptRemote: (
    projectId: string,
    input: { uri: string; fileName?: string; mimeType?: string }
  ) => Promise<UploadedExpenseReceipt>;
  createChangeOrderRemote: (
    projectId: string,
    input: {
      chapterId?: string;
      title: string;
      description: string;
      costAmount: number;
      saleAmount: number;
      requestedBy: string;
    }
  ) => Promise<ChangeOrder>;
  approveChangeOrderRemote: (projectId: string, changeOrderId: string, clientSignature?: string) => Promise<void>;
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'created_at'>) => ExpenseRecord;
  addChangeOrder: (changeOrder: Omit<ChangeOrder, 'id' | 'created_at' | 'status'>) => ChangeOrder;
  approveChangeOrder: (id: string, clientSignature?: string) => void;
  getProjectSummary: (projectId: string) => {
    totalBudget: number;
    totalSpent: number;
    remaining: number;
    utilizationPct: number;
  };
  clearCosting: () => void;
  resetCosting: () => void;
}

export const useCostingStore = create<CostingState>()(
  persist(
    (set, get) => ({
      chapters: [],
      expenses: [],
      changeOrders: [],
      isLoading: false,
      error: null,
      fetchProjectCosting: async (projectId) => {
        if (!projectId || !UUID_REGEX.test(projectId)) {
          set({ chapters: [], expenses: [], changeOrders: [], isLoading: false, error: null });
          return;
        }
        set({ isLoading: true, error: null });
        try {
          const data = await costingApi.getProjectCosting(projectId);
          set({
            chapters: data.chapters,
            expenses: data.expenses,
            changeOrders: data.changeOrders,
            isLoading: false,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'No se pudo cargar el control de costos';
          set({ isLoading: false, error: msg });
        }
      },
      createChapterRemote: async (projectId, input) => {
        const ch = await costingApi.createChapter(projectId, input);
        await get().fetchProjectCosting(projectId);
        return ch;
      },
      createExpenseRemote: async (projectId, input) => {
        const exp = await costingApi.createExpense(projectId, input);
        await get().fetchProjectCosting(projectId);
        return exp;
      },
      updateExpenseRemote: async (projectId, expenseId, input) => {
        const exp = await costingApi.updateExpense(projectId, expenseId, input);
        await get().fetchProjectCosting(projectId);
        return exp;
      },
      deleteExpenseRemote: async (projectId, expenseId) => {
        await costingApi.deleteExpense(projectId, expenseId);
        await get().fetchProjectCosting(projectId);
      },
      uploadExpenseReceiptRemote: async (projectId, input) => {
        return costingApi.uploadExpenseReceipt(projectId, input);
      },
      createChangeOrderRemote: async (projectId, input) => {
        const co = await costingApi.createChangeOrder(projectId, input);
        await get().fetchProjectCosting(projectId);
        return co;
      },
      approveChangeOrderRemote: async (projectId, changeOrderId, clientSignature) => {
        await costingApi.approveChangeOrder(projectId, changeOrderId, clientSignature);
        await get().fetchProjectCosting(projectId);
      },
      clearCosting: () => set({ chapters: [], expenses: [], changeOrders: [], error: null }),
      addExpense: (data) => {
        const newExpense: ExpenseRecord = {
          ...data,
          id: `exp_${Date.now()}`,
          created_at: new Date().toISOString(),
        };

        set((state) => {
          // Recalcular gasto y saldo en el capítulo correspondiente
          const updatedChapters = state.chapters.map((ch) => {
            if (ch.chapter_id !== data.chapter_id) return ch;
            const newSpent = round2(ch.actual_spent + data.amount);
            const newVariance = round2(ch.current_budget - newSpent);
            const newPct = ch.current_budget > 0 ? round2((newSpent / ch.current_budget) * 100) : 0;
            return {
              ...ch,
              actual_spent: newSpent,
              variance: newVariance,
              utilization_pct: newPct,
              status: getUtilizationStatus(newPct),
            };
          });

          return {
            expenses: [newExpense, ...state.expenses],
            chapters: updatedChapters,
          };
        });

        return newExpense;
      },
      addChangeOrder: (data) => {
        const newCo: ChangeOrder = {
          ...data,
          id: `co_${Date.now()}`,
          status: 'pending_signature',
          created_at: new Date().toISOString(),
        };
        set((state) => ({ changeOrders: [newCo, ...state.changeOrders] }));
        return newCo;
      },
      approveChangeOrder: (id, clientSignature) =>
        set((state) => {
          const co = state.changeOrders.find((c) => c.id === id);
          if (!co) return state;

          const updatedCos = state.changeOrders.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: 'approved' as const,
                  client_signature: clientSignature,
                  approved_at: new Date().toISOString(),
                }
              : c
          );

          // Si tiene capítulo asociado, incrementar el presupuesto autorizado del capítulo
          const updatedChapters = state.chapters.map((ch) => {
            if (ch.chapter_id !== co.chapter_id) return ch;
            const newCoCost = round2(ch.change_orders_cost + co.cost_amount);
            const newCurrentBudget = round2(ch.base_cost + newCoCost);
            const newVariance = round2(newCurrentBudget - ch.actual_spent);
            const newPct = newCurrentBudget > 0 ? round2((ch.actual_spent / newCurrentBudget) * 100) : 0;
            return {
              ...ch,
              change_orders_cost: newCoCost,
              current_budget: newCurrentBudget,
              variance: newVariance,
              utilization_pct: newPct,
              status: getUtilizationStatus(newPct),
            };
          });

          return {
            changeOrders: updatedCos,
            chapters: updatedChapters,
          };
        }),
      getProjectSummary: (projectId) => {
        const { chapters } = get();
        const totalBudget = round2(chapters.reduce((acc, ch) => acc + ch.current_budget, 0));
        const totalSpent = round2(chapters.reduce((acc, ch) => acc + ch.actual_spent, 0));
        const remaining = round2(totalBudget - totalSpent);
        const utilizationPct = totalBudget > 0 ? round2((totalSpent / totalBudget) * 100) : 0;
        return { totalBudget, totalSpent, remaining, utilizationPct };
      },
      resetCosting: () =>
        set({
          chapters: [],
          expenses: [],
          changeOrders: [],
          error: null,
        }),
    }),
    {
      name: 'obraflow_costing_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
