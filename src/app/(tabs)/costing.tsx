// src/app/(tabs)/costing.tsx
// Tab 3: Control Financiero de Obras (Job Costing) y Órdenes de Cambio.
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatMoney } from '@/lib/budget-math';
import { useCostingStore } from '@/stores/costing-store';
import { useProjectStore } from '@/stores/project-store';
import { useRoleStore } from '@/stores/role-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function CostingScreen() {
  const router = useRouter();
  const { activeProjectId, getActiveProject } = useProjectStore();
  const activeProject = getActiveProject();
  const { chapters, expenses, changeOrders, getProjectSummary } = useCostingStore();
  const { roleConfig } = useRoleStore();

  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);

  const summary = getProjectSummary(activeProjectId);

  const getStatusColor = (status: 'normal' | 'warning' | 'danger') => {
    switch (status) {
      case 'danger':
        return Colors.danger;
      case 'warning':
        return Colors.warning;
      case 'normal':
      default:
        return Colors.success;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Encabezado del Proyecto Activo */}
        <View style={styles.projectHeaderBanner}>
          <Text style={styles.projectBannerTitle}>
            {activeProject ? activeProject.name : 'Obra en Ejecución'}
          </Text>
          <Text style={styles.projectBannerAddress}>
            {activeProject ? activeProject.address : 'Dirección por confirmar'}
          </Text>
        </View>

        {/* ================= RESUMEN DE JOB COSTING ================= */}
        {roleConfig.canViewFinancialMargins ? (
          <Card style={styles.kpiContainer}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>PRESUPUESTO META</Text>
                <Text style={styles.kpiValueSecondary}>
                  {formatMoney(summary.totalBudget)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>COSTO REAL EJECUTADO</Text>
                <Text style={styles.kpiValueSpent}>
                  {formatMoney(summary.totalSpent)}
                </Text>
              </View>
            </View>

            <View style={styles.kpiDivider} />

            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>SALDO DISPONIBLE</Text>
                <Text
                  style={[
                    styles.kpiValueRemaining,
                    summary.remaining < 0 && styles.kpiValueDanger,
                  ]}
                >
                  {formatMoney(summary.remaining)}
                </Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiLabel}>UTILIZACIÓN</Text>
                <Text
                  style={[
                    styles.kpiValuePercentage,
                    {
                      color:
                        summary.utilizationPct >= 100
                          ? Colors.danger
                          : summary.utilizationPct >= 85
                          ? Colors.warning
                          : Colors.success,
                    },
                  ]}
                >
                  {summary.utilizationPct}%
                </Text>
              </View>
            </View>

            {/* Barra de Progreso Presupuestal */}
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(summary.utilizationPct, 100)}%`,
                    backgroundColor:
                      summary.utilizationPct >= 100
                        ? Colors.danger
                        : summary.utilizationPct >= 85
                        ? Colors.warning
                        : Colors.success,
                  },
                ]}
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.kpiContainer}>
            <View style={styles.fieldRestrictedNotice}>
              <Ionicons name="shield-checkmark" size={24} color="#1D4ED8" />
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={styles.fieldNoticeTitle}>Modo Operativo de Campo</Text>
                <Text style={styles.fieldNoticeDesc}>
                  Como residente o maestro, puedes registrar compras menores con foto de factura y reportar novedades de obra.
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Botón Principal de Acción de Campo: Registrar Gasto con Cámara */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/expenses/new' as any)}
          style={styles.quickExpenseBtn}
        >
          <View style={styles.expenseBtnIconBox}>
            <Ionicons name="camera" size={20} color={Colors.textInverse} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.expenseBtnTitle}>Registrar Gasto de Obra</Text>
            <Text style={styles.expenseBtnSub}>Captura foto obligatoria del recibo o factura</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.textInverse} />
        </TouchableOpacity>

        {/* ================= CONTROL POR SECCIONES ================= */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Control por Secciones</Text>
          <Text style={styles.sectionCount}>{chapters.length} secciones</Text>
        </View>

        {chapters.map((ch) => (
          <Card key={ch.chapter_id} style={styles.chapterCard}>
            <View style={styles.chapterTop}>
              <Text style={styles.chapterName} numberOfLines={1}>
                {ch.name}
              </Text>
              <Badge
                label={
                  ch.status === 'danger'
                    ? 'Sobrecosto'
                    : ch.status === 'warning'
                    ? 'Alerta 85%'
                    : 'En Margen'
                }
                variant={ch.status === 'danger' ? 'danger' : ch.status === 'warning' ? 'warning' : 'success'}
              />
            </View>

            {roleConfig.canViewFinancialMargins ? (
              <View style={styles.chapterFinancials}>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>PRESUPUESTO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.current_budget)}</Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>GASTADO</Text>
                  <Text style={[styles.chFinVal, { color: getStatusColor(ch.status) }]}>
                    {formatMoney(ch.actual_spent)}
                  </Text>
                </View>
                <View style={styles.chFinCol}>
                  <Text style={styles.chFinLabel}>SALDO</Text>
                  <Text style={styles.chFinVal}>{formatMoney(ch.variance)}</Text>
                </View>
              </View>
            ) : (
              <Text style={styles.chFieldOnlyText}>
                {expenses.filter((e) => e.chapter_id === ch.chapter_id).length} gastos imputados a esta sección
              </Text>
            )}

            {/* Barra de progreso por capítulo */}
            <View style={styles.chProgressBarTrack}>
              <View
                style={[
                  styles.chProgressBarFill,
                  {
                    width: `${Math.min(ch.utilization_pct, 100)}%`,
                    backgroundColor: getStatusColor(ch.status),
                  },
                ]}
              />
            </View>
          </Card>
        ))}

        {/* ================= ÓRDENES DE CAMBIO (ADICIONALES) ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Órdenes de Cambio (Adicionales)</Text>
          <TouchableOpacity
            onPress={() => router.push('/change-orders/new' as any)}
            style={styles.addCoBtn}
          >
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addCoText}>Adicional</Text>
          </TouchableOpacity>
        </View>

        {changeOrders.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>
              No hay órdenes de cambio registradas. Todo trabajo extra debe formalizarse para blindar su cobro.
            </Text>
          </Card>
        ) : (
          changeOrders.map((co) => (
            <Card key={co.id} style={styles.coCard}>
              <View style={styles.coHeader}>
                <Text style={styles.coTitle}>{co.title}</Text>
                <Badge
                  label={co.status === 'approved' ? 'Firmado' : 'Pendiente Firma'}
                  variant={co.status === 'approved' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.coDesc}>{co.description}</Text>
              {roleConfig.canViewFinancialMargins && (
                <View style={styles.coPrices}>
                  <Text style={styles.coCost}>Costo: {formatMoney(co.cost_amount)}</Text>
                  <Text style={styles.coSale}>Precio Cliente: {formatMoney(co.sale_amount)}</Text>
                </View>
              )}
            </Card>
          ))
        )}

        {/* ================= GASTOS RECIENTES CON FOTOS ================= */}
        <View style={[styles.sectionHeader, { marginTop: Spacing.lg }]}>
          <Text style={styles.sectionTitle}>Últimos Gastos con Factura</Text>
          <Text style={styles.sectionCount}>{expenses.length} recibos</Text>
        </View>

        {expenses.map((exp) => (
          <Card key={exp.id} style={styles.expenseCard}>
            <View style={styles.expenseRow}>
              {/* Foto de recibo / Factura */}
              <TouchableOpacity
                onPress={() => setSelectedReceipt(exp.receipt_url)}
                style={styles.receiptThumbBox}
              >
                <Image source={{ uri: exp.receipt_url }} style={styles.receiptThumb} />
                <View style={styles.zoomBadge}>
                  <Ionicons name="search" size={10} color={Colors.textInverse} />
                </View>
              </TouchableOpacity>

              <View style={styles.expenseInfo}>
                <Text style={styles.expenseConcept}>{exp.concept}</Text>
                <Text style={styles.expenseVendor}>{exp.vendor} · {exp.date}</Text>
                <Text style={styles.expenseAuthor}>Registrado por {exp.registered_by}</Text>
              </View>

              {roleConfig.canViewFinancialMargins && (
                <Text style={styles.expenseAmount}>{formatMoney(exp.amount)}</Text>
              )}
            </View>
          </Card>
        ))}
      </ScrollView>

      {/* Lightbox Modal de Recibo / Factura */}
      <Modal
        visible={Boolean(selectedReceipt)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedReceipt(null)}
      >
        <View style={styles.lightboxContainer}>
          <TouchableOpacity
            style={styles.lightboxCloseBtn}
            onPress={() => setSelectedReceipt(null)}
          >
            <Ionicons name="close" size={24} color={Colors.textInverse} />
          </TouchableOpacity>
          {selectedReceipt && (
            <Image
              source={{ uri: selectedReceipt }}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  projectHeaderBanner: {
    marginBottom: Spacing.sm,
  },
  projectBannerTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  projectBannerAddress: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 13,
  },
  kpiContainer: {
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  kpiItem: {
    flex: 1,
  },
  kpiLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  kpiValueSecondary: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  kpiValueSpent: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.primaryHover,
  },
  kpiValueRemaining: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.successDark,
  },
  kpiValueDanger: {
    color: Colors.danger,
  },
  kpiValuePercentage: {
    ...Typography.headline,
    fontSize: 18,
  },
  kpiDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  fieldRestrictedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldNoticeTitle: {
    ...Typography.bodyBold,
    color: Colors.infoHover,
  },
  fieldNoticeDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  quickExpenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
    ...Shadows.fab,
  },
  expenseBtnIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  expenseBtnTitle: {
    ...Typography.bodyBold,
    fontSize: 15,
    color: Colors.textInverse,
  },
  expenseBtnSub: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.primarySubtle,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  sectionCount: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  addCoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  addCoText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  chapterCard: {
    marginBottom: Spacing.sm,
  },
  chapterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  chapterName: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  chapterFinancials: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: Spacing.xs,
  },
  chFinCol: {
    flex: 1,
  },
  chFinLabel: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  chFinVal: {
    ...Typography.body,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  chFieldOnlyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginVertical: 4,
  },
  chProgressBarTrack: {
    height: 4,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  chProgressBarFill: {
    height: '100%',
    borderRadius: Radii.full,
  },
  emptyCard: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  emptyCardText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  coCard: {
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  coHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  coTitle: {
    ...Typography.bodyBold,
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  coDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  coPrices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
  },
  coCost: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  coSale: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  expenseCard: {
    marginBottom: Spacing.sm,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  receiptThumbBox: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    marginRight: Spacing.sm,
  },
  receiptThumb: {
    width: '100%',
    height: '100%',
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radii.full,
    padding: 2,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseConcept: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
  },
  expenseVendor: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  expenseAuthor: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  expenseAmount: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    marginLeft: Spacing.sm,
  },
  lightboxContainer: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  lightboxCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radii.full,
    padding: Spacing.sm,
    zIndex: 10,
  },
  lightboxImage: {
    width: '100%',
    height: '80%',
    borderRadius: Radii.md,
  },
});
