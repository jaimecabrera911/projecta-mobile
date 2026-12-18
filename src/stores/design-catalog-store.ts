// src/stores/design-catalog-store.ts
// Catálogo maestro de presets generales de especificaciones técnicas:
// Tableros, Cubiertas, Herrajes de cierre suave, Electrodomésticos, Aparatos de baño y Acabados.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { designCatalogApi } from '@/lib/design-catalog-api';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';

export interface CatalogMaterialPreset {
  id: string;
  category: 'board' | 'countertop' | 'hardware' | 'appliance' | 'fixture' | 'floor_wall';
  categoryLabel: string;
  name: string;
  brand: string;
  reference: string;
  colorFinish: string;
  thicknessMm?: number;
  sampleColorHex?: string;
  estimatedPrice?: number;
  description: string;
}

export type CatalogCategory = CatalogMaterialPreset['category'];

export const CATALOG_CATEGORIES: { id: CatalogCategory; label: string }[] = [
  { id: 'board', label: 'Tableros / Estructura' },
  { id: 'countertop', label: 'Cubiertas y Mesones' },
  { id: 'hardware', label: 'Herrajes & Mecanismos' },
  { id: 'appliance', label: 'Electrodomésticos' },
  { id: 'fixture', label: 'Aparatos de Baño' },
  { id: 'floor_wall', label: 'Pisos y Muros' },
];

export const CATALOG_CATEGORY_LABELS: Record<CatalogCategory, string> = {
  board: 'Tableros / Estructura',
  countertop: 'Cubiertas y Mesones',
  hardware: 'Herrajes & Mecanismos',
  appliance: 'Electrodomésticos',
  fixture: 'Aparatos de Baño',
  floor_wall: 'Pisos y Muros',
};

