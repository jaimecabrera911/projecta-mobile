// src/stores/budget-store.ts
// Constructor de Presupuestos de ObraFlow: capítulos, partidas, esquema IVA / AIU, plantillas y firma.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { calcTotals, calcTax, type TaxScheme } from '@/lib/budget-math';

export type BudgetCategory = 'material' | 'labor' | 'subcontract' | 'equipment';
export type BudgetStatus = 'draft' | 'sent' | 'approved' | 'frozen';

export interface BudgetSignature {
  signer_name: string;
  signer_id_number: string;
  signature_png_base64: string;
  signed_at: string;
  terms_accepted: boolean;
}

export interface BudgetItem {
  id: string;
  chapter_id: string;
  catalog_item_id?: string;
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

export const INITIAL_BUDGET: Budget = {
  id: 'bdg_chico_01',
  lead_id: 'lead_01',
  client_name: 'Arq. Mariana Silva',
  title: 'Remodelación Integral Apto 502 Chicó',
  version: 1,
  status: 'approved',
  tax_scheme: 'aiu',
  admin_percentage: 10,
  contingency_percentage: 5,
  utility_percentage: 5,
  vat_percentage: 19,
  seller_commission_percentage: 3,
  seller_name: 'Carlos Mendoza',
  created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  chapters: [
    {
      id: 'ch_01',
      order_index: 1,
      name: '01. Demoliciones y Retiro de Escombros',
      items: [
        {
          id: 'item_01',
          chapter_id: 'ch_01',
          description: 'Demolición de muros en mampostería e=0.10m',
          category: 'labor',
          unit: 'm²',
          quantity: 24,
          unit_cost_internal: 18000,
          margin_percentage: 25,
        },
        {
          id: 'item_02',
          chapter_id: 'ch_01',
          description: 'Acarreo y retiro de escombros en volqueta',
          category: 'equipment',
          unit: 'viaje',
          quantity: 2,
          unit_cost_internal: 280000,
          margin_percentage: 20,
        },
      ],
    },
    {
      id: 'ch_02',
      order_index: 2,
      name: '02. Mampostería y Cielos Rasos',
      items: [
        {
          id: 'item_03',
          chapter_id: 'ch_02',
          description: 'Cielo raso suspendido en Drywall 1/2 pulgada',
          category: 'material',
          unit: 'm²',
          quantity: 45,
          unit_cost_internal: 42000,
          margin_percentage: 25,
        },
        {
          id: 'item_04',
          chapter_id: 'ch_02',
          description: 'Mano de obra instalación drywall y masillado',
          category: 'labor',
          unit: 'm²',
          quantity: 45,
          unit_cost_internal: 22000,
          margin_percentage: 30,
        },
      ],
    },
    {
      id: 'ch_03',
      order_index: 3,
      name: '03. Acabados y Enchapes',
      items: [
        {
          id: 'item_05',
          chapter_id: 'ch_03',
          description: 'Pintura Vinilo Tipo 1 Blanco dos manos',
          category: 'material',
          unit: 'm²',
          quantity: 110,
          unit_cost_internal: 12500,
          margin_percentage: 25,
        },
        {
          id: 'item_06',
          chapter_id: 'ch_03',
          description: 'Instalación de piso porcelanato 60x60cm con pegacor',
          category: 'labor',
          unit: 'm²',
          quantity: 35,
          unit_cost_internal: 32000,
          margin_percentage: 25,
        },
      ],
    },
  ],
};

interface BudgetState {
  budgets: Budget[];
  templates: BudgetTemplate[];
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
  removeChapterFromBudget: (budgetId: string, chapterId: string) => void;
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
  }) => Budget;
  createTemplateFromBudget: (
    budgetId: string,
    templateName: string,
    description?: string,
    projectType?: BudgetTemplate['project_type']
  ) => BudgetTemplate;

  resetBudgets: () => void;
}

export const useBudgetStore = create<BudgetState>()(
  persist(
    (set, get) => ({
      budgets: [INITIAL_BUDGET],
      templates: INITIAL_BUDGET_TEMPLATES,

      addBudget: (data) => {
        const newBudget: Budget = {
          ...data,
          id: `bdg_${Date.now()}`,
          created_at: new Date().toISOString(),
        };
        set((state) => ({ budgets: [newBudget, ...state.budgets] }));
        return newBudget;
      },

      updateBudget: (id, updates) =>
        set((state) => {
          // Si el ID pertenece a una plantilla
          const isTemplate = state.templates.some((t) => t.id === id);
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
        }),

      deleteBudget: (id) =>
        set((state) => ({
          budgets: state.budgets.filter((b) => b.id !== id),
        })),

      addItemToChapter: (budgetId, chapterId, itemData) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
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
              };
            }),
          };
        }),

      updateItem: (budgetId, chapterId, itemId, updates) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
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
              };
            }),
          };
        }),

      setGlobalMargin: (budgetId, marginPercentage) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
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
              };
            }),
          };
        }),

      removeItem: (budgetId, chapterId, itemId) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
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
              };
            }),
          };
        }),

      addChapterToBudget: (budgetId, name) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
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
              return { ...b, chapters: [...b.chapters, newChapter] };
            }),
          };
        }),

      removeChapterFromBudget: (budgetId, chapterId) =>
        set((state) => {
          const isTemplate = state.templates.some((t) => t.id === budgetId);
          if (isTemplate) {
            return {
              templates: state.templates.map((t) => {
                if (t.id !== budgetId) return t;
                return {
                  ...t,
                  chapters: t.chapters.filter((ch) => ch.id !== chapterId),
                };
              }),
            };
          }

          return {
            budgets: state.budgets.map((b) => {
              if (b.id !== budgetId) return b;
              return {
                ...b,
                chapters: b.chapters.filter((ch) => ch.id !== chapterId),
              };
            }),
          };
        }),

      signBudget: (budgetId, signature) =>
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
        })),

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

      createBudgetFromTemplate: ({ templateId, clientName, title, leadId, taxScheme = 'aiu' }) => {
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

        const newBudget: Budget = {
          id: `bdg_${Date.now()}`,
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
          seller_name: 'Carlos Mendoza',
          chapters,
          created_at: new Date().toISOString(),
        };

        set((state) => ({ budgets: [newBudget, ...state.budgets] }));
        return newBudget;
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
          budgets: [INITIAL_BUDGET],
          templates: INITIAL_BUDGET_TEMPLATES,
        }),
    }),
    {
      name: 'obraflow_budget_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
