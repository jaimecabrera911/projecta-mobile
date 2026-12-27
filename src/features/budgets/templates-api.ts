// Plantillas propias de presupuesto (/budget-templates): compartidas por la empresa.
import { apiRequest } from '@/services/api-client';
import type { BudgetTemplate } from '@/stores/budget-store';
import { fromChapterDto, toChapterPayload, type BudgetChapterApiDto } from './api';

interface TemplateApiDto {
  id: string;
  name: string;
  description?: string;
  projectType: BudgetTemplate['project_type'];
  taxScheme: BudgetTemplate['tax_scheme'];
  percentages: {
    adminPercentage: number;
    contingencyPercentage: number;
    utilityPercentage: number;
    vatPercentage: number;
    sellerCommissionPercentage: number;
  };
  chapters: BudgetChapterApiDto[];
  createdAt?: string;
}

function fromDto(dto: TemplateApiDto): BudgetTemplate {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? '',
    project_type: dto.projectType,
    tax_scheme: dto.taxScheme,
    admin_percentage: dto.percentages.adminPercentage,
    contingency_percentage: dto.percentages.contingencyPercentage,
    utility_percentage: dto.percentages.utilityPercentage,
    vat_percentage: dto.percentages.vatPercentage,
    seller_commission_percentage: dto.percentages.sellerCommissionPercentage,
    chapters: (dto.chapters || []).map(fromChapterDto),
    created_at: dto.createdAt ?? new Date().toISOString(),
    is_custom: true,
  };
}

const toBody = (t: BudgetTemplate) => ({
  name: t.name,
  description: t.description,
  projectType: t.project_type,
  taxScheme: t.tax_scheme,
  percentages: {
    adminPercentage: t.admin_percentage,
    contingencyPercentage: t.contingency_percentage,
    utilityPercentage: t.utility_percentage,
    vatPercentage: t.vat_percentage,
    sellerCommissionPercentage: t.seller_commission_percentage,
  },
  chapters: t.chapters.map(toChapterPayload),
});

export const templatesApi = {
  async list(): Promise<BudgetTemplate[]> {
    const res = await apiRequest<{ data: TemplateApiDto[] }>('/budget-templates', { requiresAuth: true });
    return (res.data || []).map(fromDto);
  },
  create: (t: BudgetTemplate) =>
    apiRequest<TemplateApiDto>('/budget-templates', { method: 'POST', requiresAuth: true, body: { id: t.id, ...toBody(t) } }),
  update: (t: BudgetTemplate) =>
    apiRequest<TemplateApiDto>(`/budget-templates/${t.id}`, { method: 'PUT', requiresAuth: true, body: toBody(t) }),
  remove: (id: string) => apiRequest<void>(`/budget-templates/${id}`, { method: 'DELETE', requiresAuth: true }),
};
