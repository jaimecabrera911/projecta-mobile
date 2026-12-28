// src/lib/crm-api.ts
// Cliente HTTP tipado para los módulos CRM, Sucursales y Conversión a Proyecto de ObraFlow API (/api/v1/crm/*, /branches).
import { Platform } from 'react-native';
import { apiRequest } from '@/services/api-client';
import type { PaginationMeta } from '@/features/platform/api';

import type { ContactDraft } from '@/features/contacts/types';

export type BackendDealStage =
  | 'prospecting'
  | 'site_visit'
  | 'budgeting'
  | 'proposal_sent'
  | 'negotiation'
  | 'won'
  | 'lost';

export type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected';

export type QuoteUnit = 'm2' | 'm3' | 'kg' | 'ml' | 'pza' | 'glb' | 'ton' | 'dia' | 'mes';

export const QUOTE_UNITS: { value: QuoteUnit; label: string }[] = [
  { value: 'm2', label: 'm² (m2)' },
  { value: 'm3', label: 'm³ (m3)' },
  { value: 'ml', label: 'ml' },
  { value: 'pza', label: 'pza' },
  { value: 'glb', label: 'glb' },
  { value: 'kg', label: 'kg' },
  { value: 'ton', label: 'ton' },
  { value: 'dia', label: 'día' },
  { value: 'mes', label: 'mes' },
];

export type ActivityType = 'call' | 'meeting' | 'site_visit' | 'email' | 'note';

export const ACTIVITY_TYPES: {
  value: ActivityType;
  label: string;
  requiresSchedule: boolean;
}[] = [
  { value: 'call', label: 'Llamada', requiresSchedule: true },
  { value: 'meeting', label: 'Reunión', requiresSchedule: true },
  { value: 'site_visit', label: 'Visita a Obra', requiresSchedule: true },
  { value: 'email', label: 'Correo', requiresSchedule: false },
  { value: 'note', label: 'Nota', requiresSchedule: false },
];

