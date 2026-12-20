import type { BadgeVariant } from '@/components/ui/Badge';
import type { PaymentMilestoneStatus } from './types';

export const PAYMENT_METHODS = [
  'Transferencia',
  'Efectivo',
  'Consignación',
  'Tarjeta',
  'Cheque',
  'Otro',
] as const;

export const PAYMENT_METHOD_OPTIONS = PAYMENT_METHODS.map((value) => ({ value, label: value }));
export const DEFAULT_PAYMENT_METHOD = 'Transferencia';
export const BANK_METHODS: readonly string[] = ['Transferencia', 'Consignación', 'Tarjeta', 'Cheque'];

export const MILESTONE_STATUS_META: Record<
  PaymentMilestoneStatus,
  { label: string; variant: BadgeVariant }
> = {
  pending: { label: 'Pendiente', variant: 'neutral' },
  partial: { label: 'Parcial', variant: 'warning' },
  overdue: { label: 'Vencido', variant: 'danger' },
  collected: { label: 'Cobrado', variant: 'success' },
};
