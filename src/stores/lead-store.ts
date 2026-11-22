// src/stores/lead-store.ts
// Gestión de Leads de ObraFlow: Captura rápida (<15s), Formulario Web (HU-02) y Tablero Kanban (HU-03).
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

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
  caption?: string;
  area: 'Cocina' | 'Baño' | 'Fachada' | 'General' | 'Pisos';
  created_at: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  address: string;
  project_type: 'Cocina' | 'Baño' | 'Pintura' | 'Remodelación Total' | 'Comercial' | 'Otro';
  stage: LeadStage;
  origin: LeadOrigin;
  estimated_budget?: number;
  notes?: string;
  lost_reason?: string;
  channel_details?: string;
  created_at: string;
  visit_date?: string;
  visit_notes?: string;
  visit_photos: VisitPhoto[];
}

export const LEAD_STAGES_CONFIG: Record<
  LeadStage,
  { label: string; color: string; bg: string; description: string }
> = {
  new: {
    label: 'Nuevo Lead',
    color: '#2563EB',
    bg: '#EFF6FF',
    description: 'Prospecto entrante pendiente de contacto inicial',
  },
  visit_scheduled: {
    label: 'Visita Agendada',
    color: '#D97706',
    bg: '#FEF3C7',
    description: 'Visita técnica programada para levantamiento',
  },
  in_budget: {
    label: 'En Presupuesto',
    color: '#7C3AED',
    bg: '#F5F3FF',
    description: 'Elaborando partidas y APUs en el estimador',
  },
  proposal_sent: {
    label: 'Propuesta Enviada',
    color: '#EA580C',
    bg: '#FFF7ED',
    description: 'Oferta comercial entregada y en revisión por el cliente',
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
    description: 'Propuesta firmada con éxito, lista para arrancar obra',
  },
  lost: {
    label: 'Perdida',
    color: '#DC2626',
    bg: '#FEF2F2',
    description: 'No concretada o declinada por el cliente',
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

export const INITIAL_LEADS: Lead[] = [
  {
    id: 'lead_01',
    name: 'Arq. Mariana Silva',
    phone: '+57 312 456 7890',
    address: 'Calle 127 # 15-40 Apto 502, Bogotá',
    project_type: 'Remodelación Total',
    stage: 'visit_scheduled',
    origin: 'whatsapp',
    channel_details: 'Chat directo de WhatsApp',
    estimated_budget: 45000000,
    notes: 'Remodelación de 95m2, cambio de pisos a porcelanato y cocina abierta tipo loft.',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    visit_date: '2026-11-24',
    visit_notes: 'Acceso por portería vehicular. Portero avisa previamente.',
    visit_photos: [
      {
        id: 'vp_1',
        url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80',
        caption: 'Sala y cocina abierta tipo loft con piso para cambio',
        area: 'Cocina',
        created_at: new Date().toISOString(),
      },
      {
        id: 'vp_2',
        url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
        caption: 'Muebles actuales de cocina para remodelación',
        area: 'Cocina',
        created_at: new Date().toISOString(),
      },
      {
        id: 'vp_3',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
        caption: 'Pisos para cambio a porcelanato',
        area: 'Pisos',
        created_at: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'lead_02',
    name: 'Dr. Roberto Mendoza',
    phone: '+57 300 987 6543',
    address: 'Carrera 7 # 82-20, Bogotá',
    project_type: 'Baño',
    stage: 'new',
    origin: 'web',
    channel_details: 'Formulario Web Campaña Google Ads',
    estimated_budget: 12000000,
    notes: 'Cambio de tubería antigua galvanizada a PVC y nuevo enchape.',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    visit_photos: [
      {
        id: 'vp_web_mendoza',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
        caption: 'Foto enviada desde el formulario web: Baño principal con enchape fisurado',
        area: 'Baño',
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
  },
  {
    id: 'lead_03',
    name: 'Restaurante Cacao & Leña',
    phone: '+57 315 222 3344',
    address: 'Calle 93 # 12-14, Bogotá',
    project_type: 'Comercial',
    stage: 'proposal_sent',
    origin: 'referido',
    channel_details: 'Recomendado por Arq. Silva',
    estimated_budget: 85000000,
    notes: 'Adecuación de cocina industrial, trampa de grasas y campana extractora.',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    visit_photos: [],
  },
  {
    id: 'lead_04',
    name: 'Ing. Andrés Botero',
    phone: '+57 310 555 7891',
    address: 'Calle 100 # 19-61, Bogotá',
    project_type: 'Cocina',
    stage: 'in_budget',
    origin: 'web',
    channel_details: 'Enlace público compartido en Instagram',
    estimated_budget: 28000000,
    notes: 'Requiere cambio de mesón a cuarzo blanco calacatta y muebles altos RH.',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    visit_photos: [
      {
        id: 'vp_web_botero',
        url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
        caption: 'Foto de cocina actual subida por el cliente',
        area: 'Cocina',
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
    ],
  },
];

interface LeadState {
  leads: Lead[];
  addLead: (lead: Omit<Lead, 'id' | 'created_at' | 'visit_photos'> & {
    origin?: LeadOrigin;
    visit_photos?: VisitPhoto[];
  }) => Lead;
  updateLead: (id: string, updates: Partial<Omit<Lead, 'id' | 'created_at'>>) => void;
  updateLeadStage: (id: string, stage: LeadStage, lost_reason?: string) => void;
  advanceLeadStage: (id: string) => LeadStage | null;
  updateLeadVisit: (id: string, visit_date: string, visit_notes: string) => void;
  addVisitPhoto: (leadId: string, photo: Omit<VisitPhoto, 'id' | 'created_at'>) => void;
  simulateWebLead: () => Lead;
  deleteLead: (id: string) => void;
  resetLeads: () => void;
}

export const useLeadStore = create<LeadState>()(
  persist(
    (set, get) => ({
      leads: INITIAL_LEADS,
      addLead: (leadData) => {
        const newLead: Lead = {
          ...leadData,
          id: `lead_${Date.now()}`,
          origin: leadData.origin ?? 'manual',
          created_at: new Date().toISOString(),
          visit_photos: leadData.visit_photos ?? [],
        };
        set((state) => ({ leads: [newLead, ...state.leads] }));
        return newLead;
      },
      updateLead: (id, updates) =>
        set((state) => ({
          leads: state.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
        })),
      updateLeadStage: (id, stage, lost_reason) =>
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === id ? { ...l, stage, lost_reason: lost_reason ?? l.lost_reason } : l
          ),
        })),
      advanceLeadStage: (id) => {
        const currentLead = get().leads.find((l) => l.id === id);
        if (!currentLead) return null;
        const currentIndex = STAGE_ORDER.indexOf(currentLead.stage);
        if (currentIndex >= 0 && currentIndex < STAGE_ORDER.length - 1) {
          const nextStage = STAGE_ORDER[currentIndex + 1];
          set((state) => ({
            leads: state.leads.map((l) => (l.id === id ? { ...l, stage: nextStage } : l)),
          }));
          return nextStage;
        }
        return null;
      },
      updateLeadVisit: (id, visit_date, visit_notes) =>
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === id ? { ...l, visit_date, visit_notes, stage: 'visit_scheduled' } : l
          ),
        })),
      addVisitPhoto: (leadId, photoData) =>
        set((state) => ({
          leads: state.leads.map((l) =>
            l.id === leadId
              ? {
                  ...l,
                  visit_photos: [
                    ...l.visit_photos,
                    {
                      ...photoData,
                      id: `vp_${Date.now()}`,
                      created_at: new Date().toISOString(),
                    },
                  ],
                }
              : l
          ),
        })),
      simulateWebLead: () => {
        const samplePool = [
          {
            name: 'Camila Torres',
            phone: '+57 311 890 1234',
            address: 'Transversal 23 # 95-10 Apto 301, Bogotá',
            type: 'Cocina' as const,
            budget: 24000000,
            notes: 'Solicitud web: Deseo cotizar remodelación de cocina integral con isla en cuarzo.',
            area: 'Cocina' as const,
            photoUrl:
              'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
          },
          {
            name: 'Felipe Restrepo',
            phone: '+57 301 444 8920',
            address: 'Carrera 15 # 118-30, Bogotá',
            type: 'Baño' as const,
            budget: 11500000,
            notes: 'Formulario web: Cambio de tina por ducha walk-in y nicho iluminado.',
            area: 'Baño' as const,
            photoUrl:
              'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
          },
          {
            name: 'Ing. Tatiana Morales',
            phone: '+57 320 678 9911',
            address: 'Calle 140 # 11-45, Bogotá',
            type: 'Remodelación Total' as const,
            budget: 65000000,
            notes: 'Landing page Instagram: Apartamento de 85m2 para remodelar por completo.',
            area: 'General' as const,
            photoUrl:
              'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80',
          },
        ];
        const sample = samplePool[Math.floor(Math.random() * samplePool.length)];
        const newLead: Lead = {
          id: `lead_web_${Date.now()}`,
          name: sample.name,
          phone: sample.phone,
          address: sample.address,
          project_type: sample.type,
          stage: 'new',
          origin: 'web',
          channel_details: 'Formulario Web ObraFlow (Redes / Enlace Público)',
          estimated_budget: sample.budget,
          notes: sample.notes,
          created_at: new Date().toISOString(),
          visit_photos: [
            {
              id: `vp_web_${Date.now()}`,
              url: sample.photoUrl,
              caption: 'Foto adjunta enviada por el cliente desde el formulario web',
              area: sample.area,
              created_at: new Date().toISOString(),
            },
          ],
        };
        set((state) => ({ leads: [newLead, ...state.leads] }));
        return newLead;
      },
      deleteLead: (id) =>
        set((state) => ({
          leads: state.leads.filter((l) => l.id !== id),
        })),
      resetLeads: () => set({ leads: INITIAL_LEADS }),
    }),
    {
      name: 'obraflow_lead_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
