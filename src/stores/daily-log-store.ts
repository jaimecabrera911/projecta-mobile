// src/stores/daily-log-store.ts
// HU-17 / HU-18: Bitácora Diaria de Obra con Fotos y Selector de Privacidad.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

export const INITIAL_DAILY_LOGS: DailyLogEntry[] = [
  {
    id: 'log_01',
    project_id: 'prj_chico_01',
    date: '2026-11-20',
    weather: 'sunny',
    officials_count: 3,
    helpers_count: 2,
    total_workers: 5,
    downtime_hours: 0,
    downtime_reason: '',
    notes: 'Avance exitoso en el masillado de juntas de drywall en cielo raso de sala. Se inició la aplicación de la primera mano de pintura vinilo blanco.',
    visible_to_client: true,
    author_name: 'Ing. Mateo Gómez',
    author_role: 'Residente de Obra',
    photos: [
      {
        id: 'photo_01',
        url: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80',
        caption: 'Cielo raso masillado listo para lijado',
        created_at: new Date().toISOString(),
      },
      {
        id: 'photo_02',
        url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80',
        caption: 'Cuadrilla aplicando primera mano en muros',
        created_at: new Date().toISOString(),
      },
    ],
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'log_02',
    project_id: 'prj_chico_01',
    date: '2026-11-19',
    weather: 'rainy',
    officials_count: 2,
    helpers_count: 2,
    total_workers: 4,
    downtime_hours: 2,
    downtime_reason: 'Fuerte aguacero impidió el cargue exterior de la volqueta de escombros durante la mañana.',
    notes: 'Se terminaron las demoliciones del muro de cocina. Retiro de escombros completado al 90%. Se resguardaron materiales secos de la humedad.',
    visible_to_client: false,
    author_name: 'Ing. Mateo Gómez',
    author_role: 'Residente de Obra',
    photos: [
      {
        id: 'photo_03',
        url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f15f6?auto=format&fit=crop&w=800&q=80',
        caption: 'Zona de cargue protegida de la lluvia',
        created_at: new Date().toISOString(),
      },
    ],
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

interface DailyLogState {
  logs: DailyLogEntry[];
  addLog: (log: Omit<DailyLogEntry, 'id' | 'created_at'>) => DailyLogEntry;
  toggleLogVisibility: (id: string) => void;
  deleteLog: (id: string) => void;
  resetLogs: () => void;
}

export const useDailyLogStore = create<DailyLogState>()(
  persist(
    (set) => ({
      logs: INITIAL_DAILY_LOGS,
      addLog: (data) => {
        const newLog: DailyLogEntry = {
          ...data,
          id: `log_${Date.now()}`,
          created_at: new Date().toISOString(),
        };
        set((state) => ({ logs: [newLog, ...state.logs] }));
        return newLog;
      },
      toggleLogVisibility: (id) =>
        set((state) => ({
          logs: state.logs.map((l) =>
            l.id === id ? { ...l, visible_to_client: !l.visible_to_client } : l
          ),
        })),
      deleteLog: (id) =>
        set((state) => ({
          logs: state.logs.filter((l) => l.id !== id),
        })),
      resetLogs: () => set({ logs: INITIAL_DAILY_LOGS }),
    }),
    {
      name: 'obraflow_dailylog_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
