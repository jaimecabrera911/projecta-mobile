// src/lib/costing-api.ts
// Cliente HTTP tipado para Proyectos (/crm/projects) y Control de Costos (/crm/projects/:id/costing).
import { toProjectStatus } from '@/features/projects/lifecycle';
import { Platform } from 'react-native';
import { apiRequest } from '@/services/api-client';
import type { Project } from '@/stores/project-store';
import type {
  ChangeOrder,
  CostingChapter,
  ExpenseCategory,
  ExpenseRecord,
} from '@/stores/costing-store';

interface ProjectApiDto {
  id: string;
  clientId?: string | null;
  dealId?: string | null;
  budgetId?: string | null;
  code: string;
  name: string;
  address?: string;
  clientName?: string;
  clientPhone?: string;
  department?: string;
  city?: string;
  projectType?: string;
  assignedUserId?: string | null;
  estimatedEndDate?: string | null;
  notes?: string;
  initialSpaces?: string[];
  status: string;
  currency: string;
  initialBudget: number;
  contractValue?: number;
  hasContract?: boolean;
  teamCount?: number;
  createdAt: string;
}

interface CostingChapterApiDto {
  id: string;
  name: string;
  orderIndex: number;
  baseCost: number;
  changeOrdersCost: number;
  currentBudget: number;
  actualSpent: number;
  variance: number;
  utilizationPct: number;
  status: 'normal' | 'warning' | 'danger';
}

interface ExpenseApiDto {
  id: string;
  projectId: string;
  chapterId?: string | null;
  budgetItemId?: string | null;
  concept: string;
  category: ExpenseCategory;
  registeredBy: string;
  amount: number;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  taxPercentage?: number;
  receiptUrl: string;
  vendor: string;
  date: string;
  notes?: string | null;
  approvalStatus?: ExpenseRecord['approval_status'];
  reviewReason?: string | null;
  paymentMethod?: string | null;
  receiptContentType?: string | null;
  attachments?: { url: string; fileName: string; contentType: string }[];
  reviewedByName?: string | null;
  reviewedAt?: string | null;
  supplierId?: string | null;
  createdAt: string;
}

export interface UploadedExpenseReceipt {
  id: string;
  projectId: string;
  url: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
}

interface ChangeOrderApiDto {
  id: string;
  projectId: string;
  chapterId?: string | null;
  title: string;
  description: string;
  costAmount: number;
  saleAmount: number;
  status: 'draft' | 'pending_signature' | 'approved' | 'rejected';
  requestedBy: string;
  approvedAt?: string | null;
  clientSignature?: string | null;
  rejectionComment?: string | null;
  createdAt: string;
}

export interface ProjectCostingDto {
  projectId: string;
  chapters: CostingChapter[];
  expenses: ExpenseRecord[];
  changeOrders: ChangeOrder[];
  summary: {
    totalBudget: number;
    totalSpent: number;
    remaining: number;
    utilizationPct: number;
  };
}

function mapProject(dto: ProjectApiDto): Project {
  const status = toProjectStatus(dto.status);
  return {
    id: dto.id,
    ...(dto.code ? { code: dto.code } : {}),
    ...(dto.clientId ? { client_id: dto.clientId } : {}),
    ...(dto.dealId ? { lead_id: dto.dealId } : {}),
    budget_id: dto.budgetId ?? '',
    name: dto.name,
    address: dto.address || 'Dirección por confirmar',
    client_name: dto.clientName || 'Cliente por confirmar',
    client_phone: dto.clientPhone || '',
    department: dto.department || '',
    city: dto.city || '',
    project_type: dto.projectType || '',
    assigned_user_id: dto.assignedUserId ?? null,
    estimated_end_date: dto.estimatedEndDate ?? null,
    notes: dto.notes || '',
    initial_spaces: Array.isArray(dto.initialSpaces) ? dto.initialSpaces : [],
    status,
    has_contract: dto.hasContract,
    team_count: dto.teamCount,
    total_contract_value: dto.contractValue || dto.initialBudget || 0,
    budget_direct_cost: dto.initialBudget || 0,
    created_at: dto.createdAt,
  };
}

