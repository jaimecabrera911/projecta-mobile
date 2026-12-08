// src/lib/budget-api.ts
// Cliente HTTP tipado para el módulo de Presupuestos (/api/v1/budgets).
import { apiRequest } from './api-client';
import type {
  Budget,
  BudgetChapter,
  BudgetSignature,
  BudgetStatus,
} from '@/stores/budget-store';
import type { TaxScheme } from './budget-math';

interface BudgetApiDto {
  id: string;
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
  chapters: BudgetChapter[];
  signature?: BudgetSignature;
  createdAt: string;
  updatedAt: string;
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
  chapters: BudgetChapter[];
  signature?: BudgetSignature;
}

function fromDto(dto: BudgetApiDto): Budget {
  return {
    id: dto.id,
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
    chapters: dto.chapters || [],
    created_at: dto.createdAt,
    updated_at: dto.updatedAt,
    signature: dto.signature,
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
    chapters: budget.chapters,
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
