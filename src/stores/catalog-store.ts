// src/stores/catalog-store.ts
// Catálogo maestro de insumos y actividades de ObraFlow sincronizado con /api/v1/catalog.
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { catalogApi } from '@/lib/catalog-api';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';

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

interface CatalogState {
  items: CatalogItem[];
  loading: boolean;
  migratedToBackend: boolean;
  fetchCatalog: () => Promise<void>;
  seedDefaults: () => Promise<void>;
  addItem: (item: Omit<CatalogItem, 'id' | 'created_at'>) => CatalogItem;
  updateItem: (id: string, updates: Partial<CatalogItem>) => void;
  deleteItem: (id: string) => void;
  resetCatalog: () => void;
}

const pendingCreates = new Map<string, Promise<unknown>>();
let inFlightFetch: Promise<void> | null = null;

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      items: [],
      loading: false,
      migratedToBackend: false,

      fetchCatalog: async () => {
        if (inFlightFetch) return inFlightFetch;
        set({ loading: true });
        inFlightFetch = (async () => {
          try {
            const res = await catalogApi.listCatalog();
            const serverItems = res.data || [];

            if (serverItems.length === 0 && !get().migratedToBackend) {
              const legacyItems = get().items.filter((it) => !UUID_REGEX.test(it.id));
              if (legacyItems.length > 0) {
                const migrated: CatalogItem[] = [];
                for (const legacy of legacyItems) {
                  const saved = await catalogApi.createCatalogItem({
                    ...legacy,
                    id: generateUuidV4(),
                  });
                  migrated.push(saved);
                }
                set({ items: migrated, loading: false, migratedToBackend: true });
                return;
              }

              const seeded = await catalogApi.seedDefaults();
              set({
                items: seeded.data || [],
                loading: false,
                migratedToBackend: true,
              });
              return;
            }

            set({
              items: serverItems,
              loading: false,
              migratedToBackend: true,
            });
          } catch (err) {
            console.warn('No se pudo cargar el catálogo desde el backend:', err);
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
          const seeded = await catalogApi.seedDefaults();
          set({
            items: seeded.data || [],
            loading: false,
            migratedToBackend: true,
          });
        } catch (err) {
          console.warn('Error cargando catálogo base:', err);
          set({ loading: false });
        }
      },

      addItem: (itemData) => {
        const newItem: CatalogItem = {
          ...itemData,
          id: generateUuidV4(),
          created_at: new Date().toISOString(),
        };
        set((state) => ({
          items: [...state.items, newItem],
          migratedToBackend: true,
        }));
        const req = catalogApi
          .createCatalogItem(newItem)
          .catch((err) => {
            set((state) => ({ items: state.items.filter((it) => it.id !== newItem.id) }));
            notify(`No se pudo crear el insumo. ${errorMessage(err)}`, 'danger');
          })
          .finally(() => {
            pendingCreates.delete(newItem.id);
          });
        pendingCreates.set(newItem.id, req);
        return newItem;
      },

      updateItem: (id, updates) => {
        const previous = get().items.find((it) => it.id === id);
        let updatedItem: CatalogItem | undefined;
        set((state) => ({
          items: state.items.map((it) => {
            if (it.id !== id) return it;
            updatedItem = { ...it, ...updates };
            return updatedItem;
          }),
        }));
        if (updatedItem && UUID_REGEX.test(id)) {
          const toSave = updatedItem;
          const pending = pendingCreates.get(id);
          void (pending ? pending : Promise.resolve())
            .then(() => catalogApi.updateCatalogItem(id, toSave))
            .catch((err) => {
              if (previous) {
                set((state) => ({ items: state.items.map((it) => (it.id === id ? previous : it)) }));
              }
              notify(`No se guardó el insumo y se restauró la versión anterior. ${errorMessage(err)}`, 'danger');
            });
        }
      },

      deleteItem: (id) => {
        const removed = get().items.find((it) => it.id === id);
        set((state) => ({
          items: state.items.filter((it) => it.id !== id),
        }));
        if (UUID_REGEX.test(id)) {
          const pending = pendingCreates.get(id);
          void (pending ? pending : Promise.resolve())
            .then(() => catalogApi.deleteCatalogItem(id))
            .catch((err) => {
              if (removed) set((state) => ({ items: [...state.items, removed] }));
              notify(`No se pudo eliminar el insumo. ${errorMessage(err)}`, 'danger');
            });
        }
      },

      resetCatalog: () =>
        set({
          items: [],
          loading: false,
          migratedToBackend: false,
        }),
    }),
    {
      name: 'obraflow_catalog_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
