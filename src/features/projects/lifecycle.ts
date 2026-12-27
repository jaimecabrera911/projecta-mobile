// Ciclo de vida de la obra. El servidor valida las transiciones; aquí solo se presentan.
export type ProjectStatus =
  | 'study' | 'approved' | 'planning' | 'active' | 'paused' | 'review' | 'completed' | 'liquidated' | 'cancelled';

type Variant = 'success' | 'warning' | 'secondary' | 'primary' | 'danger';

export const PROJECT_STATUS: Record<ProjectStatus, { code: string; label: string; phase: string; variant: Variant }> = {
  study: { code: 'EST', label: 'En estudio / Licitación', phase: 'Pre-contractual', variant: 'secondary' },
  approved: { code: 'APR', label: 'Aprobado / Adjudicado', phase: 'Pre-contractual', variant: 'primary' },
  planning: { code: 'PLN', label: 'Planificado / Por iniciar', phase: 'Pre-construcción', variant: 'primary' },
  active: { code: 'EJE', label: 'En ejecución', phase: 'Construcción', variant: 'success' },
  paused: { code: 'SUS', label: 'Suspendido', phase: 'Construcción', variant: 'warning' },
  review: { code: 'REV', label: 'En revisión / Subsanación', phase: 'Cierre técnico', variant: 'warning' },
  completed: { code: 'TER', label: 'Terminado / Entregado', phase: 'Cierre técnico', variant: 'success' },
  liquidated: { code: 'LIQ', label: 'Liquidado / Cerrado', phase: 'Cierre financiero', variant: 'secondary' },
  cancelled: { code: 'CAN', label: 'Cancelado', phase: 'Excepción', variant: 'danger' },
};

export const STATUS_IDS = Object.keys(PROJECT_STATUS) as ProjectStatus[];

export const toProjectStatus = (value: string | undefined): ProjectStatus =>
  value && value in PROJECT_STATUS ? (value as ProjectStatus) : 'active';

/** Siguientes estados posibles y el documento o hito que respalda el cambio. La entrega (TER) va por el acta firmada. */
export const NEXT_STEPS: Record<ProjectStatus, { to: ProjectStatus; action: string; milestone: string }[]> = {
  study: [{ to: 'approved', action: 'Aprobar', milestone: 'Aprobación de la oferta o solicitud' }],
  approved: [{ to: 'planning', action: 'Planificar', milestone: 'Contrato u orden de compra' }],
  planning: [{ to: 'active', action: 'Iniciar obra', milestone: 'Acta de Inicio' }],
  active: [
    { to: 'review', action: 'Pasar a revisión', milestone: '100 % de actividades físicas' },
    { to: 'paused', action: 'Suspender', milestone: 'Acta de Suspensión' },
  ],
  paused: [{ to: 'active', action: 'Reiniciar', milestone: 'Acta de Reinicio' }],
  review: [{ to: 'active', action: 'Devolver a ejecución', milestone: 'Observaciones de la revisión' }],
  completed: [{ to: 'liquidated', action: 'Liquidar', milestone: 'Acta de Liquidación' }],
  liquidated: [],
  cancelled: [],
};

export const canCancel = (status: ProjectStatus) => !['completed', 'liquidated', 'cancelled'].includes(status);
