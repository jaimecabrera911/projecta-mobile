// src/stores/lead-store.ts
// Gestión de Leads / Tratos del CRM de ObraFlow sincronizada con /api/v1/crm/deals y /crm/clients.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import {
  crmApi,
  fromCents,
  type BackendDealStage,
  type CrmClient,
  type CrmDeal,
  type TechnicalSurvey,
} from '@/lib/crm-api';

export type LeadStage =
  | 'new'
  | 'visit_scheduled'
  | 'in_budget'
  | 'proposal_sent'
  | 'negotiation'
  | 'won'
  | 'lost';

export type LeadOrigin = 'web' | 'whatsapp' | 'manual' | 'referido';

export interface VisitPhoto {
  id: string;
  url: string;
  requiresAuth?: boolean;
  caption?: string;
  area: 'Cocina' | 'Baño' | 'Fachada' | 'General' | 'Pisos';
  created_at: string;
}

export interface Lead {
  id: string;
  code?: string;
  clientId?: string;
  branchId?: string;
  branchName?: string;
  dealTitle?: string;
  currency?: string;
  projectId?: string | null;
  assignedUserId?: string | null;
  name: string;
  clientType?: 'person' | 'company';
  documentType?: string;
  taxId?: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  email?: string;
  address: string;
  departmentId?: string;
  cityId?: string;
  city?: string;
  project_type: 'Cocina' | 'Baño' | 'Pintura' | 'Remodelación Total' | 'Comercial' | 'Otro';
  stage: LeadStage;
  origin: LeadOrigin;
  proposal_status?: 'draft' | 'sent' | 'opened' | 'approved' | null;
  estimated_budget?: number;
  notes?: string;
  lost_reason?: string;
  channel_details?: string;
  created_at: string;
  visit_date?: string;
  visit_notes?: string;
  visit_photos: VisitPhoto[];
  visit_photos_count?: number;
}

interface LocalFieldMeta {
  project_type?: Lead['project_type'];
  origin?: LeadOrigin;
  visit_date?: string;
  visit_notes?: string;
  visit_photos?: VisitPhoto[];
}

export const BACKEND_TO_LEAD_STAGE: Record<BackendDealStage, LeadStage> = {
  prospecting: 'new',
  site_visit: 'visit_scheduled',
  budgeting: 'in_budget',
  proposal_sent: 'proposal_sent',
  negotiation: 'negotiation',
  won: 'won',
  lost: 'lost',
};

export const LEAD_TO_BACKEND_STAGE: Record<LeadStage, BackendDealStage> = {
  new: 'prospecting',
  visit_scheduled: 'site_visit',
  in_budget: 'budgeting',
  proposal_sent: 'proposal_sent',
  negotiation: 'negotiation',
  won: 'won',
  lost: 'lost',
};

export const LEAD_STAGES_CONFIG: Record<
  LeadStage,
  { label: string; color: string; bg: string; description: string }
> = {
  new: {
    label: 'Prospección',
    color: '#2563EB',
    bg: '#EFF6FF',
    description: 'Prospecto entrante pendiente de contacto inicial',
  },
  visit_scheduled: {
    label: 'Visita a Terreno',
    color: '#D97706',
    bg: '#FEF3C7',
    description: 'Visita técnica programada para levantamiento',
  },
  in_budget: {
    label: 'En Presupuesto',
    color: '#7C3AED',
    bg: '#F5F3FF',
    description: 'Elaborando partidas y cotización comercial',
  },
  proposal_sent: {
    label: 'Propuesta Enviada',
    color: '#EA580C',
    bg: '#FFF7ED',
    description: 'Oferta económica entregada y en revisión por el cliente',
  },
  negotiation: {
    label: 'Negociación',
    color: '#0284C7',
    bg: '#F0F9FF',
    description: 'Ajuste de alcance, formas de pago y cronograma',
  },
  won: {
    label: 'Ganada',
    color: '#059669',
    bg: '#ECFDF5',
    description: 'Trato adjudicado, listo para convertir a proyecto',
  },
  lost: {
    label: 'Perdida',
    color: '#DC2626',
    bg: '#FEF2F2',
    description: 'No concretada o descartada por el cliente',
  },
};

export const LEAD_ORIGIN_CONFIG: Record<
  LeadOrigin,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  web: {
    label: 'Web Form',
    icon: 'globe-outline',
    color: '#2563EB',
    bg: '#EFF6FF',
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: 'logo-whatsapp',
    color: '#059669',
    bg: '#ECFDF5',
  },
  manual: {
    label: 'En Campo',
    icon: 'flash-outline',
    color: '#D97706',
    bg: '#FEF3C7',
  },
  referido: {
    label: 'Referido',
    icon: 'people-outline',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
};

