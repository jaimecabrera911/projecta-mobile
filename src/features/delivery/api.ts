// Actas de entrega de obra: borrador, emisión, adjuntos y PDF.
import { Platform } from 'react-native';
import type { Attachment } from '@/features/costing/attachments';
import { apiRequest, apiRequestBlob } from '@/lib/api-client';
import { deliverBlob } from '@/lib/deliver-file';

export type ActType = 'partial' | 'final';
export type ItemStatus = 'ok' | 'observed' | 'na';

export interface ActItem {
  label: string;
  status: ItemStatus | null;
}

interface ActFields {
  type: ActType;
  deliveryDate: string;
  warrantyMonths: number;
  deliveredByUserId: string;
  receiverName: string;
  receiverIdNumber: string;
  receiverRole: string;
  items: ActItem[];
  observations: string;
  remediationDate: string | null;
}

export type ActInput = ActFields & { attachments: string[] };

/** Cliente de la obra, tal como está vinculado hoy. */
export interface ActClient {
  id: string | null;
  name: string;
  documentType: string | null;
  documentNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  department: string | null;
  linked: boolean;
  contacts: { name: string; jobTitle: string | null }[];
}

export interface DeliveryAct extends ActFields {
  id: string;
  number: string;
  status: 'draft' | 'signed';
  deliveredByName: string | null;
  signedAt: string | null;
  attachments: (Attachment & { url: string; size: number })[];
}

const base = (projectId: string) => `/crm/projects/${encodeURIComponent(projectId)}/delivery-acts`;

export const deliveryApi = {
  list: (projectId: string) =>
    apiRequest<{ items: DeliveryAct[]; draft: DeliveryAct | null; client?: ActClient }>(base(projectId), { requiresAuth: true }),
  saveDraft: (projectId: string, input: ActInput) =>
    apiRequest<DeliveryAct>(`${base(projectId)}/draft`, { method: 'PUT', requiresAuth: true, body: input }),
  emit: (projectId: string, input: ActInput & { contractorSignature: string; clientSignature: string }) =>
    apiRequest<DeliveryAct>(`${base(projectId)}/emit`, { method: 'POST', requiresAuth: true, body: { ...input, accepted: true } }),
  uploadFile: async (projectId: string, file: Attachment) => {
    const form = new FormData();
    if (Platform.OS === 'web') form.append('file', await (await fetch(file.uri)).blob(), file.name);
    else form.append('file', { uri: file.uri, name: file.name, type: file.type } as unknown as Blob);
    return apiRequest<{ url: string }>(`${base(projectId)}/files`, { method: 'POST', requiresAuth: true, body: form });
  },
};

export async function downloadActPdf(projectId: string, act: Pick<DeliveryAct, 'id' | 'number'>): Promise<void> {
  const blob = await apiRequestBlob(`/documents/projects/${encodeURIComponent(projectId)}/delivery-acts/${act.id}.pdf`, {
    method: 'GET',
  });
  await deliverBlob(blob, `${act.number}.pdf`, 'application/pdf');
}
