// src/stores/daily-log-store.ts
// HU-17 / HU-18: Bitácora Diaria de Obra con Fotos y Selector de Privacidad.
// Estado remoto por obra: las entradas y sus fotos viven en el backend.
import { create } from 'zustand';
import { dailyLogApi, type DailyLogInput } from '@/lib/daily-log-api';

export type WeatherType = 'sunny' | 'rainy' | 'cloudy';

export interface DailyLogPhoto {
  id: string;
  url: string;
  caption?: string;
  created_at: string;
}

export interface DailyLogEntry {
  id: string;
  project_id: string;
  date: string; // YYYY-MM-DD
  weather: WeatherType;
  officials_count: number;
  helpers_count: number;
  total_workers: number;
  downtime_hours: number;
  downtime_reason: string;
  notes: string;
  visible_to_client: boolean; // HU-18: Selector de visibilidad para el cliente
  author_name: string;
  author_role: string;
  photos: DailyLogPhoto[];
  created_at: string;
}

export interface PendingDailyLogPhoto {
  uri: string;
  caption?: string;
}

function entryToInput(entry: DailyLogEntry, overrides: Partial<DailyLogInput> = {}): DailyLogInput {
  return {
    date: entry.date,
    weather: entry.weather,
    officialsCount: entry.officials_count,
    helpersCount: entry.helpers_count,
    downtimeHours: entry.downtime_hours,
    downtimeReason: entry.downtime_reason,
    notes: entry.notes,
    visibleToClient: entry.visible_to_client,
    authorName: entry.author_name,
    authorRole: entry.author_role,
    ...overrides,
  };
}

interface DailyLogState {
  logs: DailyLogEntry[];
  publicLogs: DailyLogEntry[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  fetchDailyLogs: (projectId: string) => Promise<void>;
  fetchPublicLogs: (projectId: string) => Promise<void>;
  createLogRemote: (
    projectId: string,
    input: DailyLogInput,
    photos: PendingDailyLogPhoto[]
  ) => Promise<DailyLogEntry>;
  updateLogRemote: (
    projectId: string,
    logId: string,
    input: DailyLogInput,
    newPhotos?: PendingDailyLogPhoto[]
  ) => Promise<DailyLogEntry>;
  setLogVisibilityRemote: (projectId: string, logId: string, visible: boolean) => Promise<void>;
  deleteLogRemote: (projectId: string, logId: string) => Promise<void>;
  resetLogs: () => void;
}

export const useDailyLogStore = create<DailyLogState>()((set, get) => ({
  logs: [],
  publicLogs: [],
  isLoading: false,
  isSaving: false,
  error: null,

  fetchDailyLogs: async (projectId) => {
    if (!projectId) {
      set({ logs: [], isLoading: false, error: null });
      return;
    }
    set({ isLoading: true, error: null });
    try {
      const logs = await dailyLogApi.listDailyLogs(projectId);
      set({ logs, isLoading: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la bitácora';
      set({ isLoading: false, error: msg });
    }
  },

  fetchPublicLogs: async (projectId) => {
    if (!projectId) {
      set({ publicLogs: [] });
      return;
    }
    try {
      const publicLogs = await dailyLogApi.listPublicDailyLogs(projectId);
      set({ publicLogs });
    } catch {
      // El portal público es de solo lectura; un fallo no debe bloquear la vista.
      set({ publicLogs: [] });
    }
  },

  createLogRemote: async (projectId, input, photos) => {
    set({ isSaving: true, error: null });
    try {
      const created = await dailyLogApi.createDailyLog(projectId, input);
      for (const photo of photos) {
        try {
          await dailyLogApi.uploadDailyLogPhoto(projectId, created.id, {
            uri: photo.uri,
            caption: photo.caption,
          });
        } catch {
          // Si una foto falla, la entrada ya quedó creada; se recarga para reflejar lo real.
        }
      }
      const logs = await dailyLogApi.listDailyLogs(projectId);
      set({ logs, isSaving: false });
      return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar la bitácora';
      set({ isSaving: false, error: msg });
      throw err;
    }
  },

  updateLogRemote: async (projectId, logId, input, newPhotos) => {
    set({ isSaving: true, error: null });
    try {
      for (const photo of newPhotos || []) {
        await dailyLogApi.uploadDailyLogPhoto(projectId, logId, {
          uri: photo.uri,
          caption: photo.caption,
        });
      }
      await dailyLogApi.updateDailyLog(projectId, logId, input);
      const logs = await dailyLogApi.listDailyLogs(projectId);
      set({ logs, isSaving: false });
      return logs.find((log) => log.id === logId) ?? logs[0];
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo actualizar la bitácora';
      set({ isSaving: false, error: msg });
      throw err;
    }
  },

  setLogVisibilityRemote: async (projectId, logId, visible) => {
    // Actualización optimista para un toggle ágil en campo.
    set((state) => ({
      logs: state.logs.map((log) =>
        log.id === logId ? { ...log, visible_to_client: visible } : log
      ),
    }));
    const target = get().logs.find((log) => log.id === logId);
    if (!target) return;
    try {
      await dailyLogApi.updateDailyLog(
        projectId,
        logId,
        entryToInput(target, { visibleToClient: visible })
      );
    } catch (err) {
      set((state) => ({
        logs: state.logs.map((log) =>
          log.id === logId ? { ...log, visible_to_client: !visible } : log
        ),
        error: err instanceof Error ? err.message : 'No se pudo cambiar la visibilidad',
      }));
    }
  },

  deleteLogRemote: async (projectId, logId) => {
    set({ isSaving: true, error: null });
    try {
      await dailyLogApi.deleteDailyLog(projectId, logId);
      set((state) => ({
        logs: state.logs.filter((log) => log.id !== logId),
        isSaving: false,
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo eliminar la bitácora';
      set({ isSaving: false, error: msg });
      throw err;
    }
  },

  resetLogs: () => set({ logs: [], publicLogs: [], isLoading: false, isSaving: false, error: null }),
}));