export const STAGE_ORDER: LeadStage[] = [
  'new',
  'visit_scheduled',
  'in_budget',
  'proposal_sent',
  'negotiation',
  'won',
];

function inferProjectType(title: string): Lead['project_type'] {
  const lower = title.toLowerCase();
  if (lower.includes('cocina')) return 'Cocina';
  if (lower.includes('baño') || lower.includes('bano')) return 'Baño';
  if (lower.includes('pintura')) return 'Pintura';
  if (lower.includes('comercial') || lower.includes('local') || lower.includes('restaurante')) {
    return 'Comercial';
  }
  if (lower.includes('remodel')) return 'Remodelación Total';
  return 'Otro';
}

interface LeadState {
  leads: Lead[];
  localFieldMeta: Record<string, LocalFieldMeta>;

  syncFromCrm: (deals: CrmDeal[], clients: CrmClient[]) => void;
  setDealSurveyData: (dealId: string, survey: TechnicalSurvey) => void;
  setLocalDealMeta: (dealId: string, meta: Partial<LocalFieldMeta>) => void;
  addLead: (
    lead: Omit<Lead, 'id' | 'created_at' | 'visit_photos'> & {
      id?: string;
      created_at?: string;
      origin?: LeadOrigin;
      visit_photos?: VisitPhoto[];
    }
  ) => Lead;
  updateLead: (id: string, updates: Partial<Omit<Lead, 'id' | 'created_at'>>) => void;
  updateLeadStage: (id: string, stage: LeadStage, lost_reason?: string) => void;
  updateLeadVisit: (id: string, visit_date: string, visit_notes: string) => void;
  addVisitPhoto: (leadId: string, photo: Omit<VisitPhoto, 'id' | 'created_at'>) => void;
  deleteLead: (id: string) => void;
  clearCrmLeads: () => void;
}

