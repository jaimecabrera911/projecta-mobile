// src/stores/project-store.ts
// Gestión de Obras Activas y Proyecto Global Seleccionado.
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  setActiveProjectId: (id: string) => void;
  addProject: (project: Omit<Project, 'id' | 'created_at'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  getActiveProject: () => Project | undefined;
  resetProjects: () => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [INITIAL_PROJECT],
      activeProjectId: INITIAL_PROJECT.id,
      setActiveProjectId: (id) => set({ activeProjectId: id }),
      addProject: (data) => {
        const newProject: Project = {
          ...data,
          id: `prj_${Date.now()}`,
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
        set({ projects: [INITIAL_PROJECT], activeProjectId: INITIAL_PROJECT.id }),
    }),
    {
      name: 'obraflow_project_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