function mapChapter(dto: CostingChapterApiDto): CostingChapter {
  return {
    chapter_id: dto.id,
    name: dto.name,
    order_index: dto.orderIndex,
    base_cost: dto.baseCost,
    change_orders_cost: dto.changeOrdersCost,
    current_budget: dto.currentBudget,
    actual_spent: dto.actualSpent,
    variance: dto.variance,
    utilization_pct: dto.utilizationPct,
    status: dto.status,
  };
}

function mapExpense(dto: ExpenseApiDto): ExpenseRecord {
  return {
    id: dto.id,
    project_id: dto.projectId,
    chapter_id: dto.chapterId ?? '',
    ...(dto.budgetItemId ? { budget_item_id: dto.budgetItemId } : {}),
    concept: dto.concept,
    category: dto.category,
    registered_by: dto.registeredBy,
    amount: dto.amount,
    quantity: typeof dto.quantity === 'number' ? dto.quantity : 1,
    unit: dto.unit || 'un',
    unit_price: typeof dto.unitPrice === 'number' ? dto.unitPrice : dto.amount,
    tax_percentage: typeof dto.taxPercentage === 'number' ? dto.taxPercentage : 0,
    receipt_url: dto.receiptUrl,
    approval_status: dto.approvalStatus ?? 'approved',
    ...(dto.paymentMethod ? { payment_method: dto.paymentMethod } : {}),
    ...(dto.reviewReason ? { review_reason: dto.reviewReason } : {}),
    ...(dto.receiptContentType ? { receipt_content_type: dto.receiptContentType } : {}),
    attachments: (dto.attachments ?? []).map((a) => ({ uri: a.url, name: a.fileName, type: a.contentType })),
    ...(dto.reviewedByName ? { reviewed_by_name: dto.reviewedByName } : {}),
    ...(dto.reviewedAt ? { reviewed_at: dto.reviewedAt } : {}),
    ...(dto.supplierId ? { supplier_id: dto.supplierId } : {}),
    vendor: dto.vendor,
    date: dto.date,
    ...(dto.notes ? { notes: dto.notes } : {}),
    created_at: dto.createdAt,
  };
}

function mapChangeOrder(dto: ChangeOrderApiDto): ChangeOrder {
  return {
    id: dto.id,
    project_id: dto.projectId,
    ...(dto.chapterId ? { chapter_id: dto.chapterId } : {}),
    title: dto.title,
    description: dto.description,
    cost_amount: dto.costAmount,
    sale_amount: dto.saleAmount,
    status: dto.status,
    requested_by: dto.requestedBy,
    ...(dto.approvedAt ? { approved_at: dto.approvedAt } : {}),
    ...(dto.clientSignature ? { client_signature: dto.clientSignature } : {}),
    ...(dto.rejectionComment ? { rejection_comment: dto.rejectionComment } : {}),
    created_at: dto.createdAt,
  };
}

