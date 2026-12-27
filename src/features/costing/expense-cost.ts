import { round2 } from '@/lib/budget-math';

export interface ExpenseCostInput {
  quantity: number;
  unitPrice: number;
  taxEnabled?: boolean;
  taxPercentage?: number;
}

export interface ExpenseCostBreakdown {
  quantity: number;
  unitPrice: number;
  taxPercentage: number;
  subtotal: number;
  taxAmount: number;
  total: number;
}

/** COP sin decimales: ignora separadores de miles y símbolos. */
export function parseCurrencyInput(value: string): number {
  const digits = (value || '').replace(/[^\d]/g, '');
  const parsed = parseFloat(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Cantidad o porcentaje con punto o coma decimal. */
export function parseDecimalInput(value: string): number {
  const cleaned = (value || '')
    .trim()
    .replace(',', '.')
    .replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function calcExpenseCostBreakdown(
  input: ExpenseCostInput
): ExpenseCostBreakdown {
  const quantity =
    Number.isFinite(input.quantity) && input.quantity > 0 ? input.quantity : 0;
  const unitPrice =
    Number.isFinite(input.unitPrice) && input.unitPrice > 0 ? input.unitPrice : 0;
  const rawTax = input.taxEnabled ? Number(input.taxPercentage) : 0;
  const taxPercentage =
    Number.isFinite(rawTax) && rawTax > 0 ? rawTax : 0;
  const subtotal = round2(quantity * unitPrice);
  const taxAmount = round2((subtotal * taxPercentage) / 100);
  const total = round2(subtotal + taxAmount);
  return { quantity, unitPrice, taxPercentage, subtotal, taxAmount, total };
}
