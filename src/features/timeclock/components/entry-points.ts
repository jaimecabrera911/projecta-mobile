import type { MapPoint } from '@/components/map/types';
import { Colors } from '@/theme/tokens';
import type { TimeEntry } from '../api';

/** Puntos de entrada y salida de un turno para el mapa. */
export const entryPoints = (entry: TimeEntry): MapPoint[] => [
  ...(entry.inLocation ? [{ id: 'in', label: 'Entrada', color: Colors.successDark, ...entry.inLocation }] : []),
  ...(entry.outLocation ? [{ id: 'out', label: 'Salida', color: Colors.primaryHover, ...entry.outLocation }] : []),
];
