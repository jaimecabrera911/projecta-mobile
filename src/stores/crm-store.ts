// src/stores/crm-store.ts
// Store centralizado para el módulo CRM integrado con ObraFlow API (/branches, /crm/clients, /crm/deals, /crm/quotes, /crm/activities).
import { create } from 'zustand';
import { ApiError } from '@/lib/api-client';
import {
  crmApi,
  fromCents,
  toCents,
  type ActivityType,
  type BackendDealStage,
  type BranchItem,
  type ConvertDealToProjectRequest,
  type ConvertDealToProjectResponse,
  type CreateActivityRequest,
  type CreateClientRequest,
  type CreateContactRequest,
  type CreateDealRequest,
  type CreateQuoteRequest,
  type CrmActivity,
  type CrmClient,
  type CrmDeal,
  type CrmQuote,
  type SaveTechnicalSurveyRequest,
  type SurveyPhoto,
  type TechnicalSurvey,
  type UpdateClientRequest,
  type UpdateDealRequest,
  type UpdateQuoteRequest,
  type UploadSurveyPhotoRequest,
} from '@/lib/crm-api';
import { useLeadStore } from '@/stores/lead-store';
import { useProjectStore } from '@/stores/project-store';

export interface CrmState {
  branches: BranchItem[];
  clients: CrmClient[];
  deals: CrmDeal[];
  activities: CrmActivity[];
  quotesByDeal: Record<string, CrmQuote[]>;
  surveysByDeal: Record<string, TechnicalSurvey>;
  selectedBranchId: string; // '' = todas las sucursales

  loading: boolean;
  refreshing: boolean;
  surveyLoading: boolean;
  error: string | null;
  lastSyncedAt: string | null;

  setSelectedBranchId: (branchId: string) => void;
  fetchCRMData: (opts?: {
    branchId?: string;
    canViewBranches?: boolean;
    canViewClients?: boolean;
    canViewDeals?: boolean;
    canViewActivities?: boolean;
    silent?: boolean;
  }) => Promise<void>;

  createClient: (payload: CreateClientRequest) => Promise<CrmClient>;
  updateClient: (id: string, payload: UpdateClientRequest) => Promise<CrmClient>;
  addClientContact: (clientId: string, payload: CreateContactRequest) => Promise<void>;
  deleteClientContact: (clientId: string, contactId: string) => Promise<void>;

  createDeal: (payload: CreateDealRequest) => Promise<CrmDeal>;
  /** Alta completa de un prospecto: cliente (+ contacto primario) y trato en la etapa inicial. */
  createLead: (payload: CreateLeadRequest) => Promise<{ client: CrmClient; deal: CrmDeal }>;
  updateDeal: (id: string, payload: UpdateDealRequest) => Promise<CrmDeal>;
  moveDealStage: (id: string, stage: BackendDealStage, lostReason?: string) => Promise<CrmDeal>;

  fetchDealQuotes: (dealId: string) => Promise<CrmQuote[]>;
  createQuote: (dealId: string, payload: CreateQuoteRequest) => Promise<CrmQuote>;
  updateQuote: (quoteId: string, dealId: string, payload: UpdateQuoteRequest) => Promise<CrmQuote>;
  changeQuoteStatus: (
    quoteId: string,
    dealId: string,
    status: 'sent' | 'approved' | 'rejected'
  ) => Promise<CrmQuote>;

  fetchActivities: (params?: {
    dealId?: string;
    clientId?: string;
    type?: ActivityType;
    status?: 'pending' | 'completed';
  }) => Promise<CrmActivity[]>;
  createActivity: (payload: CreateActivityRequest) => Promise<CrmActivity>;
  completeActivity: (id: string, resultNotes?: string) => Promise<CrmActivity>;
  deleteActivity: (id: string) => Promise<void>;

  fetchDealSurvey: (dealId: string) => Promise<TechnicalSurvey>;
  saveDealSurvey: (dealId: string, payload: SaveTechnicalSurveyRequest) => Promise<TechnicalSurvey>;
  uploadDealSurveyPhoto: (dealId: string, input: UploadSurveyPhotoRequest) => Promise<SurveyPhoto>;
  deleteDealSurveyPhoto: (dealId: string, photoId: string) => Promise<void>;