export const useLeadStore = create<LeadState>()(
  persist(
    (set, get) => ({
      leads: [],
      localFieldMeta: {},

      syncFromCrm: (deals, clients) => {
        const clientById = new Map(clients.map((c) => [c.id, c]));
        const metaMap = get().localFieldMeta;

        const mapped: Lead[] = deals.map((deal) => {
          const client = clientById.get(deal.clientId);
          const meta = metaMap[deal.id] || {};
          const phone =
            client?.phone || client?.primaryContact?.phone || '';
          const email =
            client?.email || client?.primaryContact?.email || undefined;
          const address =
            [client?.address, client?.city].filter(Boolean).join(', ') ||
            deal.branch?.name ||
            'Dirección por confirmar';

          const visitPhotos =
            deal.visitPhotosCount === 0 ? [] : meta.visit_photos || [];

          return {
            id: deal.id,
            ...(deal.code ? { code: deal.code } : {}),
            clientId: deal.clientId,
            branchId: deal.branchId,
            branchName: deal.branch?.name,
            dealTitle: deal.title,
            currency: deal.currency || 'COP',
            projectId: deal.projectId ?? null,
            assignedUserId: deal.assignedUserId ?? null,
            name: client?.name || deal.client?.name || deal.title || 'Trato sin título',
            clientType: client?.clientType,
            documentType: client?.documentType ?? undefined,
            taxId: client?.taxId ?? undefined,
            firstName: client?.firstName ?? undefined,
            lastName: client?.lastName ?? undefined,
            phone,
            email,
            address,
            departmentId: client?.departmentId ?? undefined,
            cityId: client?.cityId ?? undefined,
            city: client?.city ?? undefined,
            project_type: meta.project_type || inferProjectType(deal.title),
            stage: BACKEND_TO_LEAD_STAGE[deal.stage] || 'new',
            origin: deal.origin === 'web' ? 'web' : meta.origin || 'manual',
            proposal_status: deal.proposalStatus ?? null,
            estimated_budget: deal.estimatedValue > 0 ? fromCents(deal.estimatedValue) : undefined,
            notes: deal.notes || undefined,
            lost_reason: deal.lostReason || undefined,
            created_at: deal.createdAt,
            visit_date:
              deal.visitDate ||
              meta.visit_date ||
              (deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : undefined),
            visit_notes: meta.visit_notes,
            visit_photos: visitPhotos,
            visit_photos_count: deal.visitPhotosCount ?? visitPhotos.length,
          };
        });

        set({ leads: mapped });
      },

      setDealSurveyData: (dealId, survey) =>
        set((state) => {
          const mappedPhotos: VisitPhoto[] = (survey.photos || []).map((p) => ({
            id: p.id,
            url: crmApi.getDealSurveyPhotoFileEndpoint(dealId, p.id),
            requiresAuth: true,
            caption: p.caption || undefined,
            area: p.area,
            created_at: p.createdAt,
          }));
          const prevMeta = state.localFieldMeta[dealId] || {};
          return {
            leads: state.leads.map((l) =>
              l.id === dealId
                ? {
                    ...l,
                    visit_date: survey.visitDate ?? undefined,
                    visit_notes: survey.notes ?? undefined,
                    visit_photos: mappedPhotos,
                    visit_photos_count: mappedPhotos.length,
                  }
                : l
            ),
            localFieldMeta: {
              ...state.localFieldMeta,
              [dealId]: {
                ...prevMeta,
                visit_date: survey.visitDate ?? undefined,
                visit_notes: survey.notes ?? undefined,
                visit_photos: mappedPhotos,
              },
            },
          };
        }),

      setLocalDealMeta: (dealId, meta) =>
        set((state) => ({
          localFieldMeta: {
            ...state.localFieldMeta,
            [dealId]: {
              ...(state.localFieldMeta[dealId] || {}),
              ...meta,
            },
          },
        })),

      addLead: (leadData) => {
        const newLead: Lead = {
          ...leadData,
          id: leadData.id || `lead_${Date.now()}`,
          origin: leadData.origin ?? 'manual',
          created_at: leadData.created_at || new Date().toISOString(),
          visit_photos: leadData.visit_photos ?? [],
        };
        set((state) => ({
          leads: [newLead, ...state.leads.filter((l) => l.id !== newLead.id)],
          localFieldMeta: {
            ...state.localFieldMeta,
            [newLead.id]: {
              ...(state.localFieldMeta[newLead.id] || {}),
              project_type: newLead.project_type,
              origin: newLead.origin,
              visit_photos: newLead.visit_photos,
            },
          },
        }));
        return newLead;
      },

      updateLead: (id, updates) =>
        set((state) => ({
          leads: state.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
          localFieldMeta: {
            ...state.localFieldMeta,
            [id]: {
              ...(state.localFieldMeta[id] || {}),
              ...(updates.project_type ? { project_type: updates.project_type } : {}),
              ...(updates.origin ? { origin: updates.origin } : {}),
              ...(updates.visit_date !== undefined ? { visit_date: updates.visit_date } : {}),
              ...(updates.visit_notes !== undefined ? { visit_notes: updates.visit_notes } : {}),
              ...(updates.visit_photos !== undefined ? { visit_photos: updates.visit_photos } : {}),
            },
          },
        })),

      updateLeadStage: (id, stage, lost_reason) =>
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === id ? { ...l, stage, lost_reason: lost_reason ?? l.lost_reason } : l
          ),
        })),

      updateLeadVisit: (id, visit_date, visit_notes) =>
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === id ? { ...l, visit_date, visit_notes, stage: 'visit_scheduled' } : l
          ),
          localFieldMeta: {
            ...state.localFieldMeta,
            [id]: {
              ...(state.localFieldMeta[id] || {}),
              visit_date,
              visit_notes,
            },
          },
        })),

      addVisitPhoto: (leadId, photoData) =>
        set((state) => {
          const newPhoto: VisitPhoto = {
            ...photoData,
            id: `vp_${Date.now()}`,
            created_at: new Date().toISOString(),
          };
          const prevPhotos = state.localFieldMeta[leadId]?.visit_photos || [];
          return {
            leads: state.leads.map((l) =>
              l.id === leadId
                ? { ...l, visit_photos: [...l.visit_photos, newPhoto] }
                : l
            ),
            localFieldMeta: {
              ...state.localFieldMeta,
              [leadId]: {
                ...(state.localFieldMeta[leadId] || {}),
                visit_photos: [...prevPhotos, newPhoto],
              },
            },
          };
        }),

      deleteLead: (id) =>
        set((state) => ({
          leads: state.leads.filter((l) => l.id !== id),
        })),

      clearCrmLeads: () => set({ leads: [] }),
    }),
    {
      name: 'obraflow_lead_storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        localFieldMeta: state.localFieldMeta,
      }),
    }
  )
);
