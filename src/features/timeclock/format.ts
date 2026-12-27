const FLAG_LABELS: Record<string, string> = {
  no_gps_in: 'Entrada sin GPS',
  no_gps_out: 'Salida sin GPS',
  clock_skew: 'Hora del dispositivo distinta',
  auto_closed: 'Cierre automático: revisar salida',
  photo_failed: 'La foto no se pudo guardar',
};

export const flagLabel = (flag: string) => FLAG_LABELS[flag] ?? flag;

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export const fmtHours = (h: number | null) => (h === null ? 'En curso' : `${h.toFixed(2)} h`);

export const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

/** Duración transcurrida "2 h 05 min" desde un instante ISO. */
export function elapsedLabel(fromIso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.floor((now - new Date(fromIso).getTime()) / 60_000));
  return `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')} min`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO -> "AAAA-MM-DD HH:mm" en hora local (formato de los campos de corrección). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "AAAA-MM-DD HH:mm" (hora local) -> ISO, o null si no es válido. */
export function parseLocalInput(text: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** "Hoy", "Ayer" o "lun., 14 dic." para una clave AAAA-MM-DD. */
export function dayLabel(key: string, now = new Date()): string {
  if (key === dayKey(now.toISOString())) return 'Hoy';
  if (key === dayKey(new Date(now.getTime() - 86_400_000).toISOString())) return 'Ayer';
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short' });
}

export interface DayGroup<T> {
  key: string;
  items: T[];
  hours: number;
}

/** Agrupa turnos por día de entrada (más reciente primero) y suma sus horas cerradas. */
export function groupByDay<T extends { clockInAt: string; hours: number | null }>(entries: T[]): DayGroup<T>[] {
  const map = new Map<string, DayGroup<T>>();
  for (const e of entries) {
    const key = dayKey(e.clockInAt);
    const g = map.get(key) ?? { key, items: [], hours: 0 };
    g.items.push(e);
    g.hours += e.hours ?? 0;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}

/** Inicio (lunes 00:00, hora local) de la semana de una fecha. */
export function weekStart(now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export const mapsUrl = (l: { lat: number; lng: number }) => `https://www.google.com/maps?q=${l.lat},${l.lng}`;

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

/** "27 de dic, 10:45 a. m. – 10:45 a. m."; repite la fecha solo si la salida es otro día. */
export function fmtRange(clockInAt: string, clockOutAt: string | null): string {
  const end = !clockOutAt ? 'en curso' : dayKey(clockInAt) === dayKey(clockOutAt) ? fmtTime(clockOutAt) : fmtDateTime(clockOutAt);
  return `${fmtDateTime(clockInAt)} – ${end}`;
}

/** "Hoy · 27 de dic". */
export function dayTitle(key: string, now = new Date()): string {
  const label = dayLabel(key, now);
  if (label !== 'Hoy' && label !== 'Ayer') return label;
  const [y, m, d] = key.split('-').map(Number);
  return `${label} · ${new Date(y, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}`;
}

export type Period = 'all' | 'today' | 'yesterday' | 'week' | 'lastWeek' | 'month' | 'lastMonth' | 'custom';

export const PERIODS: { value: Period; label: string }[] = [
  { value: 'all', label: 'Todas las fechas' },
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'week', label: 'Esta semana' },
  { value: 'lastWeek', label: 'Semana pasada' },
  { value: 'month', label: 'Este mes' },
  { value: 'lastMonth', label: 'Mes pasado' },
  { value: 'custom', label: 'Rango a la medida' },
];

/** Límites de consulta en ISO; `to` es exclusivo. Las fechas del rango a la medida son "AAAA-MM-DD". */
export function periodRange(period: Period, custom: { start: string; end: string }, now = new Date()): { from?: string; to?: string } {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const at = (year: number, month: number, day: number) => new Date(year, month, day).toISOString();
  const monday = d - ((now.getDay() + 6) % 7);
  switch (period) {
    case 'today':
      return { from: at(y, m, d), to: at(y, m, d + 1) };
    case 'yesterday':
      return { from: at(y, m, d - 1), to: at(y, m, d) };
    case 'week':
      return { from: at(y, m, monday), to: at(y, m, monday + 7) };
    case 'lastWeek':
      return { from: at(y, m, monday - 7), to: at(y, m, monday) };
    case 'month':
      return { from: at(y, m, 1), to: at(y, m + 1, 1) };
    case 'lastMonth':
      return { from: at(y, m - 1, 1), to: at(y, m, 1) };
    case 'custom': {
      const parse = (value: string) => value.split('-').map(Number);
      const range: { from?: string; to?: string } = {};
      if (custom.start) {
        const [sy, sm, sd] = parse(custom.start);
        range.from = at(sy, sm - 1, sd);
      }
      if (custom.end) {
        const [ey, em, ed] = parse(custom.end);
        range.to = at(ey, em - 1, ed + 1);
      }
      return range;
    }
    default:
      return {};
  }
}
