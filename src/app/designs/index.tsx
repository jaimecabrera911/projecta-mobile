// src/app/designs/index.tsx
// Tablero Principal del Módulo de Diseño y Especificaciones Técnicas (HU-Design).
// Lista de proyectos de diseño con filtrado, estado de versión y acceso al levantamiento técnico.

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Platform,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { useDesignStore } from '@/stores/design-store';
import { useAuthStore } from '@/stores/auth-store';
import { safeBack } from '@/lib/navigation';

export default function DesignsListScreen() {
  const router = useRouter();
  const { projects, fetchDesigns } = useDesignStore();
  const canViewDeals = useAuthStore((s) => s.hasPermission('crm.deals.view'));

  useFocusEffect(
    useCallback(() => {
      if (canViewDeals) {
        void fetchDesigns();
      }
    }, [canViewDeals, fetchDesigns])
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'approved' | 'in_review' | 'draft'>('all');

  const filteredProjects = projects.filter((proj) => {
    const activeVer = proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
    const matchesFilter =
      selectedFilter === 'all' || (activeVer && activeVer.status === selectedFilter);
    const matchesSearch =
      proj.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proj.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      proj.clientAddress.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <View style={styles.container}>
      {/* Cabecera de la Pantalla */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => safeBack('/(tabs)')}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Volver al inicio"
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitles}>
            <Text style={styles.screenTitle}>Módulo de Diseño</Text>
            <Text style={styles.screenSubtitle}>Levantamiento, planos y especificaciones</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push({ pathname: '/designs/catalog', params: { origen: 'diseno' } })}
            style={styles.catalogBtn}
            accessibilityRole="button"
            accessibilityLabel="Ver catálogo de acabados"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="color-palette-outline" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Barra de Búsqueda */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por proyecto, cliente o dirección..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtros por Estado */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          <TouchableOpacity
            onPress={() => setSelectedFilter('all')}
            style={[styles.filterChip, selectedFilter === 'all' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'all' && styles.filterChipTextActive,
              ]}
            >
              Todos ({projects.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('approved')}
            style={[styles.filterChip, selectedFilter === 'approved' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'approved' && styles.filterChipTextActive,
              ]}
            >
              Aprobados
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('in_review')}
            style={[styles.filterChip, selectedFilter === 'in_review' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'in_review' && styles.filterChipTextActive,
              ]}
            >
              En Revisión
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedFilter('draft')}
            style={[styles.filterChip, selectedFilter === 'draft' && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedFilter === 'draft' && styles.filterChipTextActive,
              ]}
            >
              Borradores
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Lista de Proyectos de Diseño */}
      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredProjects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="layers-outline" size={40} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>No hay proyectos de diseño</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? 'Ningún proyecto coincide con la búsqueda.'
                : 'Crea tu primer diseño desde un prospecto en el CRM o visita técnica.'}
            </Text>
          </View>
        ) : (
          filteredProjects.map((project) => {
            const activeVer =
              project.versions.find((v) => v.id === project.activeVersionId) ||
              project.versions[0];
            const spacesCount = activeVer ? activeVer.spaces.length : 0;
            const totalModules = activeVer
              ? activeVer.spaces.reduce((acc, sp) => acc + sp.modules.length, 0)
              : 0;
            const isApproved = activeVer?.status === 'approved';

            return (
              <TouchableOpacity
                key={project.id}
                activeOpacity={0.9}
                onPress={() => router.push(`/designs/${project.id}` as any)}
                style={styles.cardContainer}
                accessibilityRole="button"
                accessibilityLabel={`Abrir diseño ${project.projectName}`}
              >
                {/* Cabecera de la Tarjeta */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.projectTitle} numberOfLines={2}>
                      {project.projectName}
                    </Text>
                    <View style={styles.clientRow}>
                      <Ionicons name="person-outline" size={13} color="#64748B" />
                      <Text style={styles.clientName}>{project.clientName}</Text>
                      <Text style={styles.bulletSeparator}>·</Text>
                      <View style={styles.versionBadge}>
                        <Text style={styles.versionBadgeText}>
                          v{activeVer?.versionNumber.toFixed(1) || '1.0'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Estado de Aprobación */}
                  <View
                    style={[
                      styles.statusPill,
                      isApproved ? styles.statusApproved : styles.statusDraft,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        isApproved ? styles.statusApprovedText : styles.statusDraftText,
                      ]}
                    >
                      {isApproved ? 'APROBADO' : 'EN DESARROLLO'}
                    </Text>
                  </View>
                </View>

                {/* Ubicación de la Obra */}
                <View style={styles.addressRow}>
                  <Ionicons name="location-outline" size={14} color="#94A3B8" />
                  <Text style={styles.addressText} numberOfLines={1}>
                    {project.clientAddress}
                  </Text>
                </View>

                {/* Métricas del Proyecto (Espacios, Módulos, Planos) */}
                <View style={styles.metricsBox}>
                  <View style={styles.metricItem}>
                    <Ionicons name="cube-outline" size={15} color={Colors.primary} />
                    <Text style={styles.metricValue}>
                      {spacesCount} {spacesCount === 1 ? 'Espacio' : 'Espacios'}
                    </Text>
                  </View>
                  <View style={styles.metricSeparator} />
                  <View style={styles.metricItem}>
                    <Ionicons name="grid-outline" size={15} color={Colors.primary} />
                    <Text style={styles.metricValue}>
                      {totalModules} {totalModules === 1 ? 'Módulo' : 'Módulos'}
                    </Text>
                  </View>
                  <View style={styles.metricSeparator} />
                  <View style={styles.metricItem}>
                    <Ionicons name="time-outline" size={15} color="#64748B" />
                    <Text style={styles.metricValue}>
                      {project.versions.length} {project.versions.length === 1 ? 'Versión' : 'Versiones'}
                    </Text>
                  </View>
                </View>

                {/* Footer de la Tarjeta */}
                <View style={styles.cardFooter}>
                  <Text style={styles.touchHint}>Toca para ver planos y medidas</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  headerTitles: {
    flex: 1,
    marginLeft: 12,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  catalogBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    height: '100%',
  },
  filtersScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.06)',
      },
      default: {
        elevation: 2,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  projectTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 21,
    marginBottom: 4,
  },
  clientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clientName: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  bulletSeparator: {
    fontSize: 12,
    color: '#94A3B8',
  },
  versionBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  versionBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  statusApproved: {
    backgroundColor: '#ECFDF5',
  },
  statusApprovedText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#047857',
  },
  statusDraft: {
    backgroundColor: '#FEF3C7',
  },
  statusDraftText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#B45309',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  addressText: {
    fontSize: 12,
    color: '#64748B',
  },
  metricsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: 9,
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  metricSeparator: {
    width: 1,
    height: 14,
    backgroundColor: '#E2E8F0',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  touchHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
});
