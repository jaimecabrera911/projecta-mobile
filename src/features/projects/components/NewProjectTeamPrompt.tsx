// Al crear una obra, desde cualquier pantalla, se pide asignar su equipo.
import React from 'react';
import { ProjectTeamModal } from '@/features/costing/components/ProjectTeamModal';
import { useAuthStore } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';

export function NewProjectTeamPrompt() {
  const canManage = useAuthStore((s) => s.hasPermission('projects.manage'));
  const projectId = useProjectStore((s) => s.teamPromptProjectId);
  const project = useProjectStore((s) => s.projects.find((p) => p.id === projectId));
  const dismiss = useProjectStore((s) => s.dismissTeamPrompt);
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  if (!canManage || !projectId || !project) return null;
  return (
    <ProjectTeamModal
      key={projectId}
      visible
      projectId={projectId}
      projectName={project.name}
      onClose={() => {
        dismiss();
        void fetchProjects();
      }}
    />
  );
}
