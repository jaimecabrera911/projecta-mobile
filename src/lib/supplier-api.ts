// src/lib/supplier-api.ts
// Cliente HTTP tipado para Proveedores, Ofertas (N:M Insumos/Acabados) y Resumen de Gastos.
import type { ContactDraft } from '@/features/contacts/types';
import { apiRequest } from './api-client';

/** Código de la categoría: material, finish... o uno propio del tenant. */
export type SupplierCategory = string;

/** Nombres de respaldo para los códigos históricos si la API no envía `categoryName`. */
export const SUPPLIER_CATEGORY_LABELS: Record<string, string> = {
  material: 'Materiales / Ferretería',
  finish: 'Acabados y Diseño',
  subcontract: 'Subcontratista',
  equipment: 'Alquiler de Equipos',
  transport: 'Transporte / Acarreo',
  general: 'General',
};

export function supplierCategoryLabel(s: { category: string; categoryName?: string }): string {
  return s.categoryName || SUPPLIER_CATEGORY_LABELS[s.category] || s.category;
}

export interface SupplierCategoryEntry {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  supplierCount: number;
}

export interface Supplier {
  id: string;
  /** Razón social. */
  name: string;
  tradeName?: string | null;
  category: SupplierCategory;
  categoryId?: string;
  categoryName?: string;
  departmentId?: string;
  departmentName?: string;
  cityId?: string;
  cityName?: string;
  address?: string;
  documentType?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  bankInfo?: string;
  preferredPaymentMethodId?: string;
  preferredPaymentMethodName?: string;
  notes?: string;
  isActive: boolean;
  offeringsCount: number;
  contacts?: ContactDraft[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplierOffering {
  id: string;
  supplierId: string;
  supplierName?: string;
  supplierPhone?: string;
  supplierCategory?: SupplierCategory;
  itemType: 'catalog' | 'finish';
  catalogItemId?: string;
  designCatalogItemId?: string;
  itemName: string;
  itemCategory: string;
  itemUnit?: string;
  itemBrand?: string;
  itemReference?: string;
  itemColorFinish?: string;
  itemSampleColorHex?: string;
  unitPrice?: number; // En COP (entero); omitido si el rol no tiene permiso financiero
  supplierSku?: string;
  leadTimeDays?: number;
  isPreferred: boolean;
  minOrderQty?: number;
  availability?: 'in_stock' | 'on_request' | 'out_of_stock';
  stockQuantity?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDetail extends Supplier {
  offerings: SupplierOffering[];
}

export interface SupplierExpenseItem {
  id: string;
  projectId: string;
  projectName: string;
  concept: string;
  category: string;
  amount: number;
  expenseDate: string;
  receiptUrl: string;
}

export interface SupplierExpenseSummary {
  supplierId: string;
  totalSpent: number;
  expenseCount: number;
  expenses: SupplierExpenseItem[];
}

export interface SaveSupplierPayload {
  id?: string;
  tradeName?: string;
  name: string;
  /** Código histórico; se ignora si llega categoryId. */
  category?: SupplierCategory;
  categoryId?: string;
  departmentId?: string | null;
  cityId?: string | null;
  address?: string;
  documentType?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  bankInfo?: string;
  preferredPaymentMethodId?: string;
  notes?: string;
  isActive?: boolean;
  /** Si se envía, reemplaza la lista completa de contactos. */
  contacts?: ContactDraft[];
}

export interface SaveOfferingPayload {
  catalogItemId?: string;
  designCatalogItemId?: string;
  unitPrice: number;
  supplierSku?: string;
  leadTimeDays?: number;
  isPreferred: boolean;
  minOrderQty?: number;
  availability?: 'in_stock' | 'on_request' | 'out_of_stock';
  stockQuantity?: number;
  notes?: string;
}

export const supplierApi = {
  listSuppliers(
    params: { category?: string; search?: string; includeInactive?: boolean } = {}
  ) {
    const sp = new URLSearchParams();
    if (params.category) sp.set('category', params.category);
    if (params.search?.trim()) sp.set('search', params.search.trim());
    if (params.includeInactive) sp.set('includeInactive', 'true');
    const qs = sp.toString();
    return apiRequest<{ data: Supplier[] }>(`/suppliers${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getSupplierDetail(id: string) {
    return apiRequest<SupplierDetail>(`/suppliers/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createSupplier(payload: SaveSupplierPayload) {
    return apiRequest<Supplier>('/suppliers', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  updateSupplier(id: string, payload: SaveSupplierPayload) {
    return apiRequest<Supplier>(`/suppliers/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: payload,
    });
  },

  deleteSupplier(id: string) {
    return apiRequest<void>(`/suppliers/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  upsertOffering(supplierId: string, payload: SaveOfferingPayload) {
    return apiRequest<SupplierOffering>(`/suppliers/${supplierId}/offerings`, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  deleteOffering(supplierId: string, offeringId: string) {
    return apiRequest<void>(`/suppliers/${supplierId}/offerings/${offeringId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  getExpenseSummary(supplierId: string, projectId?: string) {
    const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : '';
    return apiRequest<SupplierExpenseSummary>(`/suppliers/${supplierId}/summary${qs}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  listByCatalogItem(catalogItemId: string) {
    return apiRequest<{ data: SupplierOffering[] }>(`/catalog/${catalogItemId}/suppliers`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  listByFinishItem(finishItemId: string) {
    return apiRequest<{ data: SupplierOffering[] }>(
      `/design-catalog/${finishItemId}/suppliers`,
      {
        method: 'GET',
        requiresAuth: true,
      }
    );
  },
};

export const supplierCategoriesApi = {
  list() {
    return apiRequest<{ data: SupplierCategoryEntry[] }>('/supplier-categories', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  create(name: string) {
    return apiRequest<SupplierCategoryEntry>('/supplier-categories', {
      method: 'POST',
      requiresAuth: true,
      body: { name, isActive: true },
    });
  },
};