export const costingApi = {
  async listProjects(): Promise<Project[]> {
    const res = await apiRequest<{ items: ProjectApiDto[] }>('/crm/projects', {
      method: 'GET',
      requiresAuth: true,
    });
    return (res.items || []).map(mapProject);
  },

  async createProject(input: {
    name: string;
    clientId?: string;
    address?: string;
    clientName?: string;
    clientPhone?: string;
    department?: string;
    city?: string;
    projectType?: string;
    assignedUserId?: string;
    estimatedEndDate?: string;
    notes?: string;
    initialSpaces?: string[];
    dealId?: string;
    budgetId?: string;
    initialBudget?: number;
  }): Promise<Project> {
    const dto = await apiRequest<ProjectApiDto>('/crm/projects', {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });
    return mapProject(dto);
  },

  async updateProject(
    projectId: string,
    input: {
      clientId?: string | null;
      name?: string;
      address?: string;
      clientName?: string;
      clientPhone?: string;
      department?: string;
      city?: string;
      projectType?: string;
      assignedUserId?: string | null;
      status?: Project['status'];
      initialBudget?: number;
      estimatedEndDate?: string | null;
      notes?: string;
    }
  ): Promise<Project> {
    const dto = await apiRequest<ProjectApiDto>(`/crm/projects/${projectId}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: input,
    });
    return mapProject(dto);
  },

  async deleteProject(projectId: string): Promise<void> {
    await apiRequest<void>(`/crm/projects/${projectId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async getProjectCosting(projectId: string): Promise<ProjectCostingDto> {
    const res = await apiRequest<{
      projectId: string;
      chapters: CostingChapterApiDto[];
      expenses: ExpenseApiDto[];
      changeOrders: ChangeOrderApiDto[];
      summary: {
        totalBudget: number;
        totalSpent: number;
        remaining: number;
        utilizationPct: number;
      };
    }>(`/crm/projects/${projectId}/costing`, {
      method: 'GET',
      requiresAuth: true,
    });
    return {
      projectId: res.projectId,
      chapters: (res.chapters || []).map(mapChapter),
      expenses: (res.expenses || []).map(mapExpense),
      changeOrders: (res.changeOrders || []).map(mapChangeOrder),
      summary: res.summary,
    };
  },

  async createChapter(
    projectId: string,
    input: { name: string; baseCost: number }
  ): Promise<CostingChapter> {
    const dto = await apiRequest<CostingChapterApiDto>(`/crm/projects/${projectId}/chapters`, {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });
    return mapChapter(dto);
  },

  async uploadExpenseReceipt(
    projectId: string,
    input: { uri: string; fileName?: string; mimeType?: string }
  ): Promise<UploadedExpenseReceipt> {
    const formData = new FormData();
    const fileName = input.fileName || `receipt-${Date.now()}.jpg`;
    const mimeType = input.mimeType || 'image/jpeg';

    if (Platform.OS === 'web') {
      const response = await fetch(input.uri);
      const blob = await response.blob();
      formData.append('file', blob, fileName);
    } else {
      formData.append('file', {
        uri: input.uri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);
    }

    return apiRequest<UploadedExpenseReceipt>(
      `/crm/projects/${projectId}/expense-receipts`,
      {
        method: 'POST',
        requiresAuth: true,
        body: formData,
      }
    );
  },

  async createExpense(
    projectId: string,
    input: {
      chapterId?: string;
      budgetItemId?: string | null;
      concept: string;
      category: ExpenseCategory;
      registeredBy: string;
      amount: number;
      quantity?: number;
      unit?: string;
      unitPrice?: number;
      taxPercentage?: number;
      receiptUrl: string;
      attachmentUrls?: string[];
      paymentMethod?: string;
      supplierId?: string;
      vendor: string;
      date: string;
      notes?: string;
      clientRequestId?: string;
    }
  ): Promise<ExpenseRecord> {    const dto = await apiRequest<ExpenseApiDto>(`/crm/projects/${projectId}/expenses`, {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });
    return mapExpense(dto);
  },

  async updateExpense(
    projectId: string,
    expenseId: string,
    input: {
      chapterId?: string;
      budgetItemId?: string | null;
      concept: string;
      category: ExpenseCategory;
      registeredBy: string;
      amount: number;
      quantity?: number;
      unit?: string;
      unitPrice?: number;
      taxPercentage?: number;
      receiptUrl: string;
      attachmentUrls?: string[];
      paymentMethod?: string;
      supplierId?: string;
      vendor: string;
      date: string;
      notes?: string;
    }
  ): Promise<ExpenseRecord> {
    const dto = await apiRequest<ExpenseApiDto>(
      `/crm/projects/${projectId}/expenses/${expenseId}`,
      {
        method: 'PUT',
        requiresAuth: true,
        body: input,
      }
    );
    return mapExpense(dto);
  },

  async deleteExpense(projectId: string, expenseId: string): Promise<void> {
    await apiRequest<void>(`/crm/projects/${projectId}/expenses/${expenseId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async createChangeOrder(
    projectId: string,
    input: {
      chapterId?: string;
      title: string;
      description: string;
      costAmount: number;
      saleAmount: number;
      requestedBy: string;
    }
  ): Promise<ChangeOrder> {
    const dto = await apiRequest<ChangeOrderApiDto>(`/crm/projects/${projectId}/change-orders`, {
      method: 'POST',
      requiresAuth: true,
      body: input,
    });
    return mapChangeOrder(dto);
  },

  async approveChangeOrder(
    projectId: string,
    changeOrderId: string,
    signature: { signerName: string; signerIdNumber: string; clientSignature: string }
  ): Promise<ChangeOrder> {
    const dto = await apiRequest<ChangeOrderApiDto>(
      `/crm/projects/${projectId}/change-orders/${changeOrderId}/approve`,
      {
        method: 'POST',
        requiresAuth: true,
        body: signature,
      }
    );
    return mapChangeOrder(dto);
  },
};
