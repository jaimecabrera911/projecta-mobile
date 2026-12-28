import { apiRequest } from '@/lib/api-client';
import { byName } from '@/lib/search';

export interface PaymentMethod {
  id: string;
  name: string;
  requiresBank: boolean;
  isActive: boolean;
  sortOrder: number;
}

export type AccountType = 'savings' | 'checking';

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'savings', label: 'Ahorros' },
  { value: 'checking', label: 'Corriente' },
];

export interface BankAccount {
  id: string;
  bankId: string;
  bankName: string;
  accountType: AccountType;
  accountNumber: string;
  isActive: boolean;
  supplierId: string | null;
}

export const accountTitle = (a: BankAccount) =>
  `${a.bankName} · ${a.accountType === 'savings' ? 'Ahorros' : 'Corriente'} ${a.accountNumber}`;

const auth = { requiresAuth: true } as const;

export const paymentMethodsApi = {
  list: () => apiRequest<{ data: PaymentMethod[] }>('/payment-methods', { method: 'GET', ...auth }).then((r) => r.data.sort(byName)),
  create: (body: { name: string; requiresBank: boolean }) => apiRequest<PaymentMethod>('/payment-methods', { method: 'POST', body, ...auth }),
  update: (id: string, body: Partial<Pick<PaymentMethod, 'name' | 'requiresBank' | 'isActive'>>) =>
    apiRequest<PaymentMethod>(`/payment-methods/${id}`, { method: 'PATCH', body, ...auth }),
  remove: (id: string) => apiRequest<void>(`/payment-methods/${id}`, { method: 'DELETE', ...auth }),
};

/** Sin proveedor son las cuentas de la empresa. */
export const bankAccountsApi = (supplierId?: string) => {
  const base = supplierId ? `/suppliers/${supplierId}/bank-accounts` : '/bank-accounts';
  return {
    list: () => apiRequest<{ data: BankAccount[] }>(base, { method: 'GET', ...auth }).then((r) => r.data),
    create: (body: { bankId: string; accountType: AccountType; accountNumber: string }) =>
      apiRequest<BankAccount>(base, { method: 'POST', body, ...auth }),
    update: (id: string, body: Partial<Pick<BankAccount, 'bankId' | 'accountType' | 'accountNumber' | 'isActive'>>) =>
      apiRequest<BankAccount>(`${base}/${id}`, { method: 'PATCH', body, ...auth }),
    remove: (id: string) => apiRequest<void>(`${base}/${id}`, { method: 'DELETE', ...auth }),
  };
};
