import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import type { PlatformTenantOverview } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface TenantDetailModalProps {
  visible: boolean;
  tenantId: string | null;
  onClose: () => void;
  loadOverview: (tenantId: string) => Promise<PlatformTenantOverview>;
  onResendOwnerInvitation: (tenantId: string) => Promise<void>;
  onDeleteTenant: (tenantId: string) => Promise<void>;
}

export function TenantDetailModal({
  visible,
  tenantId,
  onClose,
  loadOverview,
  onResendOwnerInvitation,
  onDeleteTenant,
}: TenantDetailModalProps) {
  const [overview, setOverview] = useState<PlatformTenantOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!visible || !tenantId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reinicia/carga estado al cambiar la entrada del efecto
    setLoading(true);
    setError(null);
    void loadOverview(tenantId)
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el detalle del tenant.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, tenantId, loadOverview]);

  if (!visible || !tenantId) return null;

  const hasOwnerInvite = Boolean(
    overview?.pendingInvitations.some((inv) => inv.roleName.toLowerCase() === 'owner')
  );
  const canDelete = Boolean(overview && overview.members.length === 0);

  const handleResend = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    setError(null);
    try {
      await onResendOwnerInvitation(tenantId);
      const refreshed = await loadOverview(tenantId);
      setOverview(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo reenviar la invitación.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (actionLoading || !canDelete) return;
    setActionLoading(true);
    setError(null);
    try {
      await onDeleteTenant(tenantId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el tenant.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={actionLoading ? undefined : onClose} />
        <View style={styles.sheet} testID="tenant-detail-modal">
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="business" size={22} color={Colors.primary} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>{overview?.tenant.name ?? 'Detalle de Empresa'}</Text>
              <Text style={styles.subtitle}>
                {overview ? `Estado: ${overview.tenant.status.toUpperCase()}` : 'Cargando...'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} disabled={actionLoading}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {loading && !overview ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : overview ? (
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.kpiRow}>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>MIEMBROS</Text>
                  <Text style={styles.kpiValue}>{overview.members.length}</Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>OBRAS</Text>
                  <Text style={styles.kpiValue}>{overview.usage.projectsCount}</Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>TRATOS</Text>
                  <Text style={styles.kpiValue}>{overview.usage.dealsCount}</Text>
                </View>
                <View style={styles.kpi}>
                  <Text style={styles.kpiLabel}>PRESUP.</Text>
                  <Text style={styles.kpiValue}>{overview.usage.budgetsCount}</Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>Miembros ({overview.members.length})</Text>
              {overview.members.length === 0 ? (
                <Text style={styles.emptyText}>Sin miembros activos todavía.</Text>
              ) : (
                overview.members.map((m) => (
                  <View key={m.userId} style={styles.rowCard}>
                    <View style={styles.rowTexts}>
                      <Text style={styles.rowTitle}>{m.name}</Text>
                      <Text style={styles.rowSub}>{m.email}</Text>
                    </View>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{m.roleName.toUpperCase()}</Text>
                    </View>
                  </View>
                ))
              )}

              <Text style={styles.sectionTitle}>
                Invitaciones pendientes ({overview.pendingInvitations.length})
              </Text>
              {overview.pendingInvitations.length === 0 ? (
                <Text style={styles.emptyText}>No hay invitaciones pendientes.</Text>
              ) : (
                overview.pendingInvitations.map((inv) => (
                  <View key={inv.id} style={styles.rowCard}>
                    <View style={styles.rowTexts}>
                      <Text style={styles.rowTitle}>{inv.email}</Text>
                      <Text style={styles.rowSub}>
                        Expira: {new Date(inv.expiresAt).toLocaleDateString('es-CO')}
                      </Text>
                    </View>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{inv.roleName.toUpperCase()}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          ) : null}

          <View style={styles.actions}>
            {hasOwnerInvite && (
              <Button
                label="Reenviar invitación Owner"
                variant="outline"
                loading={actionLoading}
                onPress={() => void handleResend()}
                style={styles.actionBtn}
              />
            )}
            {canDelete && (
              <Button
                label="Eliminar tenant"
                variant="danger"
                loading={actionLoading}
                onPress={() => void handleDelete()}
                style={styles.actionBtn}
              />
            )}
            <Button label="Cerrar" variant="primary" onPress={onClose} style={styles.actionBtn} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.backdrop,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '88%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { ...Typography.title, color: Colors.secondary },
  subtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    margin: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
  },
  errorText: { ...Typography.caption, color: Colors.dangerDark, flex: 1 },
  loadingBox: { padding: Spacing.xl, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.lg, gap: Spacing.sm },
  kpiRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  kpi: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  kpiValue: { ...Typography.title, color: Colors.secondary, marginTop: 2 },
  sectionTitle: { ...Typography.bodyBold, color: Colors.secondary, marginTop: Spacing.sm },
  emptyText: { ...Typography.caption, color: Colors.textMuted },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
  },
  rowTexts: { flex: 1 },
  rowTitle: { ...Typography.bodyBold, color: Colors.text },
  rowSub: { ...Typography.caption, color: Colors.textSecondary },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
  },
  badgeText: { fontSize: 10, fontWeight: '800', color: Colors.primaryHover },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: { flex: 1, minWidth: 140 },
});
