// src/stores/task-schedule-store.ts
// Gestión del Cronograma de Hitos y Tareas de Obra.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'delayed';

export interface ProjectTask {
  id: string;
  project_id: string;
  title: string;
  chapter_name: string;
  start_date: string;
  end_date: string;
  progress_pct: number;
  status: TaskStatus;
  assigned_to?: string;
}

export const INITIAL_TASKS: ProjectTask[] = [
  {
    id: 'task_01',
    project_id: 'prj_chico_01',
    title: 'Demolición de muros divisorios y retiro',
    chapter_name: '01. Demoliciones',
    start_date: '2026-11-15',
    end_date: '2026-11-19',
    progress_pct: 100,
    status: 'completed',
    assigned_to: 'Cuadrilla Demolición',
  },
  {
    id: 'task_02',
    project_id: 'prj_chico_01',
    title: 'Estructuración y emplacado de Drywall',
    chapter_name: '02. Mampostería y Cielos',
    start_date: '2026-11-19',
    end_date: '2026-11-25',
    progress_pct: 75,
    status: 'in_progress',
    assigned_to: 'Oficial Drywall',
  },
  {
    id: 'task_03',
    project_id: 'prj_chico_01',
    title: 'Masillado, lijado y pintura 1ra mano',
    chapter_name: '03. Acabados y Enchapes',
    start_date: '2026-11-22',
    end_date: '2026-11-28',
    progress_pct: 35,
    status: 'in_progress',
    assigned_to: 'Pintores',
  },
  {
    id: 'task_04',
    project_id: 'prj_chico_01',
    title: 'Enchape porcelanato pisos y zócalos',
    chapter_name: '03. Acabados y Enchapes',
    start_date: '2026-11-27',
    end_date: '2026-12-05',
    progress_pct: 0,
    status: 'pending',
    assigned_to: 'Enchapador',
  },
  {
    id: 'task_05',
    project_id: 'prj_chico_01',
    title: 'Aseo final y entrega a cliente',
    chapter_name: '04. Entrega',
    start_date: '2026-12-06',
    end_date: '2026-12-08',
    progress_pct: 0,
    status: 'pending',
    assigned_to: 'Residente & Cuadrilla',
  },
];

interface TaskScheduleState {
  tasks: ProjectTask[];
  addTask: (task: Omit<ProjectTask, 'id'>) => ProjectTask;
  updateTaskProgress: (id: string, progress_pct: number, status?: TaskStatus) => void;
  deleteTask: (id: string) => void;
  resetTasks: () => void;
}

export const useTaskScheduleStore = create<TaskScheduleState>()(
  persist(
    (set) => ({
      tasks: INITIAL_TASKS,
      addTask: (data) => {
        const newTask: ProjectTask = {
          ...data,
          id: `task_${Date.now()}`,
        };
        set((state) => ({ tasks: [...state.tasks, newTask] }));
        return newTask;
      },
      updateTaskProgress: (id, progress_pct, customStatus) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== id) return t;
            let status: TaskStatus = customStatus ?? t.status;
            if (!customStatus) {
              if (progress_pct >= 100) status = 'completed';
              else if (progress_pct > 0) status = 'in_progress';
              else status = 'pending';
            }
            return { ...t, progress_pct, status };
          }),
        })),
      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),
      resetTasks: () => set({ tasks: INITIAL_TASKS }),
    }),
    {
      name: 'obraflow_task_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
