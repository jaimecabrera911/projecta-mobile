// src/stores/catalog-store.ts
// Catálogo maestro de insumos y actividades de ObraFlow.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CatalogCategory = 'material' | 'labor' | 'subcontract' | 'equipment';

export interface CatalogItem {
  id: string;
  code?: string;
  name: string;
  category: CatalogCategory;
  unit: string;
  unit_cost: number;
  suggested_supplier?: string;
  notes?: string;
  created_at: string;
}

export const INITIAL_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'cat_01',
    code: 'M-01',
    name: 'Cemento Gris Argos Tipo UG (bulto 50kg)',
    category: 'material',
    unit: 'un',
    unit_cost: 34500,
    suggested_supplier: 'Construrama / Homecenter',
    notes: 'Cemento estructural para mampostería, pañete y morteros de pega',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_02',
    code: 'M-02',
    name: 'Arena de revoque lavada',
    category: 'material',
    unit: 'm³',
    unit_cost: 85000,
    suggested_supplier: 'Cantera Río Claro',
    notes: 'Arena fina de peña lavada libre de materia orgánica',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_03',
    code: 'M-03',
    name: 'Ladrillo tolete común 6x12x24cm',
    category: 'material',
    unit: 'un',
    unit_cost: 1450,
    suggested_supplier: 'Ladrillera Santafé',
    notes: 'Para mampostería no estructural y divisiones',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_04',
    code: 'M-04',
    name: 'Placa Drywall Yeso Gyplac 1/2 pulgada (1.22x2.44m)',
    category: 'material',
    unit: 'un',
    unit_cost: 48900,
    suggested_supplier: 'Drywall SAS',
    notes: 'Placa estándar para cielo rasos y muros',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_05',
    code: 'M-05',
    name: 'Pintura Vinilo Tipo 1 Blanco Superlavable (cuñete 5 gal)',
    category: 'material',
    unit: 'gl',
    unit_cost: 68000,
    suggested_supplier: 'Pintuco / Corona',
    notes: 'Máximo cubrimiento en muros interiores',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_06',
    code: 'M-06',
    name: 'Cerámica Corona 30x60cm piso/pared',
    category: 'material',
    unit: 'm²',
    unit_cost: 46500,
    suggested_supplier: 'Almacenes Corona',
    notes: 'Enchape para pisos y muros de baño y cocina',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_07',
    code: 'MO-01',
    name: 'Oficial de Obra / Enchapador (Jornal 8h)',
    category: 'labor',
    unit: 'dia',
    unit_cost: 95000,
    suggested_supplier: 'Cuadrilla Directa',
    notes: 'Incluye dotación básica y herramientas de mano',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_08',
    code: 'MO-02',
    name: 'Ayudante Práctico de Construcción (Jornal 8h)',
    category: 'labor',
    unit: 'dia',
    unit_cost: 65000,
    suggested_supplier: 'Cuadrilla Directa',
    notes: 'Acarreo de materiales, cargue de escombros y limpieza',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_09',
    code: 'EQ-01',
    name: 'Alquiler Trompo Mezclador 1 bulto con operador',
    category: 'equipment',
    unit: 'dia',
    unit_cost: 120000,
    suggested_supplier: 'Equipos & Andamios',
    notes: 'Combustible y transporte incluidos',
    created_at: new Date().toISOString(),
  },
  {
    id: 'cat_10',
    code: 'SC-01',
    name: 'Instalación de Red Hidrosanitaria Completa',
    category: 'subcontract',
    unit: 'glb',
    unit_cost: 850000,
    suggested_supplier: 'Plomería Técnica Especializada',
    notes: 'Tubería PVC presión y sanitaria con pruebas hidrostáticas',
    created_at: new Date().toISOString(),
  },
];

interface CatalogState {
  items: CatalogItem[];
  addItem: (item: Omit<CatalogItem, 'id' | 'created_at'>) => void;
  updateItem: (id: string, updates: Partial<CatalogItem>) => void;
  deleteItem: (id: string) => void;
  resetCatalog: () => void;
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set) => ({
      items: INITIAL_CATALOG_ITEMS,
      addItem: (item) =>
        set((state) => ({
          items: [
            ...state.items,
            {
              ...item,
              id: `cat_${Date.now()}`,
              created_at: new Date().toISOString(),
            },
          ],
        })),
      updateItem: (id, updates) =>
        set((state) => ({
          items: state.items.map((it) => (it.id === id ? { ...it, ...updates } : it)),
        })),
      deleteItem: (id) =>
        set((state) => ({
          items: state.items.filter((it) => it.id !== id),
        })),
      resetCatalog: () => set({ items: INITIAL_CATALOG_ITEMS }),
    }),
    {
      name: 'obraflow_catalog_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
