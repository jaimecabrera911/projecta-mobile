// src/stores/budget-store.ts
// Constructor de Presupuestos de ObraFlow: capítulos, partidas, esquema IVA / AIU, plantillas y firma.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { calcTotals, calcTax, type TaxScheme } from '@/lib/budget-math';
import { budgetApi } from '@/features/budgets/api';
import { notify } from '@/lib/notify';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';

export type BudgetCategory = 'material' | 'labor' | 'subcontract' | 'equipment';
export type BudgetStatus = 'draft' | 'sent' | 'approved' | 'frozen';

export interface BudgetSignature {
  signer_name: string;
  signer_id_number: string;
  signature_png_base64: string;
  signed_at: string;
  terms_accepted: boolean;
}

export type PaymentAgreementDueMode = 'none' | 'signing' | 'date' | 'calendar_days';

export interface BudgetPaymentAgreement {
  id: string;
  description: string;
  percentage: number;
  due_mode?: PaymentAgreementDueMode;
  due_date?: string;
  calendar_days?: number;
}

export interface BudgetItem {
  id: string;
  chapter_id: string;
  catalog_item_id?: string;
  code?: string;
  description: string;
  category: BudgetCategory;
  unit: string;
  quantity: number;
  unit_cost_internal: number;
  margin_percentage: number;
}

export interface BudgetChapter {
  id: string;
  order_index: number;
  name: string;
  items: BudgetItem[];
}

export interface Budget {
  id: string;
  code?: string;
  proposal_code?: string;
  lead_id?: string;
  client_name: string;
  title: string;
  version: number;
  status: BudgetStatus;
  tax_scheme: TaxScheme;
  admin_percentage: number;
  contingency_percentage: number;
  utility_percentage: number;
  vat_percentage: number;
  seller_commission_percentage: number;
  seller_name?: string;
  chapters: BudgetChapter[];
  payment_agreements?: BudgetPaymentAgreement[];
  created_at: string;
  updated_at?: string;
  signature?: BudgetSignature;
  is_template?: boolean;
}

export interface BudgetTemplate {
  id: string;
  name: string;
  description: string;
  project_type: 'Cocina' | 'Baño' | 'Pintura' | 'Remodelación Total' | 'Comercial' | 'Otro';
  tax_scheme: TaxScheme;
  admin_percentage: number;
  contingency_percentage: number;
  utility_percentage: number;
  vat_percentage: number;
  seller_commission_percentage: number;
  chapters: BudgetChapter[];
  created_at: string;
  is_custom?: boolean;
}

