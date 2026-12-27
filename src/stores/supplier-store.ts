// src/stores/supplier-store.ts
// Store de Proveedores con persistencia local y sincronización con /api/v1/suppliers.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  supplierApi,
  type SaveOfferingPayload,
  type SaveSupplierPayload,
  type Supplier,
  type SupplierDetail,
  type SupplierOffering,
} from '@/lib/supplier-api';
import { generateUuidV4, UUID_REGEX } from '@/lib/uuid';

interface SupplierState {
  suppliers: Supplier[];
  loading: boolean;
  fetchSuppliers: () => Promise<void>;
  createSupplier: (payload: Omit<SaveSupplierPayload, 'id'>) => Promise<Supplier>;
  updateSupplier: (id: string, payload: SaveSupplierPayload) => Promise<Supplier | null>;
  deleteSupplier: (id: string) => Promise<void>;
  fetchDetail: (id: string) => Promise<SupplierDetail | null>;
  upsertOffering: (
    supplierId: string,
    payload: SaveOfferingPayload
  ) => Promise<SupplierOffering | null>;
  deleteOffering: (supplierId: string, offeringId: string) => Promise<void>;
}

let inFlightFetch: Promise<void> | null = null;

export const useSupplierStore = create<SupplierState>()(
  persist(
    (set, get) => ({
      suppliers: [],
      loading: false,

      fetchSuppliers: async () => {
        if (inFlightFetch) return inFlightFetch;
        set({ loading: true });
        inFlightFetch = (async () => {
          try {
            const res = await supplierApi.listSuppliers();
            set({ suppliers: res.data || [], loading: false });
          } catch {
            set({ loading: false });
          } finally {
            inFlightFetch = null;
          }
        })();
        return inFlightFetch;
      },

      createSupplier: async (payload) => {
        const now = new Date().toISOString();
        const optimistic: Supplier = {
          id: generateUuidV4(),
          name: payload.name.trim(),
          tradeName: payload.tradeName || null,
          category: payload.category || 'material',
          documentType: payload.documentType,
          taxId: payload.taxId,
          phone: payload.phone,
          email: payload.email,
          bankInfo: payload.bankInfo,
          preferredPaymentMethodId: payload.preferredPaymentMethodId,
          notes: payload.notes,
          isActive: payload.isActive ?? true,
          offeringsCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ suppliers: [optimistic, ...state.suppliers] }));
        try {
          const saved = await supplierApi.createSupplier({
            ...payload,
            id: optimistic.id,
          });
          set((state) => ({
            suppliers: state.suppliers.map((s) => (s.id === optimistic.id ? saved : s)),
          }));
          return saved;
        } catch {
          return optimistic;
        }
      },

      updateSupplier: async (id, payload) => {
        if (!UUID_REGEX.test(id)) return null;
        try {
          const saved = await supplierApi.updateSupplier(id, payload);
          set((state) => ({
            suppliers: state.suppliers.map((s) => (s.id === id ? saved : s)),
          }));
          return saved;
        } catch {
          return null;
        }
      },

      deleteSupplier: async (id) => {
        set((state) => ({
          suppliers: state.suppliers.filter((s) => s.id !== id),
        }));
        if (!UUID_REGEX.test(id)) return;
        try {
          await supplierApi.deleteSupplier(id);
        } catch {
          await get().fetchSuppliers();
        }
      },

      fetchDetail: async (id) => {
        if (!UUID_REGEX.test(id)) return null;
        try {
          return await supplierApi.getSupplierDetail(id);
        } catch {
          return null;
        }
      },

      upsertOffering: async (supplierId, payload) => {
        if (!UUID_REGEX.test(supplierId)) return null;
        try {
          const offering = await supplierApi.upsertOffering(supplierId, payload);
          await get().fetchSuppliers();
          return offering;
        } catch {
          return null;
        }
      },

      deleteOffering: async (supplierId, offeringId) => {
        if (!UUID_REGEX.test(supplierId) || !UUID_REGEX.test(offeringId)) return;
        try {
          await supplierApi.deleteOffering(supplierId, offeringId);
          await get().fetchSuppliers();
        } catch {
          // ignore
        }
      },
    }),
    {
      name: 'obraflow_suppliers_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
