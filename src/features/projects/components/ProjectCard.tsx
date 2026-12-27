// src/features/projects/components/ProjectCard.tsx
// Tarjeta de proyecto (Operate Mode >= 48dp) para el listado del módulo Proyectos.
import { useAuthStore } from '@/stores/auth-store';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/budget-math';
import type { Project } from '@/stores/project-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

const STATUS_META: Record<Project['status'], { label: string; variant: 'success' | 'warning' | 'secondary' }> = {
  active: { label: 'Activo', variant: 'success' },
  paused: { label: 'Pausado', variant: 'warning' },
  completed: { label: 'Finalizado', variant: 'secondary' },
};

export interface ProjectCardProps {
  project: Project;
  designsCount: number;
  assigneeName?: string | null;
  onPress: (project: Project) => void;
}

export function ProjectCard({
  project,
  designsCount,
  assigneeName,
  onPress,
}: ProjectCardProps) {
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const statusMeta = STATUS_META[project.status] ?? STATUS_META.active;
  const locationParts = [project.city, project.department].filter(Boolean);
  const locationLabel = locationParts.length > 0
    ? `${project.address}${project.address ? ' · ' : ''}${locationParts.join(', ')}`
    : project.address || 'Ubicación por confirmar';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(project)}
      accessibilityRole="button"
      accessibilityLabel={`Abrir proyecto ${project.name}`}
      testID={`project-card-${project.id}`}
    >
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <Text style={styles.title} numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={styles.client} numberOfLines={1}>
            {project.client_name || 'Cliente por confirmar'}
          </Text>
        </View>
        <Badge label={statusMeta.label} variant={statusMeta.variant} size="sm" />
        {project.has_contract === false && <Badge label="Sin contrato" variant="warning" size="sm" />}
        {project.team_count === 0 && project.status === 'active' && <Badge label="Sin equipo" variant="warning" size="sm" />}
      </View>

      {project.project_type ? (
        <View style={styles.typeRow}>
          <Badge label={project.project_type} variant="primary" size="sm" />
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <Ionicons name="location-outline" size={15} color={Colors.textSecondary} />
        <Text style={styles.metaText} numberOfLines={1}>
          {locationLabel}
        </Text>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.statsGroup}>
          <View style={styles.statPill}>
            <Ionicons name="shapes-outline" size={14} color={Colors.primaryHover} />
            <Text style={styles.statText}>
              {designsCount} {designsCount === 1 ? 'diseño' : 'diseños'}
            </Text>
          </View>
          {assigneeName ? (
            <View style={styles.statPill}>
              <Ionicons name="person-outline" size={14} color={Colors.infoHover} />
              <Text style={styles.statText} numberOfLines={1}>
                {assigneeName}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.valueGroup}>
          {canViewMargins && (
            <Text style={styles.valueText}>
              {project.total_contract_value > 0
                ? formatMoney(project.total_contract_value)
                : 'Sin monto'}
            </Text>
          )}
          <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...Typography.title,
    color: Colors.text,
  },
  client: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  typeRow: {
    flexDirection: 'row',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
    flexWrap: 'wrap',
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.background,
  },
  statText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  valueGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  valueText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
});
