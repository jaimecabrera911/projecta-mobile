// Cliente HTTP del módulo de Cobros (/api/v1/payments).
import { byName } from '@/lib/search';
import { apiRequest, apiRequestBlob } from '@/lib/api-client';
import { deliverBlob } from '@/lib/deliver-file';
import type {
  Bank,
  CreatePaymentPayload,
  PaymentRecord,
  PaymentsOverviewResponse,
  PaymentsProjectDetail,
  UpdatePaymentPayload,
} from './types';

const path = (projectId: string) => `/payments/projects/${encodeURIComponent(projectId)}`;

export const paymentsApi = {
  overview: () =>
    apiRequest<PaymentsOverviewResponse>('/payments/overview', {
      method: 'GET',
      requiresAuth: true,
    }),

  projectDetail: (projectId: string) =>
    apiRequest<PaymentsProjectDetail>(path(projectId), {
      method: 'GET',
      requiresAuth: true,
    }),

  create: (projectId: string, body: CreatePaymentPayload) =>
    apiRequest<PaymentRecord>(`${path(projectId)}/payments`, {
      method: 'POST',
      requiresAuth: true,
      body,
    }),

  update: (projectId: string, paymentId: string, body: UpdatePaymentPayload) =>
    apiRequest<PaymentRecord>(`${path(projectId)}/payments/${encodeURIComponent(paymentId)}`, {
      method: 'PATCH',
      requiresAuth: true,
      body,
    }),

  void: (projectId: string, paymentId: string, reason: string) =>
    apiRequest<PaymentRecord>(
      `${path(projectId)}/payments/${encodeURIComponent(paymentId)}/void`,
      { method: 'POST', requiresAuth: true, body: { reason } },
    ),

  downloadStatement: async (projectId: string, projectName: string) => {
    const blob = await apiRequestBlob(`${path(projectId)}/statement.pdf`);
    await deliverBlob(blob, `Estado-de-cuenta-${projectName}.pdf`, 'application/pdf');
  },
};

export const banksApi = {
  list: () =>
    apiRequest<{ data: Bank[] }>('/banks', { method: 'GET', requiresAuth: true }).then(
      (res) => (res.data ?? []).sort(byName),
    ),

  create: (name: string) =>
    apiRequest<Bank>('/banks', {
      method: 'POST',
      requiresAuth: true,
      body: { name, isActive: true },
    }),

  update: (id: string, body: { name: string; isActive: boolean }) =>
    apiRequest<Bank>(`/banks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      requiresAuth: true,
      body,
    }),

  delete: (id: string) =>
    apiRequest<void>(`/banks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      requiresAuth: true,
    }),
};

export const listPaymentsOverview = paymentsApi.overview;
export const getProjectPaymentsDetail = paymentsApi.projectDetail;
export const createPayment = paymentsApi.create;
export const updatePayment = paymentsApi.update;
export const voidPayment = paymentsApi.void;
export const downloadProjectStatementPdf = paymentsApi.downloadStatement;
export const listBanks = banksApi.list;
export const createBank = banksApi.create;
export const updateBank = banksApi.update;
export const deleteBank = banksApi.delete;
