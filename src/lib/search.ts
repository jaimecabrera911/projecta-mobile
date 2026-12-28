// Búsqueda sin tildes ni mayúsculas en varios campos a la vez.
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function matchesSearch(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = plain(query.trim());
  return !q || plain(fields.filter(Boolean).join(' ')).includes(q);
}

/** Un proveedor se muestra con sus dos nombres, para reconocerlo por cualquiera. */
export const supplierTitle = (s: { name: string; tradeName?: string | null }) =>
  s.tradeName ? `${s.name} · ${s.tradeName}` : s.name;

/** Orden alfabético en español: ignora tildes y mayúsculas. */
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