  convertDealToProject: (
    dealId: string,
    payload: ConvertDealToProjectRequest
  ) => Promise<ConvertDealToProjectResponse>;

  reset: () => void;
}

export function getCrmErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      return err.details.map((d) => d.message).join('. ');
    }
    return err.message;
  }
  return fallback;
}

export interface CreateLeadRequest {
  /** Persona: nombres + apellidos compuestos; empresa: razón social. */
  name: string;
  clientType?: 'person' | 'company';
  documentType?: string | null;
  taxId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  departmentId?: string | null;
  cityId?: string | null;
  notes?: string | null;
  /** Etapa inicial del trato en el backend. */
  stage?: BackendDealStage;
  /** Tipo de proyecto (campo local del app, se guarda en las notas del trato). */
  projectType?: string;
  /** Canal de origen (campo local del app, se guarda en las notas del trato). */
  origin?: string;
  /** Presupuesto estimado en pesos (se convierte a centavos). */
  estimatedBudget?: number;
  branchId?: string;
}

function syncLeads(deals: CrmDeal[], clients: CrmClient[]) {
  useLeadStore.getState().syncFromCrm(deals, clients);
}

export const useCrmStore = create<CrmState>((set, get) => ({
  branches: [],
  clients: [],
  deals: [],
  activities: [],
  quotesByDeal: {},
  surveysByDeal: {},
  selectedBranchId: '',

  loading: false,
  refreshing: false,
  surveyLoading: false,
  error: null,
  lastSyncedAt: null,

  setSelectedBranchId: (branchId) => {
    set({ selectedBranchId: branchId });
  },

  fetchCRMData: async (opts = {}) => {
    const branchId = opts.branchId !== undefined ? opts.branchId : get().selectedBranchId;
    const canViewBranches = opts.canViewBranches !== false;
    const canViewClients = opts.canViewClients !== false;
    const canViewDeals = opts.canViewDeals !== false;
    const canViewActivities = opts.canViewActivities !== false;

    set({
      loading: !opts.silent,
      refreshing: Boolean(opts.silent),
      error: null,
    });

    try {
      const [branchesRes, clientsRes, kanbanRes, activitiesRes] = await Promise.all([
        canViewBranches
          ? crmApi.listBranches({ status: 'active', limit: 50 }).catch(() => ({ data: [] as BranchItem[] }))
          : Promise.resolve({ data: [] as BranchItem[] }),
        canViewClients
          ? crmApi.listClients({
              branchId: branchId || undefined,
              status: 'active',
              limit: 100,
            })
          : Promise.resolve({ data: [] as CrmClient[] }),
        canViewDeals
          ? crmApi.getKanban(branchId || undefined)
          : Promise.resolve({ stages: [] }),
        canViewActivities
          ? crmApi.listActivities({ limit: 100 }).catch(() => ({ data: [] as CrmActivity[] }))
          : Promise.resolve({ data: [] as CrmActivity[] }),
      ]);

      const deals = kanbanRes.stages.flatMap((stageCol) => stageCol.deals || []);
      const clients = clientsRes.data || [];

      syncLeads(deals, clients);

      set({
        branches: branchesRes.data || [],
        clients,
        deals,
        activities: activitiesRes.data || [],
        loading: false,
        refreshing: false,
        error: null,
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (err) {
      set({
        loading: false,
        refreshing: false,
        error: getCrmErrorMessage(err, 'No se pudo cargar la información del CRM.'),
      });
    }
  },

  createClient: async (payload) => {
    const created = await crmApi.createClient(payload);
    const nextClients = [created, ...get().clients];
    set({ clients: nextClients });
    syncLeads(get().deals, nextClients);
    return created;
  },

  updateClient: async (id, payload) => {
    const updated = await crmApi.updateClient(id, payload);
    const nextClients = get().clients.map((c) => (c.id === id ? updated : c));
    set({ clients: nextClients });
    syncLeads(get().deals, nextClients);
    return updated;
  },

  addClientContact: async (clientId, payload) => {
    await crmApi.addContact(clientId, payload);
    const refreshed = await crmApi.getClient(clientId);
    const nextClients = get().clients.map((c) => (c.id === clientId ? refreshed : c));
    set({ clients: nextClients });
    syncLeads(get().deals, nextClients);
  },

  deleteClientContact: async (clientId, contactId) => {
    await crmApi.deleteContact(clientId, contactId);
    const refreshed = await crmApi.getClient(clientId);
    const nextClients = get().clients.map((c) => (c.id === clientId ? refreshed : c));
    set({ clients: nextClients });
    syncLeads(get().deals, nextClients);
  },

  createDeal: async (payload) => {
    const created = await crmApi.createDeal(payload);
    const nextDeals = [created, ...get().deals];
    set({ deals: nextDeals });
    syncLeads(nextDeals, get().clients);
    return created;
  },

  /**
   * Alta de prospecto en el backend:
   * 1. POST /crm/clients  -> crea el cliente con contacto primario (teléfono).
   * 2. POST /crm/deals    -> crea el trato en la etapa inicial del embudo.
   * Si el cliente ya existe (mismo nombre), se reutiliza el primero encontrado.
   */
  createLead: async (payload) => {
    const stage = payload.stage ?? 'prospecting';
    const clientName = payload.name.trim();
    const phone = payload.phone.trim();

    const notesParts: string[] = [];
    if (payload.projectType) notesParts.push(`Tipo de proyecto: ${payload.projectType}`);
    if (payload.origin) notesParts.push(`Canal de origen: ${payload.origin}`);
    const baseNotes = payload.notes?.trim();
    if (baseNotes) notesParts.unshift(baseNotes);
    const notes = notesParts.length > 0 ? notesParts.join(' | ') : null;

    const existing = get().clients.find(
      (c) => c.name.trim().toLowerCase() === clientName.toLowerCase()
    );

    let client: CrmClient;
    if (existing) {
      client = existing;
    } else {
      client = await crmApi.createClient({
        branchId: payload.branchId,
        name: clientName,
        clientType: payload.clientType,
        documentType: payload.documentType ?? null,
        taxId: payload.taxId ?? null,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        phone,
        email: payload.email ?? null,
         address: payload.address ?? null,
         city: payload.city ?? null,
         departmentId: payload.departmentId ?? null,
         cityId: payload.cityId ?? null,
         notes: notes ?? null,
        contacts:
          phone || payload.email
            ? [
                {
                  name: clientName,
                  phone: phone || null,
                  email: payload.email ?? null,
                  isPrimary: true,
                },
              ]
            : [],
      });
    }

    const deal = await crmApi.createDeal({
      clientId: client.id,
      branchId: payload.branchId,
      title: `${clientName} - ${payload.projectType ?? 'Proyecto por definir'}`.slice(0, 150),
      stage,
      currency: 'COP',
      estimatedValue:
        payload.estimatedBudget && payload.estimatedBudget > 0
          ? toCents(payload.estimatedBudget)
          : undefined,
      notes: notes ?? null,
    });

    const nextClients = existing
      ? get().clients
      : [client, ...get().clients];
    const nextDeals = [deal, ...get().deals];
    set({ clients: nextClients, deals: nextDeals });
    syncLeads(nextDeals, nextClients);
    return { client, deal };
  },

  updateDeal: async (id, payload) => {
    const updated = await crmApi.updateDeal(id, payload);
    const nextDeals = get().deals.map((d) => (d.id === id ? updated : d));
    set({ deals: nextDeals });
    syncLeads(nextDeals, get().clients);
    return updated;
  },

  // Actualización optimista: la tarjeta cambia de columna al instante y, si el backend
  // rechaza el cambio, el trato vuelve a su estado anterior y se relanza el error.
  moveDealStage: async (id, stage, lostReason) => {
    const previous = get().deals.find((d) => d.id === id);
    if (previous) {
      const optimistic = get().deals.map((d) => (d.id === id ? { ...d, stage } : d));
      set({ deals: optimistic });
      syncLeads(optimistic, get().clients);
    }
    try {
      const updated = await crmApi.moveDealStage(id, stage, lostReason);
      const nextDeals = get().deals.map((d) => (d.id === id ? updated : d));
      set({ deals: nextDeals });
      syncLeads(nextDeals, get().clients);
      return updated;
    } catch (err) {
      if (previous) {
        const reverted = get().deals.map((d) => (d.id === id ? previous : d));
        set({ deals: reverted });
        syncLeads(reverted, get().clients);
      }
      throw err;
    }
  },

  fetchDealQuotes: async (dealId) => {
    const res = await crmApi.listDealQuotes(dealId);
    const quotes = res.data || [];
    set((state) => ({
      quotesByDeal: {
        ...state.quotesByDeal,
        [dealId]: quotes,
      },
    }));
    return quotes;
  },

  createQuote: async (dealId, payload) => {
    const created = await crmApi.createDealQuote(dealId, payload);
    set((state) => ({
      quotesByDeal: {
        ...state.quotesByDeal,
        [dealId]: [created, ...(state.quotesByDeal[dealId] || [])],
      },
    }));
    return created;
  },

  updateQuote: async (quoteId, dealId, payload) => {
    const updated = await crmApi.updateQuote(quoteId, payload);
    set((state) => ({
      quotesByDeal: {
        ...state.quotesByDeal,
        [dealId]: (state.quotesByDeal[dealId] || []).map((q) => (q.id === quoteId ? updated : q)),
      },
    }));
    return updated;
  },

  changeQuoteStatus: async (quoteId, dealId, status) => {
    const updated = await crmApi.changeQuoteStatus(quoteId, status);
    const nextDeals =
      status === 'approved'
        ? get().deals.map((d) => (d.id === dealId ? { ...d, estimatedValue: updated.total } : d))
        : get().deals;
    set((state) => ({
      deals: nextDeals,
      quotesByDeal: {
        ...state.quotesByDeal,
        [dealId]: (state.quotesByDeal[dealId] || []).map((q) => (q.id === quoteId ? updated : q)),
      },
    }));
    if (status === 'approved') {
      syncLeads(nextDeals, get().clients);
    }
    return updated;
  },

  fetchActivities: async (params = {}) => {
    const res = await crmApi.listActivities({ limit: 100, ...params });
    const list = res.data || [];
    if (!params.dealId && !params.clientId && !params.type && !params.status) {
      set({ activities: list });
    }
    return list;
  },

  createActivity: async (payload) => {
    const created = await crmApi.createActivity(payload);
    set((state) => ({
      activities: [created, ...state.activities],
    }));
    return created;
  },

  completeActivity: async (id, resultNotes) => {
    const updated = await crmApi.completeActivity(id, resultNotes);
    set((state) => ({
      activities: state.activities.map((a) => (a.id === id ? updated : a)),
    }));
    return updated;
  },

  deleteActivity: async (id) => {
    await crmApi.deleteActivity(id);
    set((state) => ({
      activities: state.activities.filter((a) => a.id !== id),
    }));
  },

  fetchDealSurvey: async (dealId) => {
    set({ surveyLoading: true });
    try {
      const survey = await crmApi.getDealSurvey(dealId);
      set((state) => ({
        surveysByDeal: {
          ...state.surveysByDeal,
          [dealId]: survey,
        },
        deals: state.deals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                visitDate: survey.visitDate ?? null,
                visitPhotosCount: survey.photos.length,
                coverSurveyPhotoId: survey.photos[0]?.id ?? null,
              }
            : d
        ),
      }));
      useLeadStore.getState().setDealSurveyData(dealId, survey);
      return survey;
    } finally {
      set({ surveyLoading: false });
    }
  },

  saveDealSurvey: async (dealId, payload) => {
    const survey = await crmApi.saveDealSurvey(dealId, payload);
    const nextDeals = get().deals.map((d) =>
      d.id === dealId
        ? {
            ...d,
            visitDate: survey.visitDate ?? null,
            visitPhotosCount: survey.photos.length,
            coverSurveyPhotoId: survey.photos[0]?.id ?? null,
            stage:
              payload.moveToSiteVisit && d.stage === 'prospecting'
                ? ('site_visit' as const)
                : d.stage,
          }
        : d
    );
    set((state) => ({
      deals: nextDeals,
      surveysByDeal: {
        ...state.surveysByDeal,
        [dealId]: survey,
      },
    }));
    syncLeads(nextDeals, get().clients);
    useLeadStore.getState().setDealSurveyData(dealId, survey);
    return survey;
  },

  uploadDealSurveyPhoto: async (dealId, input) => {
    const photo = await crmApi.uploadDealSurveyPhoto(dealId, input);
    const currentLead = useLeadStore.getState().leads.find((l) => l.id === dealId);
    const existing = get().surveysByDeal[dealId] || {
      dealId,
      visitDate: currentLead?.visit_date ?? null,
      notes: currentLead?.visit_notes ?? null,
      photos: [],
    };
    const nextSurvey: TechnicalSurvey = {
      ...existing,
      photos: [...existing.photos, photo],
    };
    const nextDeals = get().deals.map((d) =>
      d.id === dealId
        ? {
            ...d,
            visitPhotosCount: nextSurvey.photos.length,
            coverSurveyPhotoId: nextSurvey.photos[0]?.id ?? null,
          }
        : d
    );
    set((state) => ({
      deals: nextDeals,
      surveysByDeal: {
        ...state.surveysByDeal,
        [dealId]: nextSurvey,
      },
    }));
    useLeadStore.getState().setDealSurveyData(dealId, nextSurvey);
    return photo;
  },

  deleteDealSurveyPhoto: async (dealId, photoId) => {
    await crmApi.deleteDealSurveyPhoto(dealId, photoId);
    const currentLead = useLeadStore.getState().leads.find((l) => l.id === dealId);
    const existing = get().surveysByDeal[dealId] || {
      dealId,
      visitDate: currentLead?.visit_date ?? null,
      notes: currentLead?.visit_notes ?? null,
      photos: [],
    };
    const nextPhotos = existing.photos.filter((p) => p.id !== photoId);
    const nextSurvey: TechnicalSurvey = {
      ...existing,
      photos: nextPhotos,
    };
    const nextDeals = get().deals.map((d) =>
      d.id === dealId
        ? {
            ...d,
            visitPhotosCount: nextPhotos.length,
            coverSurveyPhotoId: nextPhotos[0]?.id ?? null,
          }
        : d
    );
    set((state) => ({
      deals: nextDeals,
      surveysByDeal: {
        ...state.surveysByDeal,
        [dealId]: nextSurvey,
      },
    }));
    useLeadStore.getState().setDealSurveyData(dealId, nextSurvey);
  },

  convertDealToProject: async (dealId, payload) => {
    const res = await crmApi.convertDealToProject(dealId, payload);
    const nextDeals = get().deals.map((d) =>
      d.id === dealId
        ? { ...d, stage: res.deal.stage, projectId: res.deal.projectId }
        : d
    );
    set({ deals: nextDeals });
    syncLeads(nextDeals, get().clients);

    // Sincronizar también en el selector de obras activas de la cabecera
    const client = get().clients.find((c) => c.id === res.project.clientId);
    useProjectStore.getState().addProject({
      id: res.project.id,
      lead_id: dealId,
      budget_id: `crm_${res.project.id}`,
      name: `${res.project.code} · ${res.project.name}`,
      address: client?.address || client?.city || 'Obra convertida desde CRM',
      client_name: client?.name || 'Cliente CRM',
      status: 'active',
      total_contract_value: fromCents(res.project.initialBudget),
      budget_direct_cost: fromCents(res.project.initialBudget),
    });
    void useProjectStore.getState().fetchProjects();

    return res;
  },

  reset: () => {
    set({
      branches: [],
      clients: [],
      deals: [],
      activities: [],
      quotesByDeal: {},
      surveysByDeal: {},
      selectedBranchId: '',
      loading: false,
      refreshing: false,
      surveyLoading: false,
      error: null,
      lastSyncedAt: null,
    });
    useLeadStore.getState().clearCrmLeads();
  },
}));