const DEFAULT_PRESETS: CatalogMaterialPreset[] = [
  // 1. Tableros y Maderas
  {
    id: 'mat_board_01',
    category: 'board',
    categoryLabel: 'Tableros / Estructura',
    name: 'Melamina RH 15mm',
    brand: 'Pelíkano',
    reference: 'Roble Dakar',
    colorFinish: 'Sincronizado Poro Mate',
    thicknessMm: 15,
    sampleColorHex: '#A37A58',
    estimatedPrice: 195000,
    description: 'Tablero aglomerado resistente a la humedad ideal para cocinas y baños.',
  },
  {
    id: 'mat_board_02',
    category: 'board',
    categoryLabel: 'Tableros / Estructura',
    name: 'Melamina RH 18mm',
    brand: 'Pelíkano',
    reference: 'Blanco Polar',
    colorFinish: 'Soft Mate Anti-huellas',
    thicknessMm: 18,
    sampleColorHex: '#F8FAFC',
    estimatedPrice: 185000,
    description: 'Estructura interior y frentes de alta luminosidad y fácil limpieza.',
  },
  {
    id: 'mat_board_03',
    category: 'board',
    categoryLabel: 'Tableros / Estructura',
    name: 'Melamina RH 15mm',
    brand: 'Primadera',
    reference: 'Gris Grafito',
    colorFinish: 'Textura Sedosa',
    thicknessMm: 15,
    sampleColorHex: '#334155',
    estimatedPrice: 205000,
    description: 'Acabado premium moderno para centros de entretenimiento y muebles flotantes.',
  },

  // 2. Mesones y Cubiertas
  {
    id: 'mat_top_01',
    category: 'countertop',
    categoryLabel: 'Cubiertas / Mesones',
    name: 'Granito Natural 2cm',
    brand: 'Nacional / Importado',
    reference: 'Negro San Gabriel',
    colorFinish: 'Pulido Brillante',
    thicknessMm: 20,
    sampleColorHex: '#1E293B',
    estimatedPrice: 420000,
    description: 'Piedra natural de alta dureza y resistencia térmica.',
  },
  {
    id: 'mat_top_02',
    category: 'countertop',
    categoryLabel: 'Cubiertas / Mesones',
    name: 'Cuarzo Blanco Estelar',
    brand: 'Silestone / Quarella',
    reference: 'Blanco Zeus / Micro-destellos',
    colorFinish: 'Pulido Antibacterial',
    thicknessMm: 20,
    sampleColorHex: '#F1F5F9',
    estimatedPrice: 650000,
    description: 'Superficie compacta no porosa resistente a manchas ácidas.',
  },
  {
    id: 'mat_top_03',
    category: 'countertop',
    categoryLabel: 'Cubiertas / Mesones',
    name: 'Piedra Sinterizada 12mm',
    brand: 'Neolith / Dekton',
    reference: 'Calacatta Gold',
    colorFinish: 'Seda Satinado',
    thicknessMm: 12,
    sampleColorHex: '#E2E8F0',
    estimatedPrice: 890000,
    description: 'Ultra-resistente al rayado directo, calor extremo y rayos UV.',
  },

  // 3. Herrajes de Alta Precisión
  {
    id: 'mat_hard_01',
    category: 'hardware',
    categoryLabel: 'Herrajes & Mecanismos',
    name: 'Bisagra Clip Top Cierre Suave',
    brand: 'Blum',
    reference: '110° Recta con Freno Integrado',
    colorFinish: 'Niquelado',
    estimatedPrice: 18500,
    description: 'Apertura suave y silenciosa con regulación tridimensional.',
  },
  {
    id: 'mat_hard_02',
    category: 'hardware',
    categoryLabel: 'Herrajes & Mecanismos',
    name: 'Riel Telescópico Cierre Lento',
    brand: 'Ducasse / Häfele',
    reference: 'Extensión Total 50cm - 45kg',
    colorFinish: 'Zincado / Negro',
    estimatedPrice: 48000,
    description: 'Deslizamiento sincronizado con amortiguador hidráulico final.',
  },
  {
    id: 'mat_hard_03',
    category: 'hardware',
    categoryLabel: 'Herrajes & Mecanismos',
    name: 'Perfil Tirador Oculto Gola',
    brand: 'Aluminios de Colombia',
    reference: 'Perfil L / C para Mueble Bajo',
    colorFinish: 'Negro Mate Anodizado',
    estimatedPrice: 62000,
    description: 'Estética minimalista sin manijas superficiales salientes.',
  },

  // 4. Electrodomésticos y Aparatos
  {
    id: 'mat_app_01',
    category: 'appliance',
    categoryLabel: 'Electrodomésticos',
    name: 'Cubierta de Inducción 4 Puestos',
    brand: 'Haceb / Teka',
    reference: 'Cristal Vitrocerámico 60cm',
    colorFinish: 'Negro Espejo',
    estimatedPrice: 1250000,
    description: 'Cocción ultra rápida por zonas magnéticas con bloqueo infantil.',
  },
  {
    id: 'mat_app_02',
    category: 'appliance',
    categoryLabel: 'Electrodomésticos',
    name: 'Horno Eléctrico Empotrable 60cm',
    brand: 'Challenger / Bosch',
    reference: 'Convección Forzada 67L',
    colorFinish: 'Acero Inox / Cristal Negro',
    estimatedPrice: 1450000,
    description: 'Cocción homogénea con dorador superior y timer digital.',
  },
  {
    id: 'mat_app_03',
    category: 'appliance',
    categoryLabel: 'Electrodomésticos',
    name: 'Campana Extractora Decorativa',
    brand: 'Teka',
    reference: 'Tipo T Invertida 60cm - 650 m3/h',
    colorFinish: 'Acero Inox Cepillado',
    estimatedPrice: 780000,
    description: 'Doble filtro de aluminio lavable y ducto exterior 6 pulgadas.',
  },

  // 5. Baños y Sanitarios
  {
    id: 'mat_fix_01',
    category: 'fixture',
    categoryLabel: 'Aparatos de Baño',
    name: 'Grifería Monocontrol Alta',
    brand: 'Corona / Grival',
    reference: 'Línea Aluvia / Nogal Alta',
    colorFinish: 'Negro Mate Electrostático',
    estimatedPrice: 285000,
    description: 'Cuerpo de latón con cartucho cerámico antigoteo.',
  },
  {
    id: 'mat_fix_02',
    category: 'fixture',
    categoryLabel: 'Aparatos de Baño',
    name: 'División de Ducha Vidrio Templado',
    brand: 'Vidrios de Seguridad',
    reference: 'Batiente 8mm con herrajes inox 304',
    colorFinish: 'Vidrio Claro / Herrajes Satinados',
    estimatedPrice: 850000,
    description: 'Tratamiento anticalcáreo con sello magnético hermético.',
  },
];

