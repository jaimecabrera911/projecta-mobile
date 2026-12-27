// Lógica de la pantalla Reloj de horas: marcas (con cola offline), mis horas, aprobación y costos.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { deliverBlob } from '@/lib/deliver-file';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';
import { timeclockApi, type CostSummary, type MemberRate, type TimeEntry } from '../api';
import { ALL_DATES, type DateSelection } from '../components/DateFilter';
import { parseLocalInput, periodRange, weekStart } from '../format';
import { currentCoords } from '../location';
import { enqueue, flushQueue, isOffline, openFromQueue, readQueue, type QueuedMark } from '../offline-queue';
import { captureMarkPhoto, type MarkPhoto } from '../photo';

const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const SYNC_EVERY_MS = 60_000;
const POOR_ACCURACY_M = 100;

/** idle | locating (esperando GPS) | sending (enviando al servidor). */
export type MarkPhase = 'idle' | 'locating' | 'sending';

export function useTimeclockScreen() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canClock = hasPermission('timeclock.clock');
  const canApprove = hasPermission('timeclock.approve');
  const canViewCosts = hasPermission('timeclock.costs.view');

  const { projects, activeProjectId, setActiveProjectId, fetchProjects } = useProjectStore();
  const [open, setOpen] = useState<TimeEntry | null>(null);
  const [queue, setQueue] = useState<QueuedMark[]>([]);
  const [mine, setMine] = useState<TimeEntry[]>([]);
  const [reviewEntries, setReviewEntries] = useState<TimeEntry[]>([]);
  const [pending, setPending] = useState<TimeEntry[]>([]);
  const [dates, setDates] = useState<DateSelection>(ALL_DATES);
  const latestReview = useRef(0);
  const [cost, setCost] = useState<CostSummary | null>(null);
  const [rates, setRates] = useState<MemberRate[]>([]);
  const [photo, setPhoto] = useState<MarkPhoto | null>(null);
  const [phase, setPhase] = useState<MarkPhase>('idle');
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  /** Envía la cola local y refresca el estado del servidor. `quiet` evita avisos en reintentos automáticos. */
  const reload = useCallback(
    async (quiet = false) => {
      setSyncing(true);
      try {
        const flushed = await flushQueue();
        if (flushed.sent) notify(`Se sincronizaron ${flushed.sent} marca(s) pendientes`, 'success');
        flushed.rejected.forEach((m) => notify(m, 'danger'));
        setQueue(await readQueue());
        if (canClock) {
          const [o, m] = await Promise.all([timeclockApi.open(), timeclockApi.mine(weekStart().toISOString())]);
          setOpen(o.entry);
          setMine(m.items);
        }
      } catch (e) {
        if (!isOffline(e)) notify(errMsg(e, 'No se pudieron cargar las horas'), 'danger');
        else if (!quiet) notify('Sin conexión: se reintentará automáticamente', 'info');
      } finally {
        setSyncing(false);
        setLoading(false);
      }
    },
    [canClock],
  );

  const reloadReview = useCallback(async () => {
    if (!activeProjectId || !canApprove) return;
    const request = ++latestReview.current;
    try {
      const [list, p, c] = await Promise.all([
        timeclockApi.byProject(activeProjectId, undefined, periodRange(dates.period, dates)),
        timeclockApi.byProject(activeProjectId, 'pending'),
        canViewCosts ? timeclockApi.cost(activeProjectId) : Promise.resolve(null),
      ]);
      if (request !== latestReview.current) return; // llegó tarde: ya se pidió otro periodo
      setReviewEntries(list.items);
      setPending(p.items);
      setCost(c);
    } catch (e) {
      notify(errMsg(e, 'No se pudo cargar la aprobación de horas'), 'danger');
    }
  }, [activeProjectId, canApprove, canViewCosts, dates]);

  useEffect(() => {
    void fetchProjects().then(() => reload(true));
  }, [fetchProjects, reload]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reloadReview();
  }, [reloadReview]);

  useEffect(() => {
    if (!canViewCosts) return;
    void timeclockApi.rates().then((r) => setRates(r.items), () => undefined);
  }, [canViewCosts]);

  // Reintento al volver a la app y cada minuto mientras haya marcas sin enviar.
  const hasQueue = queue.length > 0;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void reload(true));
    const timer = hasQueue ? setInterval(() => void reload(true), SYNC_EVERY_MS) : undefined;
    return () => {
      sub.remove();
      if (timer) clearInterval(timer);
    };
  }, [hasQueue, reload]);

  const mark = async (kind: 'in' | 'out') => {
    if (kind === 'in' && !activeProjectId) return notify('Selecciona una obra', 'danger');
    setPhase('locating');
    const { denied, accuracy, ...coords } = await currentCoords();
    if (denied) notify('Sin permiso de ubicación: la marca se registrará sin GPS', 'warning');
    else if (accuracy && accuracy > POOR_ACCURACY_M)
      notify(`Ubicación poco precisa (margen de ${accuracy} m). Activa el GPS y el Wi-Fi del teléfono.`, 'warning');
    setPhase('sending');
    const deviceAt = new Date().toISOString();
    const payload = { ...coords, deviceAt, photoBase64: photo?.base64 };
    try {
      if (kind === 'in') setOpen(await timeclockApi.clockIn(activeProjectId, payload));
      else await timeclockApi.clockOut(payload);
      setPhoto(null);
      notify(kind === 'in' ? 'Entrada registrada' : 'Salida registrada', 'success');
      // La marca cambia "Mis horas" y también la lista de aprobación y el costo de la obra.
      await Promise.all([reload(true), reloadReview()]);
    } catch (e) {
      if (isOffline(e)) {
        await enqueue(kind === 'in' ? { kind, projectId: activeProjectId, ...payload } : { kind, ...payload });
        setPhoto(null);
        setQueue(await readQueue());
        notify(`Sin conexión: la ${kind === 'in' ? 'entrada' : 'salida'} se enviará al reconectar`, 'info');
      } else notify(errMsg(e, 'No se pudo registrar la marca'), 'danger');
    } finally {
      setPhase('idle');
    }
  };

  const approveMany = async (ids: string[]) => {
    const results = await Promise.allSettled(ids.map((id) => timeclockApi.approve(id)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed) notify(`${failed} turno(s) no se pudieron aprobar`, 'danger');
    else notify(ids.length === 1 ? 'Horas aprobadas' : `${ids.length} turnos aprobados`, 'success');
    await reloadReview();
  };

  /** Corrige un turno pendiente (hora local "AAAA-MM-DD HH:mm", descanso y nota). Devuelve true si se guardó. */
  const adjustEntry = async (id: string, v: { clockIn: string; clockOut: string; breakMinutes: string; note: string }) => {
    const clockInAt = parseLocalInput(v.clockIn);
    const clockOutAt = parseLocalInput(v.clockOut);
    const breakMinutes = Number(v.breakMinutes || 0);
    if (!clockInAt || !clockOutAt) { notify('Completa fecha y hora de entrada y salida', 'danger'); return false; }
    if (!Number.isInteger(breakMinutes) || breakMinutes < 0) { notify('El descanso debe ser un número de minutos', 'danger'); return false; }
    try {
      await timeclockApi.adjust(id, { clockInAt, clockOutAt, breakMinutes, note: v.note.trim() || undefined });
      notify('Turno corregido', 'success');
      await reloadReview();
      return true;
    } catch (e) {
      notify(errMsg(e, 'No se pudo corregir el turno'), 'danger');
      return false;
    }
  };

  const exportCsv = async () => {
    if (!activeProjectId) return;
    try {
      await deliverBlob(await timeclockApi.exportCsv(activeProjectId), 'horas.csv', 'text/csv');
    } catch (e) {
      notify(errMsg(e, 'No se pudo exportar el archivo'), 'danger');
    }
  };

  /** Guarda solo las tarifas que cambiaron. `values` es userId -> texto del campo. */
  const saveRates = async (values: Record<string, string>) => {
    const changes: { userId: string; hourlyCost: number | null }[] = [];
    for (const r of rates) {
      const raw = values[r.userId];
      if (raw === undefined) continue;
      const hourlyCost = raw.trim() === '' ? null : Number(raw.replace(',', '.'));
      if (hourlyCost !== null && (!Number.isFinite(hourlyCost) || hourlyCost < 0)) return notify(`Costo inválido para ${r.name}`, 'danger');
      if (hourlyCost !== r.hourlyCost) changes.push({ userId: r.userId, hourlyCost });
    }
    if (!changes.length) return notify('No hay cambios por guardar', 'info');
    try {
      const saved = await Promise.all(changes.map((c) => timeclockApi.setRate(c.userId, c.hourlyCost)));
      setRates((prev) => prev.map((r) => saved.find((s) => s.userId === r.userId) ?? r));
      notify(`${saved.length} costo(s) por hora guardados`, 'success');
    } catch (e) {
      notify(errMsg(e, 'No se pudieron guardar los costos'), 'danger');
    }
  };

  const localOpen = openFromQueue(queue);
  return {
    canClock, canApprove, canViewCosts,
    projects, activeProjectId, setActiveProjectId,
    open, localOpen, queuedCount: queue.length, mine, reviewEntries,
    pending, dates, setDates, cost, rates,
    phase, syncing, loading, photo, takePhoto: async () => setPhoto(await captureMarkPhoto()), clearPhoto: () => setPhoto(null),
    reload: async () => { await Promise.all([reload(false), reloadReview()]); }, clockIn: () => mark('in'), clockOut: () => mark('out'),
    approveMany, adjustEntry, exportCsv, saveRates,
  };
}
