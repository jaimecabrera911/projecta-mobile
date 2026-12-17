// src/features/users/member-areas.ts
// Áreas organizacionales del miembro (independientes del rol/permisos). Espejo de MEMBER_AREAS del backend.
export type MemberArea = 'administrativa' | 'ventas' | 'mano_de_obra';

export const MEMBER_AREA_LABELS: Record<MemberArea, string> = {
  administrativa: 'Administrativa',
  ventas: 'Ventas',
  mano_de_obra: 'Mano de obra',
};

/** Áreas que pueden ser responsables de un trato del CRM. */
export const CRM_ASSIGNEE_AREAS: MemberArea[] = ['ventas', 'administrativa'];

export function memberAreaLabel(area: MemberArea | null | undefined): string | null {
  return area ? MEMBER_AREA_LABELS[area] : null;
}
