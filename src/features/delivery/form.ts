// Estado inicial y requisitos del acta.
import { toLocalDate } from '@/lib/date';
import type { ActInput, DeliveryAct } from './api';

export const DEFAULT_ITEMS = [
  'Acabados arquitectónicos, pintura y carpintería',
  'Instalaciones hidráulicas, sanitarias y pruebas de presión',
  'Instalaciones eléctricas, tableros y certificación técnica',
  'Limpieza general de obra y retiro de escombros',
  'Entrega de planos récord, manuales y garantías',
];

export function initialAct(draft: DeliveryAct | null, clientName: string, finalAllowed: boolean): ActInput {
  const type = draft?.type ?? (finalAllowed ? 'final' : 'partial');
  return {
    type: finalAllowed ? type : 'partial',
    deliveryDate: draft?.deliveryDate || toLocalDate(),
    warrantyMonths: draft?.warrantyMonths ?? 12,
    deliveredByUserId: draft?.deliveredByUserId || '',
    receiverName: draft?.receiverName || clientName,
    receiverIdNumber: draft?.receiverIdNumber || '',
    receiverRole: draft?.receiverRole || '',
    items: draft?.items?.length ? draft.items : DEFAULT_ITEMS.map((label) => ({ label, status: null })),
    observations: draft?.observations || '',
    remediationDate: draft?.remediationDate ?? null,
    attachments: [],
  };
}

export const hasText = (html: string) => html.replace(/<[^>]*>|&nbsp;|\s/g, '') !== '';

/** Lo que falta para emitir, en el orden del formulario. */
export function missingToEmit(act: ActInput, signatures: { contractor: string | null; client: string | null }, accepted: boolean): string[] {
  const observed = act.items.some((i) => i.status === 'observed');
  const pending = act.items.filter((i) => !i.status).length;
  return [
    !act.deliveredByUserId && 'quién entrega',
    !act.receiverName.trim() && 'quién recibe',
    !act.receiverIdNumber.trim() && 'documento de quien recibe',
    pending > 0 && `${pending} puntos por verificar`,
    observed && !hasText(act.observations) && 'observaciones',
    observed && !act.remediationDate && 'plazo de subsanación',
    !signatures.contractor && 'firma del contratista',
    !signatures.client && 'firma del cliente',
    !accepted && 'la declaración de conformidad',
  ].filter((x): x is string => Boolean(x));
}
