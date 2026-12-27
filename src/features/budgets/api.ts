// src/features/budgets/api.ts
// Cliente HTTP tipado para el módulo de Presupuestos (/api/v1/budgets).
import { apiRequest } from '@/services/api-client';
import type {
  Budget,
  BudgetChapter,
  BudgetItem,
  BudgetPaymentAgreement,
  BudgetSignature,
  BudgetStatus,
} from '@/stores/budget-store';
import type { TaxScheme } from '@/lib/budget-math';

// El backend persiste capítulos y partidas como JSON y puede devolverlos en camelCase
// (orderIndex, chapterId, unitCostInternal, marginPercentage) o en snake_case según
// el origen. Se normalizan ambas variantes al modelo interno del store.
interface BudgetItemApiDto {
  id: string;
  chapter_id?: string;
  chapterId?: string;
  catalog_item_id?: string;
  catalogItemId?: string;
  code?: string;
  description: string;
  category: BudgetItem['category'];
  unit: string;
  quantity: number;
  kind?: BudgetItem['kind'];
  suppliers?: BudgetItem['suppliers'];
  unit_cost_internal?: number;
  unitCostInternal?: number;
  margin_percentage?: number;
  marginPercentage?: number;
}

export interface BudgetChapterApiDto {
  id: string;
  order_index?: number;
  orderIndex?: number;
  name: string;
  items?: BudgetItemApiDto[];
}

interface BudgetApiDto {
  changesRequestedAt?: string | null;
  changeRequestComment?: string | null;
  changeRequestedBy?: string | null;
  sentAt?: string | null;
  openedAt?: string | null;
  id: string;
  code?: string;
  proposalCode?: string;
  leadId?: string;
  dealId?: string;
  clientName: string;
  title: string;
  version: number;
  status: BudgetStatus;
  taxScheme: TaxScheme;
  adminPercentage: number;
  contingencyPercentage: number;
  utilityPercentage: number;
  vatPercentage: number;
  sellerCommissionPercentage: number;
  sellerName?: string;
  chapters: (BudgetChapterApiDto | BudgetChapter)[];
  paymentAgreements?: BudgetPaymentAgreement[];
  payment_agreements?: BudgetPaymentAgreement[];
  signature?: BudgetSignature;
  createdAt: string;
  updatedAt: string;
}

function fromItemDto(dto: BudgetItemApiDto | BudgetItem): BudgetItem {
  const raw = dto as BudgetItemApiDto;
  return {
    id: raw.id,
    chapter_id: raw.chapter_id ?? raw.chapterId ?? '',
    ...(raw.catalog_item_id ?? raw.catalogItemId
      ? { catalog_item_id: raw.catalog_item_id ?? raw.catalogItemId }
      : {}),
    ...(raw.code ? { code: raw.code } : {}),
    description: raw.description,
    ...(raw.kind ? { kind: raw.kind } : {}),
    ...(raw.suppliers?.length ? { suppliers: raw.suppliers } : {}),
    category: raw.category,
    unit: raw.unit,
    quantity: Number(raw.quantity) || 0,
    unit_cost_internal: Number(raw.unit_cost_internal ?? raw.unitCostInternal) || 0,
    margin_percentage: Number(raw.margin_percentage ?? raw.marginPercentage) || 0,
  };
}

export function fromChapterDto(dto: BudgetChapterApiDto | BudgetChapter): BudgetChapter {
  const raw = dto as BudgetChapterApiDto;
  return {
    id: raw.id,
    order_index: Number(raw.order_index ?? raw.orderIndex) || 0,
    name: raw.name,
    items: (raw.items || []).map(fromItemDto),
  };
}


interface SaveBudgetApiPayload {
  id?: string;
  leadId?: string;
  clientName: string;
  title: string;
  version: number;
  status: BudgetStatus;
  taxScheme: TaxScheme;
  adminPercentage: number;
  contingencyPercentage: number;
  utilityPercentage: number;
  vatPercentage: number;
  sellerCommissionPercentage: number;
  sellerName?: string;
  chapters: {
    id: string;
    orderIndex: number;
    name: string;
    items: {
      id: string;
      chapterId: string;
      catalogItemId?: string;
      code?: string;
      description: string;
      category: BudgetItem['category'];
      unit: string;
      quantity: number;
      unitCostInternal: number;
      marginPercentage: number;
      kind?: BudgetItem['kind'];
      suppliers?: BudgetItem['suppliers'];
    }[];
  }[];
  paymentAgreements?: BudgetPaymentAgreement[];
  signature?: BudgetSignature;
}

