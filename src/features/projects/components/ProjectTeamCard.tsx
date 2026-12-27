// Participantes de la obra: quienes no ven todas las obras solo registran en las que aparecen aquí.
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProjectTeamModal } from '@/features/costing/components/ProjectTeamModal';
import { projectTeamApi, type ProjectTeamMember } from '@/features/costing/team-api';
import { useAuthStore } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';

export function ProjectTeamCard({ projectId, projectName }: { projectId: string; projectName: string }) {
  const canManage = useAuthStore((s) => s.hasPermission('projects.manage'));
  const fetchProjects = useProjectStore((s) => s.fetchProjects);
  const [team, setTeam] = useState<ProjectTeamMember[] | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    projectTeamApi.get(projectId).then((res) => setTeam(res.items), () => setTeam(null));
  }, [projectId]);
  useEffect(load, [load]);

  if (team === null) return null;

  return (
    <Card style={styles.card} testID="project-team">
      <View style={styles.head}>
        <Text style={styles.title}>Equipo de obra ({team.length})</Text>
        {canManage && (
          <Button testID="project-team-manage-btn" label="Asignar personas" variant="outline" size="md" onPress={() => setEditing(true)} />
        )}
      </View>
      {team.length === 0 ? (
        <Badge label="Sin equipo: nadie de campo puede registrar en esta obra" variant="warning" />
      ) : (
        team.map((m) => (
          <View key={m.userId} style={styles.member} testID={`project-team-row-${m.userId}`}>
            <Text style={styles.name}>{m.name}</Text>
            <Text style={styles.sub}>{m.email}</Text>
          </View>
        ))
      )}
      {editing && (
        <ProjectTeamModal
          visible
          projectId={projectId}
          projectName={projectName}
          onClose={() => {
            setEditing(false);
            load();
            void fetchProjects();
          }}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.sm },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  title: { ...Typography.title, color: Colors.secondary },
  member: { gap: 2 },
  name: { ...Typography.bodyBold, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
});
