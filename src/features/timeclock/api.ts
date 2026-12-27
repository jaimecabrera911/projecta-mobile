// Reloj de horas: marcas de entrada/salida por obra, aprobación y costo de mano de obra.
import { apiRequest, apiRequestBlob } from '@/lib/api-client';

export type EntryStatus = 'open' | 'pending' | 'approved';

export interface TimeEntry {
  id: string;
  projectId: string;
  projectName: string;
  userId: string;
  userName: string;
  clockInAt: string;
  clockOutAt: string | null;
  breakMinutes: number;
  note: string | null;
  status: EntryStatus;
  /** no_gps_in, no_gps_out, clock_skew, auto_closed */
  flags: string[];
  hours: number | null;
  hasPhotoIn: boolean;
  hasPhotoOut: boolean;
  inLocation: { lat: number; lng: number } | null;
  outLocation: { lat: number; lng: number } | null;
  /** Solo con timeclock.costs.view (RN-001). */
  hourlyCost?: number | null;
  cost?: number | null;
}

export interface MarkPayload {
  lat?: number;
  lng?: number;
  deviceAt?: string;
  /** JPEG/PNG/WebP en base64 (<= 1 MB); opcional. */
  photoBase64?: string;
}

export interface CostSummary {
  people: { userId: string; name: string; hours: number; cost: number; withoutRate: boolean }[];
  totalHours: number;
  totalCost: number;
}

export interface MemberRate {
  userId: string;
  name: string;
  hourlyCost: number | null;
}

const auth = { requiresAuth: true } as const;
const qs = (p: Record<string, string | undefined>) => {
  const q = Object.entries(p).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v as string)}`).join('&');
  return q ? `?${q}` : '';
};

export const timeclockApi = {
  clockIn: (projectId: string, m: MarkPayload) =>
    apiRequest<TimeEntry>('/timeclock/clock-in', { method: 'POST', body: { projectId, ...m }, ...auth }),
  clockOut: (m: MarkPayload) => apiRequest<TimeEntry>('/timeclock/clock-out', { method: 'POST', body: m, ...auth }),
  open: () => apiRequest<{ entry: TimeEntry | null }>('/timeclock/open', auth),
  mine: (from?: string) => apiRequest<{ items: TimeEntry[] }>(`/timeclock/mine${qs({ from })}`, auth),
  byProject: (projectId: string, status?: EntryStatus, range: { from?: string; to?: string } = {}) =>
    apiRequest<{ items: TimeEntry[] }>(`/timeclock/projects/${projectId}/entries${qs({ status, ...range })}`, auth),
  approve: (id: string) => apiRequest<TimeEntry>(`/timeclock/entries/${id}/approve`, { method: 'POST', ...auth }),
  adjust: (id: string, body: { clockInAt?: string; clockOutAt?: string; breakMinutes?: number; note?: string }) =>
    apiRequest<TimeEntry>(`/timeclock/entries/${id}`, { method: 'PATCH', body, ...auth }),
  exportCsv: (projectId: string) =>
    apiRequestBlob(`/timeclock/projects/${projectId}/export.csv`, { accept: 'text/csv' }),
  cost: (projectId: string) => apiRequest<CostSummary>(`/timeclock/projects/${projectId}/cost`, auth),
  rates: () => apiRequest<{ items: MemberRate[] }>('/timeclock/rates', auth),
  setRate: (userId: string, hourlyCost: number | null) =>
    apiRequest<MemberRate>(`/timeclock/rates/${userId}`, { method: 'PUT', body: { hourlyCost }, ...auth }),
};

export const photoEndpoint = (entryId: string, kind: 'in' | 'out') => `/timeclock/entries/${entryId}/photo/${kind}`;
