// src/components/AppHeader.tsx
// Cabecera global de ObraFlow: selector de proyecto activo y selector dinámico de rol (RBAC).
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { useRoleStore, ROLES_CONFIG, type UserRole } from '@/stores/role-store';
import { useProjectStore } from '@/stores/project-store';

export function AppHeader() {
  const { activeRole, roleConfig, setActiveRole } = useRoleStore();
  const { projects, activeProjectId, setActiveProjectId, getActiveProject } = useProjectStore();
  const activeProject = getActiveProject();

  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [projectModalVisible, setProjectModalVisible] = useState(false);

  return (
    <View style={styles.headerContainer}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerContent}>
          {/* Logo ObraFlow */}
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Ionicons name="construct" size={16} color={Colors.textInverse} />
            </View>
            <View>
              <Text style={styles.brandTitle}>ObraFlow</Text>
              <TouchableOpacity
                onPress={() => setProjectModalVisible(true)}
                style={styles.projectSelectorBtn}
              >
                <Text style={styles.projectSelectorText} numberOfLines={1}>
                  {activeProject ? activeProject.name : 'Seleccionar Obra'}
                </Text>
                <Ionicons name="chevron-down" size={13} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Selector de Rol */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setRoleModalVisible(true)}
            style={[styles.roleButton, { borderColor: roleConfig.badgeColor }]}
          >
            <View style={[styles.roleAvatar, { backgroundColor: roleConfig.badgeColor }]}>
              <Text style={styles.roleAvatarText}>{roleConfig.avatar}</Text>
            </View>
            <View style={styles.roleInfo}>
              <Text style={styles.roleLabel}>{roleConfig.badgeText}</Text>
            </View>
            <Ionicons name="swap-horizontal" size={14} color={roleConfig.badgeColor} />
          </TouchableOpacity>
        </View>

        {/* Banner de protección de margen para personal de campo */}
        {roleConfig.isFieldOnly && (
          <View style={styles.fieldBanner}>
            <Ionicons name="shield-checkmark" size={13} color={Colors.infoHover} />
            <Text style={styles.fieldBannerText}>
              Modo Residente: Precios de venta y márgenes comerciales enmascarados
            </Text>
          </View>
        )}
      </SafeAreaView>

      {/* Modal Switcher de Rol */}
      <Modal
        visible={roleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRoleModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setRoleModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.sheetIndicator} />
            <Text style={styles.sheetTitle}>Cambiar Perfil de Usuario</Text>
            <Text style={styles.sheetSubtitle}>
              Prueba la experiencia adaptativa para cada rol operativo o directivo
            </Text>

            <ScrollView style={styles.rolesList}>
              {(Object.keys(ROLES_CONFIG) as UserRole[]).map((rKey) => {
                const conf = ROLES_CONFIG[rKey];
                const isSelected = activeRole === rKey;
                return (
                  <TouchableOpacity
                    key={rKey}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveRole(rKey);
                      setRoleModalVisible(false);
                    }}
                    style={[
                      styles.roleOptionCard,
                      isSelected && styles.roleOptionCardSelected,
                    ]}
                  >
                    <View style={[styles.optionAvatar, { backgroundColor: conf.badgeColor }]}>
                      <Text style={styles.optionAvatarText}>{conf.avatar}</Text>
                    </View>
                    <View style={styles.optionContent}>
                      <View style={styles.optionHeader}>
                        <Text style={styles.optionName}>{conf.name}</Text>
                        <View style={[styles.badgePill, { backgroundColor: conf.badgeBg }]}>
                          <Text style={[styles.badgePillText, { color: conf.badgeColor }]}>
                            {conf.badgeText}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.optionDesc}>{conf.description}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Selector de Proyecto */}
      <Modal
        visible={projectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProjectModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setProjectModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <View style={styles.sheetIndicator} />
            <Text style={styles.sheetTitle}>Seleccionar Obra Activa</Text>
            <Text style={styles.sheetSubtitle}>
              Los gastos, bitácoras y cronogramas se asociarán a este proyecto
            </Text>

            <ScrollView style={styles.rolesList}>
              {projects.map((proj) => {
                const isSelected = proj.id === activeProjectId;
                return (
                  <TouchableOpacity
                    key={proj.id}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveProjectId(proj.id);
                      setProjectModalVisible(false);
                    }}
                    style={[
                      styles.roleOptionCard,
                      isSelected && styles.roleOptionCardSelected,
                    ]}
                  >
                    <View style={[styles.optionAvatar, { backgroundColor: Colors.secondary }]}>
                      <Ionicons name="business" size={18} color={Colors.textInverse} />
                    </View>
                    <View style={styles.optionContent}>
                      <Text style={styles.optionName}>{proj.name}</Text>
                      <Text style={styles.optionDesc}>{proj.address}</Text>
                      <Text style={styles.optionClient}>Cliente: {proj.client_name}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadows.card,
  },
  safeArea: {
    backgroundColor: Colors.surface,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitle: {
    ...Typography.title,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.secondary,
    lineHeight: 18,
  },
  projectSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: 180,
  },
  projectSelectorText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
  },
  roleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceSubtle,
  },
  roleAvatar: {
    width: 22,
    height: 22,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleAvatarText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: '700',
  },
  roleInfo: {
    marginRight: 2,
  },
  roleLabel: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  fieldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 5,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#DBEAFE',
  },
  fieldBannerText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
    fontWeight: '600',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    maxHeight: '75%',
    ...Shadows.modal,
  },
  sheetIndicator: {
    width: 40,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sheetTitle: {
    ...Typography.headline,
    color: Colors.secondary,
    marginBottom: 4,
  },
  sheetSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  rolesList: {
    maxHeight: 380,
  },
  roleOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  roleOptionCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  optionAvatar: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionAvatarText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  optionContent: {
    flex: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 2,
  },
  optionName: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  badgePill: {
    paddingHorizontal: Spacing.xs + 2,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  badgePillText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  optionDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  optionClient: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
    marginTop: 2,
  },
});
