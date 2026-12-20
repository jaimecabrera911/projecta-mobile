// Detalle de Cobros de una obra: hitos del acuerdo, abonos registrados y exportación PDF.
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Toast, type ToastType } from '@/components/ui/Toast';
import {
  PaymentFormModal,
  PaymentVoidModal,
  PaymentsMilestonesList,
  PaymentsRecordsList,
  createPayment,
  downloadProjectStatementPdf,
  updatePayment,
  useProjectPayments,
  voidPayment,
  type CreatePaymentPayload,
  type PaymentRecord,
} from '@/features/payments';
import { formatMoney } from '@/lib/budget-math';
import { safeBack } from '@/lib/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export default function ProjectPaymentsDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ projectId: string }>();
  const projectId = Array.isArray(params.projectId) ? params.projectId[0] : params.projectId;
  const canView = useAuthStore((s) => s.hasPermission('payments.view'));
  const canManage = useAuthStore((s) => s.hasPermission('payments.manage'));
  const { detail, loading, error, reload } = useProjectPayments(projectId);

  const [formVisible, setFormVisible] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [voidTarget, setVoidTarget] = useState<PaymentRecord | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'success' });

  const showToast = (message: string, type: ToastType = 'success') => {
    setToast({ visible: true, message, type });
  };

  const openCreate = () => {
    setEditingPayment(null);
    setFormVisible(true);
  };

  const openEdit = (payment: PaymentRecord) => {
    setEditingPayment(payment);
    setFormVisible(true);
  };

  const closeForm = () => {
    setFormVisible(false);
    setEditingPayment(null);
  };

  const handleSubmitPayment = async (payload: CreatePaymentPayload) => {
    if (!projectId) return;
    if (editingPayment) {
      await updatePayment(projectId, editingPayment.id, payload);
      closeForm();
      showToast('Abono actualizado correctamente');
    } else {
      await createPayment(projectId, payload);
      closeForm();
      showToast('Abono registrado correctamente');
    }
    await reload();
  };

  const handleConfirmVoid = async (reason: string) => {
    if (!projectId || !voidTarget) return;
    await voidPayment(projectId, voidTarget.id, reason);
    setVoidTarget(null);
    showToast('Abono anulado correctamente', 'info');
    await reload();
  };

  const handleDownloadPdf = async () => {
    if (!projectId || pdfBusy) return;
    setPdfBusy(true);
    try {
      await downloadProjectStatementPdf(projectId, detail?.project.name ?? 'obra');
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : 'No se pudo generar el estado de cuenta',
        'danger',
      );
    } finally {
      setPdfBusy(false);
    }
  };

  if (!canView) {
    return (
      <View style={styles.centerBox} testID="payments-detail-access-denied">
        <Ionicons name="lock-closed-outline" size={40} color={Colors.textMuted} />
        <Text style={styles.centerTitle}>Sin acceso a Cobros</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/payments')} />
      </View>
    );
  }

  if (loading && !detail) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingText}>Cargando cobros de la obra...</Text>
      </View>
    );
  }

  if (error && !detail) {
    return (
      <View style={styles.centerBox} testID="payments-detail-error">
        <Ionicons name="alert-circle-outline" size={40} color={Colors.danger} />
        <Text style={styles.centerTitle}>No se pudo cargar el detalle</Text>
        <Text style={styles.errorText}>{error}</Text>
        <View style={styles.centerActions}>
          <Button label="Volver" variant="outline" onPress={() => safeBack('/payments')} />
          <Button label="Reintentar" variant="primary" onPress={() => void reload()} />
        </View>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.centerBox}>
        <Ionicons name="document-outline" size={40} color={Colors.textMuted} />
        <Text style={styles.centerTitle}>Obra no encontrada</Text>
        <Button label="Volver a Cobros" variant="outline" onPress={() => router.replace('/payments' as any)} />
      </View>
    );
  }

  const { project, milestones, payments } = detail;
  const activeCount = payments.filter((p) => !p.voidedAt).length;
  const progressWidth = Math.max(0, Math.min(100, detail.progressPercentage));

  return (
    <View style={styles.container} testID="payments-detail-screen">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => safeBack('/payments')}
            style={styles.backBtn}
            accessibilityLabel="Volver a Cobros"
            testID="payments-detail-back-btn"
          >
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {project.name}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {project.clientName || 'Sin cliente'}
              {project.code ? ` · ${project.code}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Button
            label={pdfBusy ? 'Generando PDF...' : 'Estado de cuenta PDF'}
            variant="outline"
            loading={pdfBusy}
            icon={<Ionicons name="download-outline" size={17} color={Colors.secondary} />}
            onPress={handleDownloadPdf}
            style={{ flex: 1 }}
            testID="payments-detail-pdf-btn"
          />
          {canManage ? (
            <Button
              label="Registrar abono"
              variant="primary"
              icon={<Ionicons name="add" size={18} color={Colors.textInverse} />}
              onPress={openCreate}
              style={{ flex: 1 }}
              testID="payments-detail-add-btn"
            />
          ) : null}
        </View>

        {!project.hasBudget ? (
          <View style={styles.warningBox} testID="payments-no-budget-warning">
            <Ionicons name="warning-outline" size={16} color={Colors.warningDark} />
            <Text style={styles.warningText}>
              Esta obra no tiene un presupuesto firmado enlazado: el valor del contrato se estima
              con el presupuesto inicial de la obra.
            </Text>
          </View>
        ) : null}

        {project.hasBudget && !project.hasAgreements ? (
          <View style={styles.infoBox} testID="payments-default-agreements-warning">
            <Ionicons name="information-circle-outline" size={16} color={Colors.info} />
            <Text style={styles.infoText}>
              El presupuesto no tiene acuerdos de pago guardados; se usan los hitos por defecto
              40/40/20.
            </Text>
          </View>
        ) : null}

        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SALDO PENDIENTE POR COBRAR</Text>
          <Text style={styles.summaryAmount}>{formatMoney(detail.pendingBalance)}</Text>

          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressWidth}%` }]} />
            </View>
            <Text style={styles.progressText}>{detail.progressPercentage}% cobrado</Text>
          </View>

          <View style={styles.splitGrid}>
            <View style={styles.splitCell}>
              <Text style={styles.splitLabel}>CONTRATO</Text>
              <Text style={styles.splitVal}>{formatMoney(detail.contractTotal)}</Text>
            </View>
            <View style={styles.splitCell}>
              <Text style={styles.splitLabel}>COBRADO</Text>
              <Text style={[styles.splitVal, { color: Colors.successDark }]}>
                {formatMoney(detail.totalPaid)}
              </Text>
            </View>
            <View style={styles.splitCell}>
              <Text style={styles.splitLabel}>VENCIDO</Text>
              <Text
                style={[
                  styles.splitVal,
                  detail.overdueAmount > 0 && { color: Colors.dangerDark },
                ]}
              >
                {formatMoney(detail.overdueAmount)}
              </Text>
            </View>
            {detail.creditBalance > 0 ? (
              <View style={styles.splitCell}>
                <Text style={styles.splitLabel}>SALDO A FAVOR</Text>
                <Text style={[styles.splitVal, { color: Colors.infoHover }]}>
                  {formatMoney(detail.creditBalance)}
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Hitos de pago</Text>
            <Text style={styles.sectionSubtitle}>
              {milestones.length} hito{milestones.length === 1 ? '' : 's'} · imputación automática
              FIFO
            </Text>
          </View>
          {detail.overdueAmount > 0 ? (
            <Badge label="Hay vencidos" variant="danger" size="sm" />
          ) : null}
        </View>
        <PaymentsMilestonesList milestones={milestones} />

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Abonos registrados</Text>
            <Text style={styles.sectionSubtitle}>
              {activeCount} abono{activeCount === 1 ? '' : 's'} activo
              {activeCount === 1 ? '' : 's'}
            </Text>
          </View>
        </View>
        <PaymentsRecordsList
          payments={payments}
          canManage={canManage}
          onEdit={openEdit}
          onVoid={setVoidTarget}
        />
      </ScrollView>

      <PaymentFormModal
        visible={formVisible}
        mode={editingPayment ? 'edit' : 'create'}
        initial={editingPayment}
        onClose={closeForm}
        onSubmit={handleSubmitPayment}
        testID="payments-detail-form-modal"
      />

      <PaymentVoidModal
        visible={Boolean(voidTarget)}
        payment={voidTarget}
        onClose={() => setVoidTarget(null)}
        onConfirm={handleConfirmVoid}
        testID="payments-detail-void-modal"
      />

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onDismiss={() => setToast((prev) => ({ ...prev, visible: false }))}
        testID="payments-detail-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  centerTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  centerActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    textAlign: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  backBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.warningLight,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  warningText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.warningDark,
    flex: 1,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: Colors.infoLight,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  infoText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
    flex: 1,
  },
  summaryCard: {
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  summaryLabel: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  summaryAmount: {
    ...Typography.headline,
    fontSize: 24,
    color: Colors.secondary,
    marginTop: 2,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.full,
    backgroundColor: Colors.success,
  },
  progressText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  splitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
  },
  splitCell: {
    width: '50%',
    paddingBottom: Spacing.xs,
  },
  splitLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  splitVal: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  sectionSubtitle: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
});