export interface BranchItem {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  isDefault: boolean;
  status: 'active' | 'inactive';
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BranchSummary {
  id: string;
  name: string;
  code: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface City {
  id: string;
  departmentId: string;
  name: string;
}

export interface CrmContact {
  id: string;
  clientId: string;
  name: string;
  jobTitle?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmClient {
  id: string;
  branchId: string;
  branch: BranchSummary;
  name: string;
  clientType?: 'person' | 'company';
  documentType?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  taxId?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  departmentId?: string | null;
  cityId?: string | null;
  notes?: string | null;
  status: 'active' | 'archived';
  dealsCount: number;
  primaryContact?: CrmContact | null;
  contacts?: CrmContact[];
  createdAt: string;
  updatedAt: string;
}

export interface DealClientSummary {
  id: string;
  name: string;
}

export interface CrmDeal {
  proposalStatus?: 'draft' | 'sent' | 'opened' | 'approved' | null;
  origin?: string | null;
  id: string;
  code?: string;
  clientId: string;
  client: DealClientSummary;
  branchId: string;
  branch: BranchSummary;
  title: string;
  projectId?: string | null;
  stage: BackendDealStage;
  currency: string;
  estimatedValue: number; // Centavos (int64)
  expectedCloseDate?: string | null;
  assignedUserId?: string | null;
  lostReason?: string | null;
  notes?: string | null;
  visitDate?: string | null;
  visitPhotosCount?: number;
  coverSurveyPhotoId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SurveyArea = 'Cocina' | 'Baño' | 'Pisos' | 'Fachada' | 'General';

export interface SurveyPhoto {
  id: string;
  dealId: string;
  area: SurveyArea;
  caption?: string | null;
  contentType: string;
  fileSize: number;
  createdAt: string;
}

export interface TechnicalSurvey {
  dealId: string;
  visitDate?: string | null;
  notes?: string | null;
  photos: SurveyPhoto[];
  updatedAt?: string | null;
}

export interface SaveTechnicalSurveyRequest {
  visitDate?: string | null;
  notes?: string | null;
  moveToSiteVisit?: boolean;
}

export interface UploadSurveyPhotoRequest {
  uri: string;
  area: SurveyArea;
  caption?: string;
  fileName?: string;
  mimeType?: string;
}

export interface KanbanStageColumn {
  key: BackendDealStage;
  name: string;
  count: number;
  totalEstimatedValue: number; // Centavos
  deals: CrmDeal[];
}

export interface KanbanResponse {
  stages: KanbanStageColumn[];
}

export interface QuoteItem {
  id: string;
  position: number;
  category: string;
  description: string;
  unit: QuoteUnit;
  quantity: number; // Base x100
  unitPrice: number; // Centavos
  totalPrice: number; // Centavos
}

export interface CrmQuote {
  id: string;
  dealId: string;
  code: string;
  status: QuoteStatus;
  currency: string;
  taxRate: number; // Puntos base 0..10000
  subtotal: number; // Centavos
  taxAmount: number; // Centavos
  total: number; // Centavos
  validUntil?: string | null;
  notes?: string | null;
  items: QuoteItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivity {
  id: string;
  clientId?: string | null;
  dealId?: string | null;
  userId?: string | null;
  type: ActivityType;
  title: string;
  description?: string | null;
  scheduledAt?: string | null;
  completedAt?: string | null;
  resultNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConvertedProject {
  id: string;
  branchId: string;
  clientId: string;
  dealId?: string | null;
  code: string;
  name: string;
  status: string;
  currency: string;
  initialBudget: number; // Centavos
  budgetItemsCount: number;
  startDate?: string | null;
  estimatedEndDate?: string | null;
  createdAt: string;
}

export interface ConvertDealToProjectResponse {
  project: ConvertedProject;
  deal: {
    id: string;
    stage: BackendDealStage;
    projectId: string;
  };
}

export interface CreateClientRequest {
  branchId?: string;
  name: string;
  clientType?: 'person' | 'company';
  documentType?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  taxId?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  departmentId?: string | null;
  cityId?: string | null;
  notes?: string | null;
  contacts?: ContactDraft[] | (Omit<CreateContactRequest, 'isPrimary'> & { isPrimary: boolean })[];
}

export interface UpdateClientRequest {
  branchId?: string;
  name?: string;
  clientType?: 'person' | 'company';
  documentType?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  taxId?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  departmentId?: string | null;
  cityId?: string | null;
  notes?: string | null;
  /** Si se envía, reemplaza la lista completa de contactos. */
  contacts?: ContactDraft[];
}

export interface CreateContactRequest {
  name: string;
  jobTitle?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  isPrimary: boolean;
}

export interface CreateDealRequest {
  clientId: string;
  branchId?: string;
  title: string;
  stage?: BackendDealStage;
  currency?: string;
  estimatedValue?: number; // Centavos
  expectedCloseDate?: string | null;
  assignedUserId?: string | null;
  lostReason?: string;
  notes?: string | null;
}

export interface UpdateDealRequest {
  clientId?: string;
  branchId?: string;
  title?: string;
  stage?: BackendDealStage;
  currency?: string;
  estimatedValue?: number; // Centavos
  expectedCloseDate?: string | null;
  assignedUserId?: string | null;
  lostReason?: string;
  notes?: string | null;
}

export interface QuoteItemInput {
  category: string;
  description: string;
  unit: QuoteUnit;
  quantity: number; // Base x100
  unitPrice: number; // Centavos
}

export interface CreateQuoteRequest {
  code: string;
  currency?: string;
  taxRate?: number; // Puntos base 0..10000
  validUntil?: string | null;
  notes?: string | null;
  items: QuoteItemInput[];
}

export interface UpdateQuoteRequest {
  code?: string;
  currency?: string;
  taxRate?: number;
  validUntil?: string | null;
  notes?: string | null;
  items?: QuoteItemInput[];
}

export interface CreateActivityRequest {
  dealId?: string;
  clientId?: string;
  type: ActivityType;
  title: string;
  description?: string | null;
  scheduledAt?: string | null;
}

export interface ConvertDealToProjectRequest {
  projectCode: string;
  projectName?: string;
  startDate?: string | null;
  estimatedEndDate?: string | null;
}

export type ScheduleTaskStatus = 'pending' | 'in_progress' | 'completed' | 'delayed';

export interface ScheduleTask {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  startDate: string;
  endDate: string;
  progressPct: number;
  status: ScheduleTaskStatus;
  position: number;
  assignee: ScheduleTaskAssignee | null;
  description: string | null;
  comments: ScheduleTaskComment[];
}

export interface ScheduleTaskAssignee {
  id: string;
  name: string;
}

export interface ScheduleTaskComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ScheduleTaskInput {
  parentId?: string | null;
  title: string;
  startDate: string;
  endDate: string;
  progressPct: number;
  status: ScheduleTaskStatus;
  description?: string | null;
  assigneeId?: string | null;
}

// PATCH parcial: solo se envían los campos a cambiar. null limpia description o assigneeId.
export interface UpdateScheduleTaskInput {
  title?: string;
  startDate?: string;
  endDate?: string;
  progressPct?: number;
  status?: ScheduleTaskStatus;
  description?: string | null;
  assigneeId?: string | null;
}

export interface MoveScheduleTaskInput {
  status: ScheduleTaskStatus;
  beforeId: string | null;
}

export interface ProjectScheduleResponse {
  projectId: string;
  items: ScheduleTask[];
}

export function toCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function fromCents(cents?: number | null): number {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return 0;
  return Math.round(cents) / 100;
}

export function toQuantityX100(qty: number): number {
  if (!Number.isFinite(qty) || qty <= 0) return 100;
  return Math.round(qty * 100);
}

export function fromQuantityX100(qtyX100?: number | null): number {
  if (typeof qtyX100 !== 'number' || !Number.isFinite(qtyX100)) return 0;
  return Math.round(qtyX100) / 100;
}

export function formatCurrencyAmount(amount: number, currency = 'COP'): string {
  const code = (currency || 'COP').toUpperCase();
  const safe = Number.isFinite(amount) ? amount : 0;
  if (code === 'COP') {
    return `$${Math.round(safe).toLocaleString('es-CO')}`;
  }
  return `${code} ${safe.toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCents(cents?: number | null, currency = 'COP'): string {
  return formatCurrencyAmount(fromCents(cents), currency);
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== ''
  );
  if (entries.length === 0) return '';
  const searchParams = new URLSearchParams();
  for (const [k, v] of entries) {
    searchParams.append(k, String(v));
  }
  return `?${searchParams.toString()}`;
}

export const crmApi = {
  // --- Sucursales ---
  listBranches(params: { status?: 'active' | 'inactive'; search?: string; page?: number; limit?: number } = {}) {
    const query = buildQuery({
      status: params.status ?? 'active',
      search: params.search?.trim(),
      page: params.page ?? 1,
      limit: params.limit ?? 50,
    });
    return apiRequest<{ data: BranchItem[]; meta: PaginationMeta }>(`/branches${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  // --- Ubicaciones ---
  listDepartments() {
    return apiRequest<Department[]>('/locations/departments', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  listCities(departmentId: string) {
    return apiRequest<City[]>(`/locations/cities${buildQuery({ departmentId })}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  // --- Clientes y Contactos ---
  listClients(params: { branchId?: string; status?: 'active' | 'archived'; search?: string; page?: number; limit?: number } = {}) {
    const query = buildQuery({
      branchId: params.branchId,
      status: params.status ?? 'active',
      search: params.search?.trim(),
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    });
    return apiRequest<{ data: CrmClient[]; meta: PaginationMeta }>(`/crm/clients${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getClient(id: string) {
    return apiRequest<CrmClient>(`/crm/clients/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createClient(payload: CreateClientRequest) {
    return apiRequest<CrmClient>('/crm/clients', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  updateClient(id: string, payload: UpdateClientRequest) {
    return apiRequest<CrmClient>(`/crm/clients/${id}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  addContact(clientId: string, payload: CreateContactRequest) {
    return apiRequest<CrmContact>(`/crm/clients/${clientId}/contacts`, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  deleteContact(clientId: string, contactId: string) {
    return apiRequest<void>(`/crm/clients/${clientId}/contacts/${contactId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Tratos y Kanban ---
  getKanban(branchId?: string) {
    const query = buildQuery({ branchId });
    return apiRequest<KanbanResponse>(`/crm/deals/kanban${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  listDeals(params: {
    branchId?: string;
    clientId?: string;
    stage?: BackendDealStage;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const query = buildQuery({
      branchId: params.branchId,
      clientId: params.clientId,
      stage: params.stage,
      search: params.search?.trim(),
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    });
    return apiRequest<{ data: CrmDeal[]; meta: PaginationMeta }>(`/crm/deals${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getDeal(id: string) {
    return apiRequest<CrmDeal>(`/crm/deals/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createDeal(payload: CreateDealRequest) {
    return apiRequest<CrmDeal>('/crm/deals', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  updateDeal(id: string, payload: UpdateDealRequest) {
    return apiRequest<CrmDeal>(`/crm/deals/${id}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  moveDealStage(id: string, stage: BackendDealStage, lostReason?: string) {
    return apiRequest<CrmDeal>(`/crm/deals/${id}/stage`, {
      method: 'POST',
      requiresAuth: true,
      body: stage === 'lost' ? { stage, lostReason: lostReason?.trim() } : { stage },
    });
  },

  // --- Cotizaciones CRM ---
  listDealQuotes(dealId: string) {
    return apiRequest<{ data: CrmQuote[] }>(`/crm/deals/${dealId}/quotes`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createDealQuote(dealId: string, payload: CreateQuoteRequest) {
    return apiRequest<CrmQuote>(`/crm/deals/${dealId}/quotes`, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  getQuote(id: string) {
    return apiRequest<CrmQuote>(`/crm/quotes/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  updateQuote(id: string, payload: UpdateQuoteRequest) {
    return apiRequest<CrmQuote>(`/crm/quotes/${id}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  changeQuoteStatus(id: string, status: 'sent' | 'approved' | 'rejected') {
    return apiRequest<CrmQuote>(`/crm/quotes/${id}/status`, {
      method: 'POST',
      requiresAuth: true,
      body: { status },
    });
  },

  // --- Actividades ---
  listActivities(params: {
    dealId?: string;
    clientId?: string;
    type?: ActivityType;
    status?: 'pending' | 'completed';
    page?: number;
    limit?: number;
  } = {}) {
    const query = buildQuery({
      dealId: params.dealId,
      clientId: params.clientId,
      type: params.type,
      status: params.status,
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    });
    return apiRequest<{ data: CrmActivity[]; meta: PaginationMeta }>(`/crm/activities${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createActivity(payload: CreateActivityRequest) {
    return apiRequest<CrmActivity>('/crm/activities', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  completeActivity(id: string, resultNotes?: string) {
    const clean = resultNotes?.trim();
    return apiRequest<CrmActivity>(`/crm/activities/${id}/complete`, {
      method: 'POST',
      requiresAuth: true,
      body: clean ? { resultNotes: clean } : {},
    });
  },

  deleteActivity(id: string) {
    return apiRequest<void>(`/crm/activities/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Levantamiento Técnico y Fotos ---
  getDealSurvey(dealId: string) {
    return apiRequest<TechnicalSurvey>(`/crm/deals/${dealId}/survey`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  saveDealSurvey(dealId: string, payload: SaveTechnicalSurveyRequest) {
    return apiRequest<TechnicalSurvey>(`/crm/deals/${dealId}/survey`, {
      method: 'PUT',
      requiresAuth: true,
      body: payload,
    });
  },

  getDealSurveyPhotoFileEndpoint(dealId: string, photoId: string) {
    return `/crm/deals/${dealId}/survey/photos/${photoId}/file`;
  },

  async uploadDealSurveyPhoto(dealId: string, input: UploadSurveyPhotoRequest) {
    const formData = new FormData();
    formData.append('area', input.area);
    if (input.caption?.trim()) {
      formData.append('caption', input.caption.trim());
    }

    const fileName = input.fileName || `survey-${Date.now()}.jpg`;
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

    return apiRequest<SurveyPhoto>(`/crm/deals/${dealId}/survey/photos`, {
      method: 'POST',
      requiresAuth: true,
      body: formData,
    });
  },

  deleteDealSurveyPhoto(dealId: string, photoId: string) {
    return apiRequest<void>(`/crm/deals/${dealId}/survey/photos/${photoId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Conversión a Proyecto ---
  convertDealToProject(dealId: string, payload: ConvertDealToProjectRequest) {
    return apiRequest<ConvertDealToProjectResponse>(`/crm/deals/${dealId}/convert-to-project`, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  getProjectSchedule(projectId: string) {
    return apiRequest<ProjectScheduleResponse>(`/crm/projects/${projectId}/schedule`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createProjectScheduleTask(projectId: string, payload: ScheduleTaskInput) {
    return apiRequest<ScheduleTask>(`/crm/projects/${projectId}/schedule`, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  updateProjectScheduleTask(projectId: string, taskId: string, payload: UpdateScheduleTaskInput) {
    return apiRequest<ScheduleTask>(`/crm/projects/${projectId}/schedule/${taskId}`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  deleteProjectScheduleTask(projectId: string, taskId: string) {
    return apiRequest<void>(`/crm/projects/${projectId}/schedule/${taskId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  moveProjectScheduleTask(projectId: string, taskId: string, payload: MoveScheduleTaskInput) {
    return apiRequest<ProjectScheduleResponse>(`/crm/projects/${projectId}/schedule/${taskId}/move`, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },
};