interface DesignCatalogState {
  presets: CatalogMaterialPreset[];
  loading: boolean;
  migratedToBackend: boolean;
  fetchPresets: () => Promise<void>;
  seedDefaults: () => Promise<void>;
  addPreset: (preset: Omit<CatalogMaterialPreset, 'id'>) => CatalogMaterialPreset;
  updatePreset: (id: string, preset: Omit<CatalogMaterialPreset, 'id'>) => void;
  removePreset: (id: string) => void;
  getByCategory: (category: CatalogMaterialPreset['category']) => CatalogMaterialPreset[];
  searchPresets: (query: string) => CatalogMaterialPreset[];
}

const pendingCreates = new Map<string, Promise<unknown>>();
let inFlightFetch: Promise<void> | null = null;

export const useDesignCatalogStore = create<DesignCatalogState>()(
  persist(
    (set, get) => ({
      presets: DEFAULT_PRESETS,
      loading: false,
      migratedToBackend: false,

      fetchPresets: async () => {
        if (inFlightFetch) return inFlightFetch;
        set({ loading: true });
        inFlightFetch = (async () => {
          try {
            const res = await designCatalogApi.listFinishes();
            const serverItems = res.data || [];

            if (serverItems.length === 0 && !get().migratedToBackend) {
              const customLocal = get().presets.filter(
                (p) => !UUID_REGEX.test(p.id) && p.id.startsWith('preset_')
              );
              const seeded = await designCatalogApi.seedDefaults();
              const merged = [...(seeded.data || [])];
              for (const custom of customLocal) {
                const saved = await designCatalogApi.createFinish({
                  ...custom,
                  id: generateUuidV4(),
                });
                merged.unshift(saved);
              }
              set({ presets: merged, loading: false, migratedToBackend: true });
              return;
            }

            set({ presets: serverItems, loading: false, migratedToBackend: true });
          } catch {
            set({ loading: false });
          } finally {
            inFlightFetch = null;
          }
        })();
        return inFlightFetch;
      },

      seedDefaults: async () => {
        set({ loading: true });
        try {
          const res = await designCatalogApi.seedDefaults();
          set({ presets: res.data || [], loading: false, migratedToBackend: true });
        } catch {
          set({ loading: false });
        }
      },

      addPreset: (presetData) => {
        const newPreset: CatalogMaterialPreset = {
          ...presetData,
          id: generateUuidV4(),
        };
        set((state) => ({ presets: [newPreset, ...state.presets] }));
        const req = designCatalogApi
          .createFinish(newPreset)
          .then((saved) => {
            set((state) => ({
              presets: state.presets.map((p) => (p.id === newPreset.id ? saved : p)),
            }));
          })
          .catch(() => {})
          .finally(() => pendingCreates.delete(newPreset.id));
        pendingCreates.set(newPreset.id, req);
        return newPreset;
      },

      updatePreset: (id, presetData) => {
        const updatedPreset: CatalogMaterialPreset = { ...presetData, id };
        set((state) => ({
          presets: state.presets.map((preset) =>
            preset.id === id ? updatedPreset : preset
          ),
        }));
        if (!UUID_REGEX.test(id)) return;
        const pending = pendingCreates.get(id) ?? Promise.resolve();
        void pending.then(() =>
          designCatalogApi
            .updateFinish(id, updatedPreset)
            .then((saved) => {
              set((state) => ({
                presets: state.presets.map((p) => (p.id === id ? saved : p)),
              }));
            })
            .catch(() => {})
        );
      },

      removePreset: (id) => {
        set((state) => ({ presets: state.presets.filter((p) => p.id !== id) }));
        if (!UUID_REGEX.test(id)) return;
        const pending = pendingCreates.get(id) ?? Promise.resolve();
        void pending.then(() => designCatalogApi.deleteFinish(id).catch(() => {}));
      },

      getByCategory: (category) => {
        return get().presets.filter((p) => p.category === category);
      },

      searchPresets: (query) => {
        if (!query.trim()) return get().presets;
        const q = query.toLowerCase();
        return get().presets.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.reference.toLowerCase().includes(q) ||
            p.colorFinish.toLowerCase().includes(q) ||
            p.categoryLabel.toLowerCase().includes(q)
        );
      },
    }),
    {
      name: 'obraflow_design_catalog_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
