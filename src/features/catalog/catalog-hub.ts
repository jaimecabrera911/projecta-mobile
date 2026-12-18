// src/features/catalog/catalog-hub.ts
// Etiquetas y formateo del catálogo unificado de insumos y acabados.
import type {
  CatalogEntry,
  CatalogGroup,
  CatalogKind,
  CatalogOfferEntry,
  OfferAvailability,
} from '@/lib/catalog-api';

export const KIND_LABELS: Record<CatalogKind, string> = {
  insumo: 'Insumo',
  acabado: 'Acabado',
};

export const AVAILABILITY_LABELS: Record<OfferAvailability, string> = {
  in_stock: 'En stock',
  on_request: 'Bajo pedido',
  out_of_stock: 'Agotado',
};

/** $ 188.000 (es-CO, sin decimales). */
export function formatCop(value: number): string {
  const digits = String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$ ${digits}`;
}

export function priceRangeLabel(entry: CatalogEntry): string | null {
  if (entry.priceMin === undefined || entry.priceMax === undefined) return null;
  return entry.priceMin === entry.priceMax
    ? formatCop(entry.priceMin)
    : `${formatCop(entry.priceMin)} \u2013 ${formatCop(entry.priceMax)}`;
}

export function leadTimeLabel(days?: number): string {
  if (days === undefined) return 'Sin dato';
  if (days <= 1) return '24 horas';
  return `${days} días`;
}

export function minOrderLabel(qty: number | undefined, unit: string): string {
  if (!qty) return 'Sin mínimo';
  return `${qty} ${unit}`;
}

export function availabilityLabel(offer: CatalogOfferEntry): string {
  if (offer.availability === 'in_stock' && offer.stockQuantity !== undefined) {
    return `${AVAILABILITY_LABELS.in_stock} (${offer.stockQuantity})`;
  }
  return AVAILABILITY_LABELS[offer.availability];
}

/** "Tableros / Estructura" */
export function groupLabel(entry: CatalogEntry): string {
  return entry.groupPath || [entry.groupName, entry.subgroup].filter(Boolean).join(' / ') || 'Sin agrupar';
}

/** Línea de especificación: marca y color, y el acabado debajo. */
export function specLines(entry: CatalogEntry): { primary: string; secondary?: string } {
  const primary = [entry.brand, entry.color].filter(Boolean).join(' \u00b7 ');
  return { primary: primary || '\u2014', secondary: entry.finish };
}

/** Hijos directos de un nodo (o raíces si parentId es null), activos y aplicables al tipo. */
export function childrenOf(
  groups: CatalogGroup[],
  parentId: string | null,
  kind?: CatalogKind | 'all'
): CatalogGroup[] {
  return groups
    .filter(
      (g) =>
        g.parentId === parentId &&
        g.isActive &&
        (!kind || kind === 'all' || g.kind === null || g.kind === kind)
    )
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
}

/** Ids del nodo y de todos sus descendientes. */
export function descendantIds(groups: CatalogGroup[], id: string): Set<string> {
  const out = new Set<string>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const g of groups) {
      if (g.parentId && out.has(g.parentId) && !out.has(g.id)) {
        out.add(g.id);
        grew = true;
      }
    }
  }
  return out;
}

/** Ruta desde la raíz hasta el nodo (vacía si no existe). */
export function ancestorPath(groups: CatalogGroup[], id: string): CatalogGroup[] {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const path: CatalogGroup[] = [];
  let cur = byId.get(id);
  for (let i = 0; cur && i < 10; i++) {
    path.unshift(cur);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  return path;
}