export const INITIAL_BUDGET_TEMPLATES: BudgetTemplate[] = [
  {
    id: 'tpl_bano_01',
    name: 'Remodelación Integral de Baño (4-6 m²)',
    description: 'Demolición completa, adecuación hidrosanitaria, impermeabilización acrílica, enchape cerámico e instalación de aparatos.',
    project_type: 'Baño',
    tax_scheme: 'aiu',
    admin_percentage: 10,
    contingency_percentage: 5,
    utility_percentage: 5,
    vat_percentage: 19,
    seller_commission_percentage: 3,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    is_custom: false,
    chapters: [
      {
        id: 'tpl_ch_b1',
        order_index: 1,
        name: '01. Demoliciones y Desmontes',
        items: [
          {
            id: 'tpl_it_b1',
            chapter_id: 'tpl_ch_b1',
            description: 'Desmonte cuidadoso de combo sanitario y grifería existente',
            category: 'labor',
            unit: 'un',
            quantity: 2,
            unit_cost_internal: 45000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_b2',
            chapter_id: 'tpl_ch_b1',
            description: 'Demolición de enchape muro y piso con cargue de escombros',
            category: 'labor',
            unit: 'm²',
            quantity: 22,
            unit_cost_internal: 18000,
            margin_percentage: 25,
          },
        ],
      },
      {
        id: 'tpl_ch_b2',
        order_index: 2,
        name: '02. Red Hidrosanitaria e Impermeabilización',
        items: [
          {
            id: 'tpl_it_b3',
            chapter_id: 'tpl_ch_b2',
            description: 'Adecuación puntos de agua fría y caliente en tubería CPVC',
            category: 'subcontract',
            unit: 'pto',
            quantity: 3,
            unit_cost_internal: 95000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_b4',
            chapter_id: 'tpl_ch_b2',
            description: 'Impermeabilización acrílica base cemento en zona de ducha (3 manos)',
            category: 'material',
            unit: 'm²',
            quantity: 8,
            unit_cost_internal: 38000,
            margin_percentage: 30,
          },
        ],
      },
      {
        id: 'tpl_ch_b3',
        order_index: 3,
        name: '03. Enchapes y Acabados',
        items: [
          {
            id: 'tpl_it_b5',
            chapter_id: 'tpl_ch_b3',
            description: 'Instalación de cerámica para muros Corona 30x60cm',
            category: 'labor',
            unit: 'm²',
            quantity: 18,
            unit_cost_internal: 32000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_b6',
            chapter_id: 'tpl_ch_b3',
            description: 'Piso antideslizante para baño con pegacor flexible y boquilla',
            category: 'material',
            unit: 'm²',
            quantity: 5,
            unit_cost_internal: 48000,
            margin_percentage: 25,
          },
        ],
      },
      {
        id: 'tpl_ch_b4',
        order_index: 4,
        name: '04. Aparatos y Mobiliario',
        items: [
          {
            id: 'tpl_it_b7',
            chapter_id: 'tpl_ch_b4',
            description: 'Instalación sanitario ecológico de dos piezas',
            category: 'labor',
            unit: 'un',
            quantity: 1,
            unit_cost_internal: 65000,
            margin_percentage: 20,
          },
          {
            id: 'tpl_it_b8',
            chapter_id: 'tpl_ch_b4',
            description: 'Mueble lavamanos suspendido en melamina RH resistente a humedad',
            category: 'material',
            unit: 'un',
            quantity: 1,
            unit_cost_internal: 420000,
            margin_percentage: 25,
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_cocina_01',
    name: 'Remodelación Cocina Integral Moderna',
    description: 'Desmonte, adecuaciones técnicas, mueble melamínico RH, mesón en granito San Gabriel y salpicadero porcelánico.',
    project_type: 'Cocina',
    tax_scheme: 'aiu',
    admin_percentage: 10,
    contingency_percentage: 5,
    utility_percentage: 5,
    vat_percentage: 19,
    seller_commission_percentage: 3,
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    is_custom: false,
    chapters: [
      {
        id: 'tpl_ch_c1',
        order_index: 1,
        name: '01. Desmontes y Adecuaciones Técnicas',
        items: [
          {
            id: 'tpl_it_c1',
            chapter_id: 'tpl_ch_c1',
            description: 'Desmonte de cocina existente y retiro de red de gas',
            category: 'labor',
            unit: 'glb',
            quantity: 1,
            unit_cost_internal: 180000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_c2',
            chapter_id: 'tpl_ch_c1',
            description: 'Salidas eléctricas tomacorrientes 110V grado cocina GFCI',
            category: 'subcontract',
            unit: 'pto',
            quantity: 4,
            unit_cost_internal: 85000,
            margin_percentage: 25,
          },
        ],
      },
      {
        id: 'tpl_ch_c2',
        order_index: 2,
        name: '02. Muebles y Carpintería Melamínica RH',
        items: [
          {
            id: 'tpl_it_c3',
            chapter_id: 'tpl_ch_c2',
            description: 'Mueble bajo en melamina RH 15mm con rieles cierre lento',
            category: 'material',
            unit: 'ml',
            quantity: 3,
            unit_cost_internal: 550000,
            margin_percentage: 28,
          },
          {
            id: 'tpl_it_c4',
            chapter_id: 'tpl_ch_c2',
            description: 'Mueble superior alto con espacio para campana extractora',
            category: 'material',
            unit: 'ml',
            quantity: 3,
            unit_cost_internal: 480000,
            margin_percentage: 28,
          },
        ],
      },
      {
        id: 'tpl_ch_c3',
        order_index: 3,
        name: '03. Mesón y Acabados de Salpicadero',
        items: [
          {
            id: 'tpl_it_c5',
            chapter_id: 'tpl_ch_c3',
            description: 'Mesón en Granito Natural Negro San Gabriel con poceta en acero inox',
            category: 'subcontract',
            unit: 'ml',
            quantity: 3,
            unit_cost_internal: 680000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_c6',
            chapter_id: 'tpl_ch_c3',
            description: 'Enchape de salpicadero en cerámica tipo metro subway',
            category: 'labor',
            unit: 'm²',
            quantity: 6,
            unit_cost_internal: 38000,
            margin_percentage: 25,
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_pintura_01',
    name: 'Pintura General y Cielos Rasos en Drywall',
    description: 'Estructura e instalación de placas drywall 1/2 pulgada, cinta, masillado y pintura vinilo tipo 1 blanco superlavable.',
    project_type: 'Pintura',
    tax_scheme: 'iva',
    admin_percentage: 0,
    contingency_percentage: 0,
    utility_percentage: 0,
    vat_percentage: 19,
    seller_commission_percentage: 2,
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    is_custom: false,
    chapters: [
      {
        id: 'tpl_ch_p1',
        order_index: 1,
        name: '01. Cielos Rasos en Drywall',
        items: [
          {
            id: 'tpl_it_p1',
            chapter_id: 'tpl_ch_p1',
            description: 'Suministro e instalación de cielo raso en Drywall 1/2" con perfilería omega',
            category: 'material',
            unit: 'm²',
            quantity: 50,
            unit_cost_internal: 45000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_p2',
            chapter_id: 'tpl_ch_p1',
            description: 'Tratamiento de juntas con cinta de papel y masilla drywall (3 manos)',
            category: 'labor',
            unit: 'm²',
            quantity: 50,
            unit_cost_internal: 16000,
            margin_percentage: 25,
          },
        ],
      },
      {
        id: 'tpl_ch_p2',
        order_index: 2,
        name: '02. Pintura y Acabados de Muros Interiores',
        items: [
          {
            id: 'tpl_it_p3',
            chapter_id: 'tpl_ch_p2',
            description: 'Pintura Vinilo Tipo 1 Blanco Superlavable (2 manos en muros y cielos)',
            category: 'labor',
            unit: 'm²',
            quantity: 140,
            unit_cost_internal: 12000,
            margin_percentage: 25,
          },
          {
            id: 'tpl_it_p4',
            chapter_id: 'tpl_ch_p2',
            description: 'Pintura Vinilo Pintuco Tipo 1 Blanco (cuñete 5 galones)',
            category: 'material',
            unit: 'gl',
            quantity: 6,
            unit_cost_internal: 68000,
            margin_percentage: 20,
          },
        ],
      },
    ],
  },
];

interface BudgetState {
  budgets: Budget[];
  templates: BudgetTemplate[];
  loading: boolean;
  fetchBudgets: () => Promise<void>;
  addBudget: (budget: Omit<Budget, 'id' | 'created_at'>) => Budget;
  updateBudget: (id: string, updates: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;
  addItemToChapter: (
    budgetId: string,
    chapterId: string,
    item: Omit<BudgetItem, 'id' | 'chapter_id'>
  ) => void;
  updateItem: (
    budgetId: string,
    chapterId: string,
    itemId: string,
    updates: Partial<BudgetItem>
  ) => void;
  setGlobalMargin: (budgetId: string, marginPercentage: number) => void;
  removeItem: (budgetId: string, chapterId: string, itemId: string) => void;
  addChapterToBudget: (budgetId: string, name: string) => void;
  renameChapter: (budgetId: string, chapterId: string, name: string) => void;
  moveChapter: (budgetId: string, chapterId: string, direction: 'up' | 'down') => void;
  removeChapterFromBudget: (budgetId: string, chapterId: string) => void;
  moveItem: (
    budgetId: string,
    chapterId: string,
    itemId: string,
    direction: 'up' | 'down'
  ) => void;
  signBudget: (budgetId: string, signature: BudgetSignature) => void;
  getBudgetTotals: (budgetId: string) => ReturnType<typeof calcTax> | null;

  // Gestión de Plantillas
  addTemplate: (template: Omit<BudgetTemplate, 'id' | 'created_at'>) => BudgetTemplate;
  updateTemplate: (id: string, updates: Partial<BudgetTemplate>) => void;
  deleteTemplate: (id: string) => void;
  getTemplateTotals: (templateId: string) => ReturnType<typeof calcTax> | null;
  createBudgetFromTemplate: (params: {
    templateId?: string;
    clientName: string;
    title: string;
    leadId?: string;
    taxScheme?: TaxScheme;
    sellerName?: string;
  }) => Budget;
  createTemplateFromBudget: (
    budgetId: string,
    templateName: string,
    description?: string,
    projectType?: BudgetTemplate['project_type']
  ) => BudgetTemplate;

  resetBudgets: () => void;
}

const LOCKED_MESSAGE = 'El presupuesto está aprobado y firmado; los cambios requieren una orden de cambio';

/** RN-004: aprobado/congelado = inmutable. */
export const isBudgetLocked = (b?: { status?: string } | null) => b?.status === 'approved' || b?.status === 'frozen';

/** true (y avisa) si el presupuesto está bloqueado; las plantillas nunca lo están. */
function blockedBudget(get: () => BudgetState, id: string): boolean {
  if (!isBudgetLocked(get().budgets.find((b) => b.id === id))) return false;
  notify(LOCKED_MESSAGE, 'warning');
  return true;
}

const pendingCreates = new Map<string, Promise<unknown>>();

function moveInArray<T>(list: T[], index: number, direction: 'up' | 'down'): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || targetIndex < 0 || targetIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

function mapBudgetOrTemplateChapters(
  set: (fn: (state: BudgetState) => Partial<BudgetState>) => void,
  get: () => BudgetState,
  budgetId: string,
  updater: (chapters: BudgetChapter[]) => BudgetChapter[]
) {
  const isTemplate = get().templates.some((t) => t.id === budgetId);
  set((state) => {
    if (isTemplate) {
      return {
        templates: state.templates.map((t) =>
          t.id === budgetId ? { ...t, chapters: updater(t.chapters) } : t
        ),
      };
    }
    return {
      budgets: state.budgets.map((b) =>
        b.id === budgetId
          ? { ...b, chapters: updater(b.chapters), updated_at: new Date().toISOString() }
          : b
      ),
    };
  });
  if (!isTemplate) {
    void syncUpdatedBudget(get, budgetId);
  }
}

async function syncUpdatedBudget(get: () => BudgetState, budgetId: string) {
  if (!UUID_REGEX.test(budgetId)) return;
  const pending = pendingCreates.get(budgetId);
  if (pending) await pending;
  const budget = get().budgets.find((b) => b.id === budgetId);
  if (!budget) return;
  try {
    await budgetApi.updateBudget(budgetId, budget);
  } catch (err) {
    console.warn('Error sincronizando presupuesto con el backend:', err);
  }
}

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      budgets: [],
      templates: INITIAL_BUDGET_TEMPLATES,
      loading: false,

      fetchBudgets: async () => {
        set({ loading: true });
        try {
          const res = await budgetApi.listBudgets();
          set({ budgets: res.data || [], loading: false });
        } catch (err) {
          console.warn('No se pudieron cargar los presupuestos desde el backend:', err);
          set({ loading: false });
        }
      },

      addBudget: (data) => {
        const newBudget: Budget = {
          ...data,
          id: generateUuidV4(),
          created_at: new Date().toISOString(),
        };
        set((state) => ({ budgets: [newBudget, ...state.budgets] }));
        const createReq = budgetApi
          .createBudget(newBudget)
          .catch((err) => {
            console.warn('Error creando presupuesto en el backend:', err);
          })
          .finally(() => {
            pendingCreates.delete(newBudget.id);
          });
        pendingCreates.set(newBudget.id, createReq);
        return newBudget;
      },

      updateBudget: (id, updates) => {
        if (blockedBudget(get, id)) return;
        const isTemplate = get().templates.some((t) => t.id === id);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      name: updates.title || t.name,
                      tax_scheme: updates.tax_scheme || t.tax_scheme,
                      admin_percentage: updates.admin_percentage ?? t.admin_percentage,
                      contingency_percentage: updates.contingency_percentage ?? t.contingency_percentage,
                      utility_percentage: updates.utility_percentage ?? t.utility_percentage,
                      vat_percentage: updates.vat_percentage ?? t.vat_percentage,
                      seller_commission_percentage: updates.seller_commission_percentage ?? t.seller_commission_percentage,
                      chapters: updates.chapters || t.chapters,
                    }
                  : t
              ),
            };
          }

          return {
            budgets: state.budgets.map((b) =>
              b.id === id ? { ...b, ...updates, updated_at: new Date().toISOString() } : b
            ),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, id);
        }
      },

      deleteBudget: (id) => {
        if (blockedBudget(get, id)) return;
        set((state) => ({
          budgets: state.budgets.filter((b) => b.id !== id),
        }));
        if (UUID_REGEX.test(id)) {
          const pending = pendingCreates.get(id);
          void (pending ? pending : Promise.resolve())
            .then(() => budgetApi.deleteBudget(id))
            .catch((err) => {
              console.warn('Error eliminando presupuesto en el backend:', err);
            });
        }
      },

      addItemToChapter: (budgetId, chapterId, itemData) => {
        if (blockedBudget(get, budgetId)) return;
        const isTemplate = get().templates.some((t) => t.id === budgetId);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                return {
                  ...t,
                  chapters: t.chapters.map((ch) => {
                    if (ch.id !== chapterId) return ch;
                    return {
                      ...ch,
                      items: [
                        ...ch.items,
                        {
                          ...itemData,
                          id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                          chapter_id: chapterId,
                        },
                      ],
                    };
                  }),
                };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              return {
                ...b,
                chapters: b.chapters.map((ch) => {
                  if (ch.id !== chapterId) return ch;
                  return {
                    ...ch,
                    items: [
                      ...ch.items,
                      {
                        ...itemData,
                        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                        chapter_id: chapterId,
                      },
                    ],
                  };
                }),
                updated_at: new Date().toISOString(),
              };
            }),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, budgetId);
        }
      },

      updateItem: (budgetId, chapterId, itemId, updates) => {
        if (blockedBudget(get, budgetId)) return;
        const isTemplate = get().templates.some((t) => t.id === budgetId);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                return {
                  ...t,
                  chapters: t.chapters.map((ch) => {
                    if (ch.id !== chapterId) return ch;
                    return {
                      ...ch,
                      items: ch.items.map((it) =>
                        it.id === itemId ? { ...it, ...updates } : it
                      ),
                    };
                  }),
                };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              return {
                ...b,
                chapters: b.chapters.map((ch) => {
                  if (ch.id !== chapterId) return ch;
                  return {
                    ...ch,
                    items: ch.items.map((it) =>
                      it.id === itemId ? { ...it, ...updates } : it
                    ),
                  };
                }),
                updated_at: new Date().toISOString(),
              };
            }),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, budgetId);
        }
      },

      setGlobalMargin: (budgetId, marginPercentage) => {
        if (blockedBudget(get, budgetId)) return;
        const isTemplate = get().templates.some((t) => t.id === budgetId);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                return {
                  ...t,
                  chapters: t.chapters.map((ch) => ({
                    ...ch,
                    items: ch.items.map((it) => ({
                      ...it,
                      margin_percentage: marginPercentage,
                    })),
                  })),
                };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              return {
                ...b,
                chapters: b.chapters.map((ch) => ({
                  ...ch,
                  items: ch.items.map((it) => ({
                    ...it,
                    margin_percentage: marginPercentage,
                  })),
                })),
                updated_at: new Date().toISOString(),
              };
            }),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, budgetId);
        }
      },

      removeItem: (budgetId, chapterId, itemId) => {
        if (blockedBudget(get, budgetId)) return;
        const isTemplate = get().templates.some((t) => t.id === budgetId);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                return {
                  ...t,
                  chapters: t.chapters.map((ch) => {
                    if (ch.id !== chapterId) return ch;
                    return {
                      ...ch,
                      items: ch.items.filter((it) => it.id !== itemId),
                    };
                  }),
                };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              return {
                ...b,
                chapters: b.chapters.map((ch) => {
                  if (ch.id !== chapterId) return ch;
                  return {
                    ...ch,
                    items: ch.items.filter((it) => it.id !== itemId),
                  };
                }),
                updated_at: new Date().toISOString(),
              };
            }),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, budgetId);
        }
      },

      addChapterToBudget: (budgetId, name) => {
        if (blockedBudget(get, budgetId)) return;
        const isTemplate = get().templates.some((t) => t.id === budgetId);
        set((state) => {
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                const newChapter: BudgetChapter = {
                  id: `tpl_ch_${Date.now()}`,
                  order_index: t.chapters.length + 1,
                  name: name.trim(),
                  items: [],
                };
                return { ...t, chapters: [...t.chapters, newChapter] };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              const newChapter: BudgetChapter = {
                id: `ch_${Date.now()}`,
                order_index: b.chapters.length + 1,
                name: name.trim(),
                items: [],
              };
              return {
                ...b,
                chapters: [...b.chapters, newChapter],
                updated_at: new Date().toISOString(),
              };
            }),
          };
        });
        if (!isTemplate) {
          void syncUpdatedBudget(get, budgetId);
        }
      },

      removeChapterFromBudget: (budgetId, chapterId) => {
        if (blockedBudget(get, budgetId)) return;
        mapBudgetOrTemplateChapters(set, get, budgetId, (chapters) =>
          chapters
            .filter((ch) => ch.id !== chapterId)
            .map((ch, idx) => ({ ...ch, order_index: idx + 1 }))
        );
      },

      renameChapter: (budgetId, chapterId, name) => {
        if (blockedBudget(get, budgetId)) return;
        const clean = name.trim();
        if (!clean) return;
        mapBudgetOrTemplateChapters(set, get, budgetId, (chapters) =>
          chapters.map((ch) => (ch.id === chapterId ? { ...ch, name: clean } : ch))
        );
      },

      moveChapter: (budgetId, chapterId, direction) => {
        if (blockedBudget(get, budgetId)) return;
        mapBudgetOrTemplateChapters(set, get, budgetId, (chapters) => {
          const idx = chapters.findIndex((ch) => ch.id === chapterId);
          return moveInArray(chapters, idx, direction).map((ch, i) => ({
            ...ch,
            order_index: i + 1,
          }));
        });
      },

      moveItem: (budgetId, chapterId, itemId, direction) => {
        if (blockedBudget(get, budgetId)) return;
        mapBudgetOrTemplateChapters(set, get, budgetId, (chapters) =>
          chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            const idx = ch.items.findIndex((it) => it.id === itemId);
            return { ...ch, items: moveInArray(ch.items, idx, direction) };
          })
        );
      },

      signBudget: (budgetId, signature) => {
        set((state) => ({
          budgets: state.budgets.map((b) =>
            b.id === budgetId
              ? {
                  ...b,
                  status: 'approved',
                  signature,
                  updated_at: new Date().toISOString(),
                }
              : b
          ),
        }));
        void syncUpdatedBudget(get, budgetId);
      },

      getBudgetTotals: (budgetId) => {
        const budget = get().budgets.find((b) => b.id === budgetId);
        if (!budget) {
          // Probar si el id es de una plantilla
          const tpl = get().templates.find((t) => t.id === budgetId);
          if (!tpl) return null;
          const allItems = tpl.chapters.flatMap((ch) => ch.items);
          const { directCost, saleTotal } = calcTotals(allItems);
          return calcTax({
            taxScheme: tpl.tax_scheme,
            directCost,
            saleSubtotal: saleTotal,
            adminPercentage: tpl.admin_percentage,
            contingencyPercentage: tpl.contingency_percentage,
            utilityPercentage: tpl.utility_percentage,
            vatPercentage: tpl.vat_percentage,
            commissionPercentage: tpl.seller_commission_percentage,
          });
        }

        const allItems = budget.chapters.flatMap((ch) => ch.items);
        const { directCost, saleTotal } = calcTotals(allItems);
        return calcTax({
          taxScheme: budget.tax_scheme,
          directCost,
          saleSubtotal: saleTotal,
          adminPercentage: budget.admin_percentage,
          contingencyPercentage: budget.contingency_percentage,
          utilityPercentage: budget.utility_percentage,
          vatPercentage: budget.vat_percentage,
          commissionPercentage: budget.seller_commission_percentage,
        });
      },

      // Métodos de Plantillas
      addTemplate: (data) => {
        const newTemplate: BudgetTemplate = {
          ...data,
          id: `tpl_${Date.now()}`,
          created_at: new Date().toISOString(),
          is_custom: true,
        };
        set((state) => ({ templates: [newTemplate, ...state.templates] }));
        return newTemplate;
      },

      updateTemplate: (id, updates) =>
        set((state) => ({
          templates: state.templates.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        })),

      deleteTemplate: (id) =>
        set((state) => ({
          templates: state.templates.filter((t) => t.id !== id),
        })),

      getTemplateTotals: (templateId) => {
        const tpl = get().templates.find((t) => t.id === templateId);
        if (!tpl) return null;
        const allItems = tpl.chapters.flatMap((ch) => ch.items);
        const { directCost, saleTotal } = calcTotals(allItems);
        return calcTax({
          taxScheme: tpl.tax_scheme,
          directCost,
          saleSubtotal: saleTotal,
          adminPercentage: tpl.admin_percentage,
          contingencyPercentage: tpl.contingency_percentage,
          utilityPercentage: tpl.utility_percentage,
          vatPercentage: tpl.vat_percentage,
          commissionPercentage: tpl.seller_commission_percentage,
        });
      },

      createBudgetFromTemplate: ({ templateId, clientName, title, leadId, taxScheme = 'aiu', sellerName }) => {
        let chapters: BudgetChapter[] = [];
        let chosenTaxScheme: TaxScheme = taxScheme;
        let adminP = 10;
        let contP = 5;
        let utilP = 5;
        let vatP = 19;
        let commP = 3;

        if (templateId) {
          const tpl = get().templates.find((t) => t.id === templateId);
          if (tpl) {
            chosenTaxScheme = tpl.tax_scheme;
            adminP = tpl.admin_percentage;
            contP = tpl.contingency_percentage;
            utilP = tpl.utility_percentage;
            vatP = tpl.vat_percentage;
            commP = tpl.seller_commission_percentage;

            // Clonar capítulos y partidas con identificadores nuevos
            chapters = tpl.chapters.map((ch, chIdx) => {
              const newChapterId = `ch_${Date.now()}_${chIdx}`;
              return {
                id: newChapterId,
                order_index: ch.order_index,
                name: ch.name,
                items: ch.items.map((it, itIdx) => ({
                  ...it,
                  id: `it_${Date.now()}_${chIdx}_${itIdx}`,
                  chapter_id: newChapterId,
                })),
              };
            });
          }
        }

        // Si es presupuesto en blanco, crear capítulos base vacíos
        if (chapters.length === 0) {
          chapters = [
            {
              id: `ch_${Date.now()}_1`,
              order_index: 1,
              name: '01. Obras Preliminares y Demoliciones',
              items: [],
            },
            {
              id: `ch_${Date.now()}_2`,
              order_index: 2,
              name: '02. Mampostería y Adecuaciones Técnicas',
              items: [],
            },
            {
              id: `ch_${Date.now()}_3`,
              order_index: 3,
              name: '03. Acabados y Enchapes',
              items: [],
            },
          ];
        }

        return get().addBudget({
          lead_id: leadId,
          client_name: clientName.trim(),
          title: title.trim(),
          version: 1,
          status: 'draft',
          tax_scheme: chosenTaxScheme,
          admin_percentage: adminP,
          contingency_percentage: contP,
          utility_percentage: utilP,
          vat_percentage: vatP,
          seller_commission_percentage: commP,
          seller_name: sellerName?.trim() || undefined,
          chapters,
        });
      },

      createTemplateFromBudget: (budgetId, templateName, description = '', projectType = 'Remodelación Total') => {
        const budget = get().budgets.find((b) => b.id === budgetId);
        if (!budget) {
          throw new Error('Presupuesto de origen no encontrado');
        }

        // Clonar capítulos y partidas
        const clonedChapters = budget.chapters.map((ch, chIdx) => {
          const newChId = `tpl_ch_${Date.now()}_${chIdx}`;
          return {
            id: newChId,
            order_index: ch.order_index,
            name: ch.name,
            items: ch.items.map((it, itIdx) => ({
              ...it,
              id: `tpl_it_${Date.now()}_${chIdx}_${itIdx}`,
              chapter_id: newChId,
            })),
          };
        });

        const newTemplate: BudgetTemplate = {
          id: `tpl_${Date.now()}`,
          name: templateName.trim(),
          description: description.trim() || `Plantilla generada desde el presupuesto "${budget.title}"`,
          project_type: projectType,
          tax_scheme: budget.tax_scheme,
          admin_percentage: budget.admin_percentage,
          contingency_percentage: budget.contingency_percentage,
          utility_percentage: budget.utility_percentage,
          vat_percentage: budget.vat_percentage,
          seller_commission_percentage: budget.seller_commission_percentage,
          chapters: clonedChapters,
          created_at: new Date().toISOString(),
          is_custom: true,
        };

        set((state) => ({ templates: [newTemplate, ...state.templates] }));
        return newTemplate;
      },

      resetBudgets: () =>
        set({
          budgets: [],
          templates: INITIAL_BUDGET_TEMPLATES,
          loading: false,
        }),
    }),
    {
      name: 'obraflow_budget_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
