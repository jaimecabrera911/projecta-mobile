// src/lib/catalog-api.ts
// Cliente HTTP tipado para el Catálogo Maestro de Insumos (/api/v1/catalog).
import { apiRequest } from './api-client';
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

// ---------------------------------------------------------------------------
// Catálogo unificado de insumos y acabados (una sola página, comparativa de proveedores).
// Montos: unitCost llega en centavos; los precios de oferta y su rango llegan en COP enteros.
// ---------------------------------------------------------------------------

export type CatalogKind = 'insumo' | 'acabado';
export type OfferAvailability = 'in_stock' | 'on_request' | 'out_of_stock';

export interface CatalogOfferEntry {
  offeringId: string;
  supplierId: string;
  supplierName: string;
  supplierSku?: string;
  leadTimeDays?: number;
  minOrderQty?: number;
  availability: OfferAvailability;
  stockQuantity?: number;
  /** Omitido si el rol no puede ver precios de proveedor. */
  unitPrice?: number;
  isPreferred: boolean;
  isBestPrice?: boolean;
  notes?: string | null;
}

export interface CatalogEntry {
  id: string;
  code?: string;
  name: string;
  kind: CatalogKind;
  category: CatalogCategory;
  groupId?: string;
  /** Grupo raíz. */
  groupName?: string;
  /** Resto de la ruta bajo el grupo raíz. */
  subgroup?: string;
  /** Ruta completa, p. ej. "Tableros / Estructura". */
  groupPath?: string;
  brand?: string;
  color?: string;
  finish?: string;
  swatchHex?: string;
  unit: string;
  /** COP enteros (el backend lo guarda en centavos). */
  unitCost: number;
  notes?: string;
  offers: CatalogOfferEntry[];
  priceMin?: number;
  priceMax?: number;
  /** Precio para presupuestos (COP) y su origen. Omitido sin permiso de ver precios. */
  suggestedPrice?: number;
  priceSource?: 'preferred' | 'best' | 'reference';
}

interface CatalogEntryDto extends CatalogItemApiDto {
  kind?: CatalogKind;
  groupId?: string;
  groupName?: string;
  subgroup?: string;
  groupPath?: string;
  brand?: string;
  color?: string;
  finish?: string;
  swatchHex?: string;
  offers?: CatalogOfferEntry[];
  priceMin?: number;
  priceMax?: number;
  suggestedPrice?: number;
  priceSource?: 'preferred' | 'best' | 'reference';
}

export interface CatalogEntryFilters {
  kind?: CatalogKind;
  supplierId?: string;
  availability?: OfferAvailability;
  search?: string;
}

export interface SaveCatalogEntryPayload {
  code?: string;
  name: string;
  kind: CatalogKind;
  category: CatalogCategory;
  unit: string;
  /** COP enteros. */
  unitCost: number;
  /** Nodo del árbol de grupos; null o vacío = sin grupo. */
  groupId?: string | null;
  brand?: string;
  color?: string;
  finish?: string;
  swatchHex?: string;
  notes?: string;
}

function entryFromDto(dto: CatalogEntryDto): CatalogEntry {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    kind: dto.kind ?? 'insumo',
    category: dto.category,
    groupId: dto.groupId,
    groupName: dto.groupName,
    subgroup: dto.subgroup,
    groupPath: dto.groupPath,
    brand: dto.brand,
    color: dto.color,
    finish: dto.finish,
    swatchHex: dto.swatchHex,
    unit: dto.unit,
    unitCost: Math.round((dto.unitCost || 0) / 100),
    notes: dto.notes,
    offers: dto.offers ?? [],
    priceMin: dto.priceMin,
    priceMax: dto.priceMax,
    suggestedPrice: dto.suggestedPrice,
    priceSource: dto.priceSource,
  };
}

/** "" borra el campo en el backend; undefined lo conserva (al crear da igual). */
function entryPayload(p: SaveCatalogEntryPayload) {
  const text = (v?: string) => (v ?? '').trim();
  return {
    code: text(p.code),
    name: p.name.trim(),
    kind: p.kind,
    category: p.category,
    unit: p.unit.trim(),
    unitCost: Math.max(0, Math.round((p.unitCost || 0) * 100)),
    groupId: p.groupId ?? '',
    brand: text(p.brand),
    color: text(p.color),
    finish: text(p.finish),
    swatchHex: text(p.swatchHex),
    notes: text(p.notes),
  };
}

export const catalogEntriesApi = {
  async list(filters: CatalogEntryFilters = {}): Promise<CatalogEntry[]> {
    const sp = new URLSearchParams();
    if (filters.kind) sp.set('kind', filters.kind);
    if (filters.supplierId) sp.set('supplierId', filters.supplierId);
    if (filters.availability) sp.set('availability', filters.availability);
    if (filters.search?.trim()) sp.set('search', filters.search.trim());
    const qs = sp.toString();
    const res = await apiRequest<{ data: CatalogEntryDto[] }>(
      `/catalog${qs ? `?${qs}` : ''}`,
      { method: 'GET', requiresAuth: true }
    );
    return (res.data || []).map(entryFromDto);
  },

  async create(payload: SaveCatalogEntryPayload): Promise<CatalogEntry> {
    const dto = await apiRequest<CatalogEntryDto>('/catalog', {
      method: 'POST',
      requiresAuth: true,
      body: entryPayload(payload),
    });
    return entryFromDto(dto);
  },

  async update(id: string, payload: SaveCatalogEntryPayload): Promise<CatalogEntry> {
    const dto = await apiRequest<CatalogEntryDto>(`/catalog/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: entryPayload(payload),
    });
    return entryFromDto(dto);
  },

  remove(id: string) {
    return apiRequest<void>(`/catalog/${id}`, { method: 'DELETE', requiresAuth: true });
  },
};

// ---------------------------------------------------------------------------
// Grupos y subgrupos reutilizables (árbol con parentId, hasta 3 niveles).
// ---------------------------------------------------------------------------

export interface CatalogGroup {
  id: string;
  parentId: string | null;
  name: string;
  /** null = aplica a insumos y acabados. */
  kind: CatalogKind | null;
  sortOrder: number;
  isActive: boolean;
  /** Ítems asignados directamente a este nodo. */
  itemCount: number;
}

export interface SaveCatalogGroupPayload {
  name: string;
  parentId?: string | null;
  kind?: CatalogKind | null;
  sortOrder?: number;
  isActive?: boolean;
}

export const catalogGroupsApi = {
  async list(): Promise<CatalogGroup[]> {
    const res = await apiRequest<{ data: CatalogGroup[] }>('/catalog/groups', {
      method: 'GET',
      requiresAuth: true,
    });
    return res.data || [];
  },
  create(payload: SaveCatalogGroupPayload) {
    return apiRequest<CatalogGroup>('/catalog/groups', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },
  update(id: string, payload: SaveCatalogGroupPayload) {
    return apiRequest<CatalogGroup>(`/catalog/groups/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: payload,
    });
  },
  remove(id: string) {
    return apiRequest<void>(`/catalog/groups/${id}`, { method: 'DELETE', requiresAuth: true });
  },
};
