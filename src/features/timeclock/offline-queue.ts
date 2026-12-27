// Cola local de marcas hechas sin conexión. Cada marca conserva la hora del dispositivo (deviceAt);
// el servidor la respeta si es razonable y registra su propia hora para detectar desvíos.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from '@/services/api-client';
import { timeclockApi, type MarkPayload } from './api';

const KEY = 'obraflow_timeclock_queue';

export interface QueuedMark extends MarkPayload {
  kind: 'in' | 'out';
  projectId?: string;
  deviceAt: string;
}

export async function readQueue(): Promise<QueuedMark[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]') as QueuedMark[];
  } catch {
    return [];
  }
}

const write = (q: QueuedMark[]) => AsyncStorage.setItem(KEY, JSON.stringify(q));

export async function enqueue(mark: QueuedMark): Promise<void> {
  await write([...(await readQueue()), mark]);
}

/** Sin respuesta del servidor (red caída, timeout; api-client lo marca con statusCode 0) es reintentable. */
export const isOffline = (e: unknown) => !(e instanceof ApiError) || e.statusCode === 0;

/**
 * Envía la cola en orden. Se detiene al primer error de red. Una marca rechazada por el servidor
 * (por ejemplo, turno ya abierto) se descarta y se reporta en `rejected`.
 */
export async function flushQueue(): Promise<{ sent: number; rejected: string[]; remaining: number }> {
  const queue = await readQueue();
  const rejected: string[] = [];
  let sent = 0;
  let index = 0;
  for (; index < queue.length; index++) {
    const { kind, projectId, ...mark } = queue[index];
    try {
      if (kind === 'in' && projectId) await timeclockApi.clockIn(projectId, mark);
      else await timeclockApi.clockOut(mark);
      sent++;
    } catch (e) {
      if (isOffline(e)) break;
      rejected.push((e as Error).message);
    }
  }
  await write(queue.slice(index));
  return { sent, rejected, remaining: queue.length - index };
}

/** Estado local derivado de la cola: la última marca pendiente decide si hay un turno abierto sin sincronizar. */
export function openFromQueue(queue: QueuedMark[]): QueuedMark | null {
  const last = queue[queue.length - 1];
  return last?.kind === 'in' ? last : null;
}