function fromDto(dto: BudgetApiDto): Budget {
  return {
    id: dto.id,
    ...(dto.code ? { code: dto.code } : {}),
    ...(dto.proposalCode ? { proposal_code: dto.proposalCode } : {}),
    lead_id: dto.leadId ?? dto.dealId,
    client_name: dto.clientName,
    title: dto.title,
    version: dto.version,
    status: dto.status,
    tax_scheme: dto.taxScheme,
    admin_percentage: dto.adminPercentage,
    contingency_percentage: dto.contingencyPercentage,
    utility_percentage: dto.utilityPercentage,
    vat_percentage: dto.vatPercentage,
    seller_commission_percentage: dto.sellerCommissionPercentage,
    seller_name: dto.sellerName,
    chapters: (dto.chapters || []).map(fromChapterDto),
    ...(dto.paymentAgreements ?? dto.payment_agreements
      ? { payment_agreements: dto.paymentAgreements ?? dto.payment_agreements }
      : {}),
    created_at: dto.createdAt,
    updated_at: dto.updatedAt,
    signature: dto.signature,
    sent_at: dto.sentAt,
    changes_requested_at: dto.changesRequestedAt ?? undefined,
    change_request_comment: dto.changeRequestComment ?? undefined,
    change_requested_by: dto.changeRequestedBy ?? undefined,
    opened_at: dto.openedAt,
  };
}

export function toChapterPayload(chapter: BudgetChapter): SaveBudgetApiPayload['chapters'][number] {
  return {
    id: chapter.id,
    orderIndex: chapter.order_index,
    name: chapter.name,
    items: chapter.items.map((item) => ({
      id: item.id,
      chapterId: item.chapter_id,
      ...(item.catalog_item_id ? { catalogItemId: item.catalog_item_id } : {}),
      ...(item.code ? { code: item.code } : {}),
      description: item.description,
      category: item.category,
      unit: item.unit,
      quantity: item.quantity,
      unitCostInternal: item.unit_cost_internal,
      marginPercentage: item.margin_percentage,
      ...(item.kind ? { kind: item.kind } : {}),
      ...(item.suppliers?.length ? { suppliers: item.suppliers } : {}),
    })),
  };
}

function toPayload(budget: Budget, includeId: boolean): SaveBudgetApiPayload {
  return {
    ...(includeId ? { id: budget.id } : {}),
    ...(budget.lead_id ? { leadId: budget.lead_id } : {}),
    clientName: budget.client_name,
    title: budget.title,
    version: budget.version,
    status: budget.status,
    taxScheme: budget.tax_scheme,
    adminPercentage: budget.admin_percentage,
    contingencyPercentage: budget.contingency_percentage,
    utilityPercentage: budget.utility_percentage,
    vatPercentage: budget.vat_percentage,
    sellerCommissionPercentage: budget.seller_commission_percentage,
    ...(budget.seller_name ? { sellerName: budget.seller_name } : {}),
    chapters: budget.chapters.map(toChapterPayload),
    ...(budget.payment_agreements ? { paymentAgreements: budget.payment_agreements } : {}),
    ...(budget.signature ? { signature: budget.signature } : {}),
  };
}

export const budgetApi = {
  async listBudgets(params: { dealId?: string; search?: string } = {}): Promise<{ data: Budget[] }> {
    const searchParams = new URLSearchParams();
    if (params.dealId) searchParams.set('dealId', params.dealId);
    if (params.search?.trim()) searchParams.set('search', params.search.trim());
    const qs = searchParams.toString();
    const res = await apiRequest<{ data: BudgetApiDto[] }>(`/budgets${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      requiresAuth: true,
    });
    return { data: (res.data || []).map(fromDto) };
  },

  async getBudget(id: string): Promise<Budget> {
    const dto = await apiRequest<BudgetApiDto>(`/budgets/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
    return fromDto(dto);
  },

  async createBudget(budget: Budget): Promise<Budget> {
    const dto = await apiRequest<BudgetApiDto>('/budgets', {
      method: 'POST',
      requiresAuth: true,
      body: toPayload(budget, true),
    });
    return fromDto(dto);
  },

  async updateBudget(id: string, budget: Budget): Promise<Budget> {
    const dto = await apiRequest<BudgetApiDto>(`/budgets/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: toPayload(budget, false),
    });
    return fromDto(dto);
  },

  deleteBudget(id: string) {
    return apiRequest<void>(`/budgets/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },
};
