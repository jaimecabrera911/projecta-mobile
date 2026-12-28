// src/stores/project-store.ts
// Gestión de Obras Activas y Proyecto Global Seleccionado.
import type { ProjectStatus } from '@/features/projects/lifecycle';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { costingApi } from '@/features/costing/api';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';

export interface Project {
  id: string;
  code?: string;
  client_id?: string;
  lead_id?: string;
  budget_id: string;
  name: string;
  address: string;
  client_name: string;
  client_phone?: string;
  department?: string;
  city?: string;
  project_type?: string;
  assigned_user_id?: string | null;
  estimated_end_date?: string | null;
  notes?: string;
  initial_spaces?: string[];
  status: ProjectStatus;
  has_contract?: boolean;
  /** Participantes de campo (sin permiso para ver todas las obras). */
  team_count?: number;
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
  /** Obra recién creada a la que falta asignar equipo. */
  teamPromptProjectId: string | null;
  dismissTeamPrompt: () => void;
  /** Pide asignar el equipo de una obra recién creada por el servidor. */
  promptTeam: (projectId: string) => void;
  createProjectRemote: (input: {
    name: string;
    clientId?: string;
    address?: string;
    clientName?: string;
    clientPhone?: string;
    department?: string;
    city?: string;
    projectType?: string;
    assignedUserId?: string;
    estimatedEndDate?: string;
    notes?: string;
    initialSpaces?: string[];
    dealId?: string;
    budgetId?: string;
    initialBudget?: number;
  }) => Promise<Project>;
  updateProjectRemote: (
    id: string,
    input: {
      clientId?: string | null;
      name?: string;
      address?: string;
      clientName?: string;
      clientPhone?: string;
      department?: string;
      city?: string;
      projectType?: string;
      assignedUserId?: string | null;
      status?: Project['status'];
      initialBudget?: number;
      estimatedEndDate?: string | null;
      notes?: string;
    }
  ) => Promise<Project>;
  deleteProjectRemote: (id: string) => Promise<void>;
  addProject: (project: Omit<Project, 'id' | 'created_at'> & { id?: string }) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  getActiveProject: () => Project | undefined;
  getProjectByLeadId: (leadId: string) => Project | undefined;
  resetProjects: () => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: '',
      teamPromptProjectId: null,
      dismissTeamPrompt: () => set({ teamPromptProjectId: null }),
      promptTeam: (projectId) => set({ teamPromptProjectId: projectId }),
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
            teamPromptProjectId: created.id,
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
      updateProjectRemote: async (id, input) => {
        const updated = await costingApi.updateProject(id, input);
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? updated : p)),
        }));
        return updated;
      },
      deleteProjectRemote: async (id) => {
        await costingApi.deleteProject(id);
        set((state) => {
          const nextProjects = state.projects.filter((p) => p.id !== id);
          return {
            projects: nextProjects,
            activeProjectId:
              state.activeProjectId === id
                ? (nextProjects[0]?.id ?? '')
                : state.activeProjectId,
          };
        });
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
      getProjectByLeadId: (leadId) =>
        get().projects.find((p) => p.lead_id === leadId),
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
