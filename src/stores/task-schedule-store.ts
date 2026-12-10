import { create } from 'zustand';
import { crmApi, type MoveScheduleTaskInput, type ScheduleTask, type ScheduleTaskInput, type UpdateScheduleTaskInput } from '@/lib/crm-api';
import { ApiError } from '@/lib/api-client';
import { moveTaskOptimistically } from './task-schedule-move';

export type TaskStatus = ScheduleTask['status'];
export type ProjectTask = ScheduleTask;
export type ScheduleMoveInput = MoveScheduleTaskInput;

interface TaskScheduleState {
  tasks: ScheduleTask[];
  projectId: string;
  sessionKey: string;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  mutationError: string | null;
  requestVersion: number;
  load: (projectId: string, sessionKey: string) => Promise<void>;
  createTask: (projectId: string, sessionKey: string, input: ScheduleTaskInput) => Promise<ScheduleTask>;
  updateTask: (projectId: string, sessionKey: string, taskId: string, input: UpdateScheduleTaskInput) => Promise<ScheduleTask>;
  deleteTask: (projectId: string, sessionKey: string, taskId: string) => Promise<void>;
  moveTask: (projectId: string, sessionKey: string, taskId: string, input: MoveScheduleTaskInput) => Promise<ScheduleTask[]>;
  clear: () => void;
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.statusCode === 500) {
    return 'El servidor no pudo atender el cronograma. Es probable que falte la migración del cronograma (posición y retiro de sección); verifícala antes de continuar.';
  }
  return error instanceof Error ? error.message : fallback;
}

