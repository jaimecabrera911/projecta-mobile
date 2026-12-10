// src/stores/project-store.ts
// Gestión de Obras Activas y Proyecto Global Seleccionado.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { costingApi } from '@/lib/costing-api';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';

export interface Project {
  id: string;
  lead_id?: string;
  budget_id: string;
  name: string;
  address: string;
  client_name: string;
  status: 'active' | 'completed' | 'paused';
  total_contract_value: number;
  budget_direct_cost: number;
  created_at: string;
}

export const INITIAL_PROJECT: Project = {
  id: 'prj_chico_01',
  lead_id: 'lead_01',
  budget_id: 'bdg_chico_01',
  name: 'Remodelación Apto 502 Chicó',
  address: 'Calle 127 # 15-40 Apto 502, Bogotá',
  client_name: 'Arq. Mariana Silva',
  status: 'active',
  total_contract_value: 12850000,
  budget_direct_cost: 9540000,
  created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
};

interface ProjectState {
  projects: Project[];
  activeProjectId: string;
  isLoading: boolean;
  error: string | null;
  fetchVersion: number;
  setActiveProjectId: (id: string) => void;
  fetchProjects: () => Promise<Project[]>;
  createProjectRemote: (input: {
    name: string;
    address?: string;
    clientName?: string;
    budgetId?: string;
    initialBudget?: number;
  }) => Promise<Project>;
  addProject: (project: Omit<Project, 'id' | 'created_at'> & { id?: string }) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  getActiveProject: () => Project | undefined;
  resetProjects: () => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: '',
      isLoading: false,
      error: null,
      fetchVersion: 0,
      setActiveProjectId: (id) => set({ activeProjectId: id }),
      fetchProjects: async () => {
        const version = get().fetchVersion + 1;
        set({ fetchVersion: version, isLoading: true, error: null });
        try {
          const remoteProjects = await costingApi.listProjects();
          if (get().fetchVersion !== version) return get().projects;
          set((state) => {
            const hasActive = remoteProjects.some((p) => p.id === state.activeProjectId);
            return {
              projects: remoteProjects,
              activeProjectId: hasActive ? state.activeProjectId : (remoteProjects[0]?.id ?? ''),
              isLoading: false,
            };
          });
          return remoteProjects;
        } catch (err) {
          if (get().fetchVersion !== version) return get().projects;
          const msg = err instanceof Error ? err.message : 'No se pudieron cargar los proyectos';
          set({ isLoading: false, error: msg });
          return get().projects;
        }
      },
      createProjectRemote: async (input) => {
        const version = get().fetchVersion;
        set({ isLoading: true, error: null });
        try {
          const created = await costingApi.createProject(input);
          if (get().fetchVersion !== version) return created;
          set((state) => ({
            projects: [created, ...state.projects.filter((p) => p.id !== created.id)],
            activeProjectId: created.id,
            isLoading: false,
          }));
          return created;
        } catch (err) {
          if (get().fetchVersion !== version) throw err;
          const msg = err instanceof Error ? err.message : 'No se pudo crear el proyecto';
          set({ isLoading: false, error: msg });
          throw err;
        }
      },
      addProject: (data) => {
        const newProject: Project = {
          ...data,
          id: data.id && UUID_REGEX.test(data.id) ? data.id : generateUuidV4(),
          created_at: new Date().toISOString(),
        };
        set((state) => ({
          projects: [newProject, ...state.projects],
          activeProjectId: newProject.id,
        }));
        return newProject;
      },
      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),
      getActiveProject: () => {
        const { projects, activeProjectId } = get();
        return projects.find((p) => p.id === activeProjectId) || projects[0];
      },
      resetProjects: () =>
        set((state) => ({
          projects: [],
          activeProjectId: '',
          error: null,
          isLoading: false,
          fetchVersion: state.fetchVersion + 1,
        })),
    }),
    {
      name: 'obraflow_project_storage',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const validProjects = state.projects.filter((p) => UUID_REGEX.test(p.id));
        const hasValidActive = UUID_REGEX.test(state.activeProjectId) &&
          validProjects.some((p) => p.id === state.activeProjectId);
        if (validProjects.length !== state.projects.length || !hasValidActive) {
          useProjectStore.setState({
            projects: validProjects,
            activeProjectId: hasValidActive ? state.activeProjectId : (validProjects[0]?.id ?? ''),
          });
        }
      },
    }
  )
);
