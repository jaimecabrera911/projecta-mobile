// src/lib/design-catalog-api.ts
// Cliente HTTP tipado para el Catálogo de Acabados (/api/v1/design-catalog).
import { apiRequest } from './api-client';
import {
  CATALOG_CATEGORY_LABELS,
  type CatalogCategory,
  type CatalogMaterialPreset,
} from '@/stores/design-catalog-store';

interface FinishItemApiDto {
  id: string;
  category: CatalogCategory;
  name: string;
  brand: string;
  reference: string;
  colorFinish: string;
  thicknessMm?: number;
  sampleColorHex?: string;
  estimatedPrice: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface SaveFinishItemPayload {
  id?: string;
  category: CatalogCategory;
  name: string;
  brand: string;
  reference: string;
  colorFinish: string;
  thicknessMm?: number;
  sampleColorHex?: string;
  estimatedPrice: number;
  description: string;
}

function fromDto(dto: FinishItemApiDto): CatalogMaterialPreset {
  return {
    id: dto.id,
    category: dto.category,
    categoryLabel: CATALOG_CATEGORY_LABELS[dto.category] || dto.category,
    name: dto.name,
    brand: dto.brand || '',
    reference: dto.reference || '',
    colorFinish: dto.colorFinish || '',
    thicknessMm: dto.thicknessMm,
    sampleColorHex: dto.sampleColorHex,
    estimatedPrice: dto.estimatedPrice || 0,
    description: dto.description || '',
  };
}

function toPayload(
  preset: CatalogMaterialPreset,
  includeId: boolean
): SaveFinishItemPayload {
  return {
    ...(includeId ? { id: preset.id } : {}),
    category: preset.category,
    name: preset.name.trim(),
    brand: (preset.brand || '').trim(),
    reference: (preset.reference || '').trim(),
    colorFinish: (preset.colorFinish || '').trim(),
    ...(preset.thicknessMm !== undefined && preset.thicknessMm >= 0
      ? { thicknessMm: preset.thicknessMm }
      : {}),
    ...(preset.sampleColorHex?.trim()
      ? { sampleColorHex: preset.sampleColorHex.trim() }
      : {}),
    estimatedPrice: Math.max(0, Math.round(preset.estimatedPrice || 0)),
    description: (preset.description || '').trim(),
  };
}

export const designCatalogApi = {
  async listFinishes(
    params: { category?: string; search?: string } = {}
  ): Promise<{ data: CatalogMaterialPreset[] }> {
    const searchParams = new URLSearchParams();
    if (params.category) searchParams.set('category', params.category);
    if (params.search?.trim()) searchParams.set('search', params.search.trim());
    const qs = searchParams.toString();
    const res = await apiRequest<{ data: FinishItemApiDto[] }>(
      `/design-catalog${qs ? `?${qs}` : ''}`,
      { method: 'GET', requiresAuth: true }
    );
    return { data: (res.data || []).map(fromDto) };
  },

  async createFinish(preset: CatalogMaterialPreset): Promise<CatalogMaterialPreset> {
    const dto = await apiRequest<FinishItemApiDto>('/design-catalog', {
      method: 'POST',
      requiresAuth: true,
      body: toPayload(preset, true),
    });
    return fromDto(dto);
  },

  async seedDefaults(): Promise<{ data: CatalogMaterialPreset[] }> {
    const res = await apiRequest<{ data: FinishItemApiDto[] }>('/design-catalog/seed', {
      method: 'POST',
      requiresAuth: true,
    });
    return { data: (res.data || []).map(fromDto) };
  },

  async updateFinish(id: string, preset: CatalogMaterialPreset): Promise<CatalogMaterialPreset> {
    const dto = await apiRequest<FinishItemApiDto>(`/design-catalog/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: toPayload(preset, false),
    });
    return fromDto(dto);
  },

  deleteFinish(id: string) {
    return apiRequest<void>(`/design-catalog/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },
};
