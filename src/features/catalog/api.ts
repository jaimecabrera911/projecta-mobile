// src/lib/catalog-api.ts
// Cliente HTTP tipado para el Catálogo Maestro de Insumos (/api/v1/catalog).
import { apiRequest } from '@/services/api-client';
import type { CatalogCategory, CatalogItem } from '@/stores/catalog-store';

interface CatalogItemApiDto {
  id: string;
  code?: string;
  name: string;
  category: CatalogCategory;
  unit: string;
  unitCost: number; // centavos
  suggestedSupplier?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface SaveCatalogItemPayload {
  id?: string;
  code?: string;
  name: string;
  category: CatalogCategory;
  unit: string;
  unitCost: number;
  suggestedSupplier?: string;
  notes?: string;
}

function fromDto(dto: CatalogItemApiDto): CatalogItem {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    category: dto.category,
    unit: dto.unit,
    unit_cost: Math.round((dto.unitCost || 0) / 100),
    suggested_supplier: dto.suggestedSupplier,
    notes: dto.notes,
    created_at: dto.createdAt,
  };
}

function toPayload(item: CatalogItem, includeId: boolean): SaveCatalogItemPayload {
  return {
    ...(includeId ? { id: item.id } : {}),
    ...(item.code?.trim() ? { code: item.code.trim() } : {}),
    name: item.name,
    category: item.category,
    unit: item.unit,
    unitCost: Math.max(0, Math.round((item.unit_cost || 0) * 100)),
    ...(item.suggested_supplier?.trim()
      ? { suggestedSupplier: item.suggested_supplier.trim() }
      : {}),
    ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
  };
}

export const catalogApi = {
  async listCatalog(
    params: { category?: string; search?: string } = {}
  ): Promise<{ data: CatalogItem[] }> {
    const searchParams = new URLSearchParams();
    if (params.category) searchParams.set('category', params.category);
    if (params.search?.trim()) searchParams.set('search', params.search.trim());
    const qs = searchParams.toString();
    const res = await apiRequest<{ data: CatalogItemApiDto[] }>(
      `/catalog${qs ? `?${qs}` : ''}`,
      { method: 'GET', requiresAuth: true }
    );
    return { data: (res.data || []).map(fromDto) };
  },

  async createCatalogItem(item: CatalogItem): Promise<CatalogItem> {
    const dto = await apiRequest<CatalogItemApiDto>('/catalog', {
      method: 'POST',
      requiresAuth: true,
      body: toPayload(item, true),
    });
    return fromDto(dto);
  },

  async seedDefaults(): Promise<{ data: CatalogItem[] }> {
    const res = await apiRequest<{ data: CatalogItemApiDto[] }>('/catalog/seed', {
      method: 'POST',
      requiresAuth: true,
    });
    return { data: (res.data || []).map(fromDto) };
  },

  async updateCatalogItem(id: string, item: CatalogItem): Promise<CatalogItem> {
    const dto = await apiRequest<CatalogItemApiDto>(`/catalog/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: toPayload(item, false),
    });
    return fromDto(dto);
  },

  deleteCatalogItem(id: string) {
    return apiRequest<void>(`/catalog/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },
};
