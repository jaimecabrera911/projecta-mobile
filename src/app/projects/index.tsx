// src/app/projects/index.tsx
// Módulo Proyectos: listado con búsqueda, filtro por estado y acceso al detalle y sus diseños.
import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  DeleteProjectConfirmModal,
  EditProjectModal,
  ProjectsDataTable,
  useProjectsList,
  type ProjectStatusFilter,
} from '@/features/projects';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

const STATUS_FILTERS: { id: ProjectStatusFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'active', label: 'Activos' },
  { id: 'paused', label: 'Pausados' },
  { id: 'completed', label: 'Finalizados' },
];

export default function ProjectsListScreen() {
  const {
    paginatedProjects,
    page,
    limit,
    total,
    totalPages,
    setPage,
    handleLimitChange,
    canManageProjects,
    assignees,
    editingProject,
    setEditingProject,
    deletingProject,
    setDeletingProject,
    handleSaveEdit,
    handleConfirmDelete,
    handlePauseInstead,
    isLoading,
    refreshing,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    loadData,
    assigneeNameById,
    designsCountByProjectId,
    handleOpenProject,
    handleOpenCosting,
    handleOpenSchedule,
    router,
  } = useProjectsList();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Proyectos</Text>
        <Text style={styles.pageSubtitle}>Expedientes activos y sus diseños vinculados</Text>
      </View>

      <View style={styles.controlsBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nombre, cliente, ciudad o tipo..."
            placeholderTextColor={Colors.textMuted}
            testID="projects-search-input"
          />
          {search ? (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              testID="projects-search-clear"
            >
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setStatusFilter(f.id)}
                testID={`projects-filter-${f.id}`}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {error ? (
          <View style={styles.errorBanner} testID="projects-error-banner">
            <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {isLoading && paginatedProjects.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.centerText}>Cargando proyectos...</Text>
          </View>
        ) : paginatedProjects.length === 0 ? (
          <View style={styles.emptyCard} testID="projects-empty-state">
            <Ionicons name="folder-open-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {search || statusFilter !== 'all'
                ? 'Sin proyectos que coincidan'
                : 'Aún no hay proyectos'}
            </Text>
            <Text style={styles.emptySubtitle}>
              Crea un proyecto desde una tarjeta del CRM para organizar sus datos base, diseños, costos y cronograma.
            </Text>
            <TouchableOpacity
              style={styles.emptyCta}
              onPress={() => router.navigate('/(tabs)' as any)}
              testID="projects-go-crm-btn"
            >
              <Ionicons name="people-outline" size={18} color={Colors.textInverse} />
              <Text style={styles.emptyCtaText}>Ir al CRM</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ProjectsDataTable
            projects={paginatedProjects}
            designsCountByProjectId={designsCountByProjectId}
            assigneeNameById={assigneeNameById}
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            canManage={canManageProjects}
            onOpenProject={handleOpenProject}
            onOpenCosting={handleOpenCosting}
            onOpenSchedule={handleOpenSchedule}
            onEditProject={setEditingProject}
            onDeleteProject={setDeletingProject}
            onPageChange={setPage}
            onLimitChange={handleLimitChange}
          />
        )}
      </ScrollView>

      <EditProjectModal
        visible={Boolean(editingProject)}
        project={editingProject}
        assignees={assignees}
        onClose={() => setEditingProject(null)}
        onSave={handleSaveEdit}
      />

      <DeleteProjectConfirmModal
        visible={Boolean(deletingProject)}
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirmDelete={handleConfirmDelete}
        onPauseInstead={handlePauseInstead}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pageHeader: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  pageTitle: {
    ...Typography.headline,
    color: Colors.text,
  },
  pageSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  controlsBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  searchBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
  },
  filtersRow: {
    gap: Spacing.xs,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  filterChipText: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.textInverse,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  listStack: {
    gap: Spacing.sm,
  },
  centerBox: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  centerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.text,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 420,
  },
  emptyCta: {
    minHeight: 48,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyCtaText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
});
