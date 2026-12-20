// src/app/portal/[id].tsx
// HU-19 / HU-20: Portal Web / Móvil Consolidado del Cliente sin Contraseña.
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
    Image,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { useProjectStore } from '@/stores/project-store';
import { useDailyLogStore } from '@/stores/daily-log-store';
import { useCostingStore } from '@/stores/costing-store';
import { useAuthStore } from '@/stores/auth-store';
import { formatMoney } from '@/lib/budget-math';
import { Toast } from '@/components/ui/Toast';
import {
  createPayment,
  downloadProjectStatementPdf,
  getProjectPaymentsDetail,
  type PaymentRecord,
} from '@/features/payments';
import { usePdfDownload } from '@/features/documents/use-pdf-download';
import { safeBack } from '@/lib/navigation';
import { notify } from '@/lib/notify';
import { UUID_REGEX } from '@/lib/uuid';

export default function ClientPortalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects } = useProjectStore();
  const { logs } = useDailyLogStore();
  const { changeOrders, approveChangeOrder } = useCostingStore();
  const activeTenantName = useAuthStore((s) => s.activeTenant?.name);

  const project = projects.find((p) => p.id === id) || projects[0];

  const [activeTab, setActiveTab] = useState<'finances' | 'documents' | 'progress'>('finances');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [contractTotal, setContractTotal] = useState<number | null>(null);
  const [savingPayment, setSavingPayment] = useState(false);
  const projectId = project?.id;
  useEffect(() => {
    if (!projectId || !UUID_REGEX.test(projectId)) return;
    let alive = true;
    getProjectPaymentsDetail(projectId)
      .then((detail) => {
        if (!alive) return;
        setPayments(detail.payments);
        setContractTotal(detail.contractTotal);
      })
      .catch((e) => alive && notify(e instanceof Error ? e.message : 'No se pudieron cargar los abonos', 'danger'));
    return () => {
      alive = false;
    };
  }, [projectId]);
  const [modalPaymentVisible, setModalPaymentVisible] = useState(false);
  const [newPayAmount, setNewPayAmount] = useState('');
  const [newPayMethod, setNewPayMethod] = useState('Transferencia Bancolombia');
  const pdf = usePdfDownload();

  if (!project) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Proyecto no encontrado</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/(tabs)')} />
      </View>
    );
  }

  const activePayments = payments.filter((p) => !p.voidedAt);
  const totalPaid = activePayments.reduce((acc, p) => acc + p.amount, 0);
  const effectiveContractTotal = contractTotal ?? project.total_contract_value;
  const pendingBalance = Math.max(0, effectiveContractTotal - totalPaid);

  // Filtrar solo bitácoras públicas para cliente (RN-007 / HU-18)
  const clientVisibleLogs = logs.filter((l) => l.visible_to_client);
  const clientPhotos = clientVisibleLogs.flatMap((l) => l.photos);

  const pendingChangeOrders = changeOrders.filter((c) => c.status === 'pending_signature');

  const handleAddPayment = async () => {
    const clean = parseInt(newPayAmount.replace(/[^0-9]/g, ''), 10);
    if (!clean || clean <= 0) {
      notify('Monto inválido: Ingresa un valor válido de abono.', 'warning');
      return;
    }
    if (savingPayment) return;
    setSavingPayment(true);
    try {
      const created = await createPayment(project.id, { amount: clean, method: newPayMethod });
      setPayments((prev) => [...prev, created]);
      setNewPayAmount('');
      setModalPaymentVisible(false);
      notify('Abono registrado: El saldo pendiente se ha actualizado automáticamente.', 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'No se pudo registrar el abono', 'danger');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleExportPdf = () =>
    pdf.run(() => downloadProjectStatementPdf(project.id, project.name));

  return (
    <View style={styles.container}>
      {/* Cabecera del Portal */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeBack('/(tabs)')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.portalBrand}>Portal del Cliente · ObraFlow</Text>
          <Text style={styles.portalProject} numberOfLines={1}>
            {project.name}
          </Text>
        </View>
        <Badge label="Enlace Seguro" variant="success" />
      </View>

      {/* Alerta si hay adicionales pendientes de firma */}
      {pendingChangeOrders.length > 0 && (
        <TouchableOpacity
          onPress={() => setActiveTab('documents')}
          style={styles.alertBanner}
        >
          <Ionicons name="notifications" size={18} color="#D97706" />
          <Text style={styles.alertBannerText} numberOfLines={2}>
            Tienes {pendingChangeOrders.length} orden(es) de cambio pendiente(s) de aprobación. Toca para revisar.
          </Text>
        </TouchableOpacity>
      )}

      {/* Pestañas de Navegación del Portal */}
      <View style={styles.portalTabsRow}>
        <TouchableOpacity
          onPress={() => setActiveTab('finances')}
          style={[styles.portalTabBtn, activeTab === 'finances' && styles.portalTabBtnActive]}
        >
          <Ionicons
            name="card"
            size={16}
            color={activeTab === 'finances' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.portalTabBtnText,
              activeTab === 'finances' && styles.portalTabBtnTextActive,
            ]}
          >
            Finanzas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('documents')}
          style={[styles.portalTabBtn, activeTab === 'documents' && styles.portalTabBtnActive]}
        >
          <Ionicons
            name="document-text"
            size={16}
            color={activeTab === 'documents' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.portalTabBtnText,
              activeTab === 'documents' && styles.portalTabBtnTextActive,
            ]}
          >
            Documentos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('progress')}
          style={[styles.portalTabBtn, activeTab === 'progress' && styles.portalTabBtnActive]}
        >
          <Ionicons
            name="images"
            size={16}
            color={activeTab === 'progress' ? Colors.primary : Colors.textMuted}
          />
          <Text
            style={[
              styles.portalTabBtnText,
              activeTab === 'progress' && styles.portalTabBtnTextActive,
            ]}
          >
            Avance ({clientPhotos.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ================= PESTAÑA 1: FINANZAS ================= */}
        {activeTab === 'finances' && (
          <View>
            <Card style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>SALDO PENDIENTE POR PAGAR</Text>
              <Text style={styles.balanceAmount}>{formatMoney(pendingBalance)}</Text>
              <View style={styles.balanceSplitRow}>
                <View style={styles.balanceSplitItem}>
                  <Text style={styles.splitLabel}>TOTAL CONTRATADO</Text>
                  <Text style={styles.splitVal}>{formatMoney(effectiveContractTotal)}</Text>
                </View>
                <View style={styles.balanceSplitItem}>
                  <Text style={styles.splitLabel}>ABONADO A LA FECHA</Text>
                  <Text style={[styles.splitVal, { color: Colors.successDark }]}>
                    {formatMoney(totalPaid)}
                  </Text>
                </View>
              </View>
            </Card>

            <View style={styles.actionsRow}>
              <Button
                label="Descargar Estado de Cuenta (PDF)"
                variant="outline"
                loading={pdf.busy}
                icon={<Ionicons name="download-outline" size={18} color={Colors.secondary} />}
                onPress={handleExportPdf}
                style={{ flex: 1, marginRight: Spacing.xs }}
              />
              <Button
                label="+ Registrar Abono"
                variant="primary"
                icon={<Ionicons name="add" size={18} color={Colors.textInverse} />}
                onPress={() => setModalPaymentVisible(true)}
                style={{ flex: 1 }}
              />
            </View>

            <Text style={styles.sectionHeaderTitle}>Histórico de Pagos y Anticipos</Text>
            {activePayments.map((p) => (
              <Card key={p.id} style={styles.paymentCard}>
                <View style={styles.paymentRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.paymentMethod}>
                      {p.method}
                      {p.bankName ? ` · ${p.bankName}` : ''}
                    </Text>
                    <Text style={styles.paymentDate}>
                      {p.date}
                      {p.reference ? ` · ${p.reference}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.paymentAmount}>{formatMoney(p.amount)}</Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ================= PESTAÑA 2: DOCUMENTOS ================= */}
        {activeTab === 'documents' && (
          <View>
            <Text style={styles.sectionHeaderTitle}>Órdenes de Cambio y Adicionales</Text>
            {changeOrders.map((co) => (
              <Card key={co.id} style={styles.documentCard}>
                <View style={styles.docHeader}>
                  <Text style={styles.docTitle}>{co.title}</Text>
                  <Badge
                    label={co.status === 'approved' ? 'Aprobado' : 'Pendiente'}
                    variant={co.status === 'approved' ? 'success' : 'warning'}
                  />
                </View>
                <Text style={styles.docDesc}>{co.description}</Text>
                <View style={styles.docFooter}>
                  <Text style={styles.docPrice}>Valor: {formatMoney(co.sale_amount)}</Text>
                  {co.status !== 'approved' && (
                    <Button
                      label="Firmar y Aprobar"
                      size="sm"
                      variant="primary"
                      icon={<Ionicons name="checkmark" size={14} color={Colors.textInverse} />}
                      onPress={() => {
                        approveChangeOrder(co.id, 'Firma Cliente Verificada');
                        notify('Adicional aprobado: Se ha registrado la aprobación formal del trabajo.', 'success');
                      }}
                    />
                  )}
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ================= PESTAÑA 3: AVANCE FOTOGRÁFICO ================= */}
        {activeTab === 'progress' && (
          <View>
            <Text style={styles.sectionHeaderTitle}>Registro Fotográfico de Avance</Text>
            {clientPhotos.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Ionicons name="images-outline" size={36} color={Colors.textMuted} />
                <Text style={styles.emptyText}>No hay fotografías públicas cargadas aún.</Text>
              </Card>
            ) : (
              <View style={styles.photosGrid}>
                {clientPhotos.map((photo) => (
                  <View key={photo.id} style={styles.photoBox}>
                    <Image source={{ uri: photo.url }} style={styles.photoImg} />
                    {photo.caption && (
                      <View style={styles.photoCaptionBox}>
                        <Text style={styles.photoCaptionText} numberOfLines={2}>
                          {photo.caption}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal Registrar Abono */}
      {modalPaymentVisible && (
        <View style={styles.modalBackdrop}>
          <View style={styles.modalPaymentCard}>
            <Text style={styles.modalPaymentTitle}>Registrar Abono o Anticipo</Text>
            <Input
              label="Monto Recibido"
              required
              keyboardType="numeric"
              value={newPayAmount}
              onChangeText={setNewPayAmount}
              placeholder="$ 4000000"
            />
            <Input
              label="Método o Banco"
              value={newPayMethod}
              onChangeText={setNewPayMethod}
              placeholder="Transferencia Bancolombia / Davivienda..."
            />
            <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm }}>
              <Button
                label="Cancelar"
                variant="outline"
                onPress={() => setModalPaymentVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Guardar Abono"
                variant="primary"
                loading={savingPayment}
                onPress={handleAddPayment}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      )}
      <Toast
        visible={pdf.toast.visible}
        message={pdf.toast.message}
        type={pdf.toast.type}
        onDismiss={pdf.dismiss}
        testID="portal-pdf-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  portalBrand: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.primaryHover,
    fontWeight: '700',
  },
  portalProject: {
    ...Typography.title,
    color: Colors.secondary,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  alertBannerText: {
    ...Typography.caption,
    color: '#B45309',
    fontWeight: '700',
    flex: 1,
  },
  portalTabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  portalTabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  portalTabBtnActive: {
    borderBottomColor: Colors.primary,
  },
  portalTabBtnText: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.textMuted,
  },
  portalTabBtnTextActive: {
    color: Colors.primaryHover,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notFoundText: {
    ...Typography.title,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  balanceCard: {
    backgroundColor: Colors.secondary,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  balanceLabel: {
    ...Typography.caption,
    fontSize: 10,
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  balanceAmount: {
    ...Typography.display,
    fontSize: 30,
    color: Colors.primary,
    marginVertical: 4,
  },
  balanceSplitRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  balanceSplitItem: {
    flex: 1,
  },
  splitLabel: {
    ...Typography.caption,
    fontSize: 9,
    color: '#94A3B8',
  },
  splitVal: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
    fontSize: 13,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  sectionHeaderTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
    marginBottom: Spacing.xs,
  },
  paymentCard: {
    marginBottom: Spacing.xs,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentMethod: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  paymentDate: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  paymentAmount: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.successDark,
  },
  documentCard: {
    marginBottom: Spacing.sm,
  },
  docHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  docTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
  },
  docDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  docFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  docPrice: {
    ...Typography.bodyBold,
    color: Colors.primaryHover,
  },
  emptyCard: {
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  photoBox: {
    width: '48%',
    height: 140,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoCaptionBox: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    padding: 6,
  },
  photoCaptionText: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textInverse,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  modalPaymentCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 400,
    ...Shadows.modal,
  },
  modalPaymentTitle: {
    ...Typography.headline,
    color: Colors.secondary,
    marginBottom: Spacing.md,
  },
});
