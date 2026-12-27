export type PaymentMilestoneStatus = 'pending' | 'partial' | 'overdue' | 'collected';
export type PaymentDueMode = 'none' | 'signing' | 'date' | 'calendar_days';

export interface PaymentMilestone {
  id: string;
  description: string;
  percentage: number;
  expectedAmount: number;
  paidAmount: number;
  balance: number;
  dueDate: string | null;
  dueMode: PaymentDueMode;
  status: PaymentMilestoneStatus;
  order: number;
}

export interface PaymentRecord {
  id: string;
  projectId: string;
  amount: number;
  method: string;
  date: string;
  reference: string | null;
  bankId: string | null;
  bankName: string | null;
  bankAccountId?: string | null;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface Bank {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PaymentsProjectInfo {
  id: string;
  code: string;
  name: string;
  address: string;
  clientName: string;
  status: string;
  currency: string;
  hasBudget: boolean;
  hasAgreements: boolean;
}

export interface PaymentsOverviewItem {
  project: PaymentsProjectInfo;
  contractTotal: number;
  totalPaid: number;
  pendingBalance: number;
  overdueAmount: number;
  creditBalance: number;
  progressPercentage: number;
  overdueCount: number;
  nextDueDate: string | null;
  paymentCount: number;
}

export interface PaymentsProjectDetail {
  project: PaymentsProjectInfo;
  contractTotal: number;
  totalPaid: number;
  pendingBalance: number;
  overdueAmount: number;
  creditBalance: number;
  progressPercentage: number;
  milestones: PaymentMilestone[];
  payments: PaymentRecord[];
}

export interface PaymentsOverviewResponse {
  items: PaymentsOverviewItem[];
}

export interface CreatePaymentPayload {
  amount: number;
  method: string;
  date?: string;
  reference?: string | null;
  bankId?: string | null;
  bankAccountId?: string | null;
}

export interface UpdatePaymentPayload {
  amount?: number;
  method?: string;
  date?: string;
  reference?: string | null;
  bankId?: string | null;
  bankAccountId?: string | null;
}