export const useTaskScheduleStore = create<TaskScheduleState>((set, get) => {
  const isCurrent = (state: TaskScheduleState, projectId: string, sessionKey: string, requestVersion: number) =>
    state.requestVersion === requestVersion && state.projectId === projectId && state.sessionKey === sessionKey;

  const beginMutation = (projectId: string, sessionKey: string) => {
    const state = get();
    if (state.projectId !== projectId || state.sessionKey !== sessionKey || state.isLoading || state.isSaving || state.error) {
      throw new Error('El cronograma no está disponible. Recarga antes de continuar.');
    }
    set({ isSaving: true, mutationError: null });
    return state.requestVersion;
  };

  const refreshAfterMutation = async (projectId: string, sessionKey: string, requestVersion: number, message: string) => {
    try {
      const response = await crmApi.getProjectSchedule(projectId);
      if (!isCurrent(get(), projectId, sessionKey, requestVersion)) return;
      if (response.projectId !== projectId) throw new Error('Proyecto incorrecto');
      set({ tasks: response.items, isSaving: false });
    } catch {
      if (isCurrent(get(), projectId, sessionKey, requestVersion)) {
        set({ tasks: [], isSaving: false, error: message, mutationError: message });
      }
    }
  };

  return {
    tasks: [],
    projectId: '',
    sessionKey: '',
    isLoading: false,
    isSaving: false,
    error: null,
    mutationError: null,
    requestVersion: 0,
    load: async (projectId, sessionKey) => {
      const requestVersion = get().requestVersion + 1;
      set({ projectId, sessionKey, requestVersion, tasks: [], isLoading: true, isSaving: false, error: null, mutationError: null });
      try {
        const response = await crmApi.getProjectSchedule(projectId);
        if (!isCurrent(get(), projectId, sessionKey, requestVersion)) return;
        if (response.projectId !== projectId) throw new Error('El cronograma recibido no corresponde al proyecto.');
        set({ tasks: response.items, isLoading: false });
      } catch (error) {
        if (!isCurrent(get(), projectId, sessionKey, requestVersion)) return;
        set({ tasks: [], isLoading: false, error: errorMessage(error, 'No se pudo cargar el cronograma') });
      }
    },
    createTask: async (projectId, sessionKey, input) => {
      const requestVersion = beginMutation(projectId, sessionKey);
      let task: ScheduleTask;
      try {
        task = await crmApi.createProjectScheduleTask(projectId, input);
      } catch (error) {
        if (isCurrent(get(), projectId, sessionKey, requestVersion)) {
          set({ isSaving: false, mutationError: errorMessage(error, 'No se pudo crear la tarea') });
        }
        throw error;
      }
      if (isCurrent(get(), projectId, sessionKey, requestVersion)) {
        if (input.parentId || task.parentId) {
          await refreshAfterMutation(projectId, sessionKey, requestVersion, 'Tarea creada, pero no se pudo actualizar el cronograma. Recarga el cronograma.');
        } else {
          set((state) => isCurrent(state, projectId, sessionKey, requestVersion)
            ? { tasks: [...state.tasks, task], isSaving: false }
            : state);
        }
      }
      return task;
    },
    updateTask: async (projectId, sessionKey, taskId, input) => {
      const requestVersion = beginMutation(projectId, sessionKey);
      let task: ScheduleTask;
      try {
        task = await crmApi.updateProjectScheduleTask(projectId, taskId, input);
      } catch (error) {
        if (isCurrent(get(), projectId, sessionKey, requestVersion)) {
          set({ isSaving: false, mutationError: errorMessage(error, 'No se pudo actualizar la tarea') });
        }
        throw error;
      }
      const current = get();
      if (isCurrent(current, projectId, sessionKey, requestVersion)) {
        const previous = current.tasks.find((item) => item.id === taskId);
        const statusChanged = previous && !previous.parentId && previous.status !== task.status;
        const rootWithSubtasks = !task.parentId && current.tasks.some((item) => item.parentId === taskId);
        if (task.parentId || previous?.parentId || statusChanged || rootWithSubtasks || !previous) {
          await refreshAfterMutation(projectId, sessionKey, requestVersion, 'Tarea guardada, pero no se pudo actualizar el cronograma. Recarga el cronograma.');
        } else {
          set((state) => isCurrent(state, projectId, sessionKey, requestVersion)
            ? { tasks: state.tasks.map((item) => (item.id === taskId ? task : item)), isSaving: false }
            : state);
        }
      }
      return task;
    },
    deleteTask: async (projectId, sessionKey, taskId) => {
      const requestVersion = beginMutation(projectId, sessionKey);
      try {
        await crmApi.deleteProjectScheduleTask(projectId, taskId);
      } catch (error) {
        if (isCurrent(get(), projectId, sessionKey, requestVersion)) {
          set({ isSaving: false, mutationError: errorMessage(error, 'No se pudo eliminar la tarea') });
        }
        throw error;
      }
      const current = get();
      if (isCurrent(current, projectId, sessionKey, requestVersion)) {
        const deletedTask = current.tasks.find((item) => item.id === taskId);
        if (!deletedTask || deletedTask.parentId) {
          await refreshAfterMutation(projectId, sessionKey, requestVersion, 'Tarea eliminada, pero no se pudo actualizar el cronograma. Recarga el cronograma.');
        } else {
          set((state) => isCurrent(state, projectId, sessionKey, requestVersion)
            ? { tasks: state.tasks.filter((item) => item.id !== taskId), isSaving: false }
            : state);
        }
      }
    },
    moveTask: async (projectId, sessionKey, taskId, input) => {
      const requestVersion = beginMutation(projectId, sessionKey);
      const previousTasks = get().tasks;
      set((state) => isCurrent(state, projectId, sessionKey, requestVersion)
        ? { tasks: moveTaskOptimistically(state.tasks, taskId, input.status, input.beforeId) }
        : state);
      try {
        const response = await crmApi.moveProjectScheduleTask(projectId, taskId, input);
        const current = get();
        if (isCurrent(current, projectId, sessionKey, requestVersion)) {
          set({ tasks: response.projectId === projectId ? response.items : current.tasks, isSaving: false });
        }
        return response.items;
      } catch (error) {
        const current = get();
        if (!isCurrent(current, projectId, sessionKey, requestVersion)) throw error;
        set({ tasks: previousTasks, isSaving: false, mutationError: errorMessage(error, 'No se pudo mover la tarea') });
        throw error;
      }
    },
    clear: () => set({ tasks: [], projectId: '', sessionKey: '', isLoading: false, isSaving: false, error: null, mutationError: null, requestVersion: get().requestVersion + 1 }),
  };
});
