// src/lib/payment-agreements.ts
// Acuerdos de pago de un presupuesto: hitos con porcentaje y vencimiento
// (al firmar, fecha fija o N días calendario calculados desde la firma).
import type { BudgetPaymentAgreement, PaymentAgreementDueMode } from '@/stores/budget-store';

export const DEFAULT_PAYMENT_AGREEMENTS: BudgetPaymentAgreement[] = [
  {
    id: 'pa_anticipo',
    description: 'Anticipo al firmar para compra y acopio de materiales',
    percentage: 40,
    due_mode: 'signing',
  },
  {
    id: 'pa_avance',
    description: 'Contra avance al terminar mampostería y cielos rasos',
    percentage: 40,
    due_mode: 'none',
  },
  {
    id: 'pa_entrega',
    description: 'A la entrega a satisfacción y firma de acta de entrega',
    percentage: 20,
    due_mode: 'none',
  },
];

/** Normaliza acuerdos guardados con la convención anterior (días comerciales) a días calendario. */
function normalizeAgreement(raw: BudgetPaymentAgreement): BudgetPaymentAgreement {
  const legacy = raw as BudgetPaymentAgreement & { commercial_days?: number };
  const rawMode = raw.due_mode as string | undefined;
  const dueMode: PaymentAgreementDueMode | undefined =
    rawMode === 'commercial_days' ? 'calendar_days' : raw.due_mode;
  const days = raw.calendar_days ?? legacy.commercial_days;
  return {
    id: raw.id,
    description: raw.description,
    percentage: raw.percentage,
    ...(dueMode ? { due_mode: dueMode } : {}),
    ...(raw.due_date ? { due_date: raw.due_date } : {}),
    ...(days != null ? { calendar_days: days } : {}),
  };
}

export function resolvePaymentAgreements(
  agreements?: BudgetPaymentAgreement[] | null,
): BudgetPaymentAgreement[] {
  if (agreements && agreements.length > 0) return agreements.map(normalizeAgreement);
  return DEFAULT_PAYMENT_AGREEMENTS.map((a) => ({ ...a }));
}

export function sumPaymentPercentages(agreements: BudgetPaymentAgreement[]): number {
  const total = agreements.reduce(
    (acc, a) => acc + (Number.isFinite(a.percentage) ? a.percentage : 0),
    0,
  );
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

export function isValidPaymentAgreements(agreements: BudgetPaymentAgreement[]): boolean {
  if (agreements.length === 0) return false;
  const allNamed = agreements.every((a) => a.description.trim().length > 0);
  const allPercentagesValid = agreements.every(
    (a) => Number.isFinite(a.percentage) && a.percentage > 0 && a.percentage <= 100,
  );
  return allNamed && allPercentagesValid && Math.abs(sumPaymentPercentages(agreements) - 100) < 0.01;
}

export function paymentAgreementAmount(percentage: number, grandTotal: number): number {
  const safePct = Number.isFinite(percentage) ? percentage : 0;
  const safeTotal = Number.isFinite(grandTotal) ? grandTotal : 0;
  return Math.round(((safeTotal * safePct) / 100 + Number.EPSILON) * 100) / 100;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso?: string | null): Date | null {
  const match = ISO_DATE_RE.exec((iso ?? '').trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Fecha calendario en Colombia (America/Bogota, UTC-5 sin horario de verano). */
function toBogotaIsoDate(date: Date): string {
  const shifted = new Date(date.getTime() - 5 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Fecha base del convenio: la firma de la propuesta o, si aún no se firma, hoy en Colombia. */
export function getAgreementBaseDate(signedAt?: string | null): string {
  if (signedAt) {
    const parsed = new Date(signedAt);
    if (!Number.isNaN(parsed.getTime())) return toBogotaIsoDate(parsed);
  }
  return toBogotaIsoDate(new Date());
}

/** Suma N días calendario (corridos) a una fecha ISO. */
export function addCalendarDays(startIso: string, days: number): string | null {
  const start = parseIsoDate(startIso);
  if (!start || !Number.isFinite(days)) return null;
  const result = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  result.setDate(result.getDate() + Math.trunc(days));
  return toIsoDate(result);
}

function addMonthsClamped(startIso: string, months: number): string | null {
  const start = parseIsoDate(startIso);
  if (!start) return null;
  const totalMonths = start.getFullYear() * 12 + start.getMonth() + Math.trunc(months);
  const year = Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const day = Math.min(start.getDate(), lastDay);
  return toIsoDate(new Date(year, month, day));
}

/**
 * Suma un plazo en días comerciales: cada bloque de 30 días equivale a un mes calendario
 * (conserva el día del mes) y los días sueltos se suman como días calendario.
 */
export function addAgreementTerm(startIso: string, days: number): string | null {
  if (!Number.isFinite(days) || days < 0) return null;
  const whole = Math.trunc(days);
  const months = Math.floor(whole / 30);
  const remainingDays = whole % 30;
  const afterMonths = addMonthsClamped(startIso, months);
  if (!afterMonths) return null;
  return remainingDays === 0 ? afterMonths : addCalendarDays(afterMonths, remainingDays);
}

/** Días calendario transcurridos entre dos fechas ISO (negativo si end < start). */
export function countCalendarDays(startIso: string, endIso: string): number | null {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return null;
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endUtc - startUtc) / 86_400_000);
}

export function resolveAgreementDueDate(
  agreement: BudgetPaymentAgreement,
  baseIso: string,
): string | null {
  const mode: PaymentAgreementDueMode = agreement.due_mode ?? 'none';
  if (mode === 'signing') return parseIsoDate(baseIso) ? baseIso : null;
  if (mode === 'date') return parseIsoDate(agreement.due_date) ? agreement.due_date! : null;
  if (mode === 'calendar_days') {
    const days = agreement.calendar_days;
    if (typeof days !== 'number' || !Number.isFinite(days) || days < 0) return null;
    return addAgreementTerm(baseIso, days);
  }
  return null;
}

export function formatAgreementDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return date.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function describeAgreementSchedule(
  agreement: BudgetPaymentAgreement,
  baseIso: string,
): string | null {
  const mode: PaymentAgreementDueMode = agreement.due_mode ?? 'none';
  if (mode === 'none') return null;
  const due = resolveAgreementDueDate(agreement, baseIso);
  if (mode === 'signing') {
    return due ? `Al firmar · ${formatAgreementDate(due)}` : 'Al firmar';
  }
  if (mode === 'calendar_days') {
    const days = agreement.calendar_days;
    if (typeof days !== 'number' || !Number.isFinite(days) || days < 0) return null;
    const label = `${days} ${days === 1 ? 'día calendario' : 'días calendario'}`;
    return due ? `${label} · ${formatAgreementDate(due)}` : label;
  }
  if (mode === 'date') {
    return due ? `Vence ${formatAgreementDate(due)}` : null;
  }
  return null;
}
