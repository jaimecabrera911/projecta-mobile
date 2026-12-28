// src/app/proposals/[id].tsx
// RF-016 / RF-018: Propuesta Comercial Digital con Firma Electrónica Táctil.
import { SharePortalButton } from '@/features/portal/components/SharePortalButton';
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCrmAssignees } from '@/features/crm/hooks/use-crm-assignees';
import { SignatureImage } from '@/features/budgets/components/SignatureImage';
import { SignatureInput } from '@/features/budgets/components/SignatureInput';
import { ProposalScopeTable } from '@/features/budgets/components/ProposalScopeTable';
import { ProposalTransferCard } from '@/features/budgets/components/ProposalTransferCard';
import { useBudgetStore } from '@/stores/budget-store';
import { useProjectStore } from '@/stores/project-store';
import { useAuthStore } from '@/stores/auth-store';
import { useLeadStore } from '@/stores/lead-store';
import { useCrmStore } from '@/stores/crm-store';
import {
  formatMoney,
  calcBudgetSummary,
  pricingConfigFromBudget,
} from '@/lib/budget-math';
import {
  describeAgreementSchedule,
  getAgreementBaseDate,
  paymentAgreementAmount,
  resolvePaymentAgreements,
} from '@/lib/payment-agreements';
import { Toast } from '@/components/ui/Toast';
import { downloadProposalPdf } from '@/features/documents/api';
import { usePdfDownload } from '@/features/documents/use-pdf-download';
import { resolveCompanyIdentity } from '@/lib/company-config';
import { ApiError } from '@/lib/api-client';
import { safeBack } from '@/lib/navigation';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';

export default function ProposalViewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { budgets, fetchBudgets, signBudget } = useBudgetStore();
  const {
    createProjectRemote,
    projects,
    fetchProjects,
    isLoading: projectsLoading,
  } = useProjectStore();
  const canViewQuotes = useAuthStore((s) => s.hasPermission('budgets.view') || s.hasPermission('crm.quotes.view'));
  const canViewProjects = useAuthStore((s) => s.hasPermission('projects.view'));
  const activeTenantName = useAuthStore((s) => s.activeTenant?.name);
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));

  const budget = budgets.find((b) => b.id === id);
  const companyIdentity = resolveCompanyIdentity(activeTenantName);
  const [signingProposal, setSigningProposal] = useState(false);
  const [postSignVisible, setPostSignVisible] = useState(false);
  const [postSignProjectId, setPostSignProjectId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!budget && canViewQuotes) {
        void fetchBudgets();
      }
      if (
        budget &&
        budget.status === 'approved' &&
        budget.signature &&
        canViewProjects &&
        !signingProposal &&
        !postSignVisible
      ) {
        void fetchProjects();
      }
    }, [
      budget,
      canViewQuotes,
      fetchBudgets,
      canViewProjects,
      fetchProjects,
      signingProposal,
      postSignVisible,
    ])
  );

  const [signerName, setSignerName] = useState(budget?.client_name || '');
  const [signerId, setSignerId] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [signatureUri, setSignatureUri] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const { assignees } = useCrmAssignees();
  const pdf = usePdfDownload();

  if (!canViewMargins) {
    return (
      <View style={styles.notFoundContainer} testID="proposal-restricted">
        <Text style={styles.notFoundText}>No tienes permiso para ver precios de venta.</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/(tabs)')} />
      </View>
    );
  }

  if (!budget) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Propuesta no encontrada</Text>
        <Button label="Volver" variant="outline" onPress={() => safeBack('/(tabs)/budgets')} />
      </View>
    );
  }

  const allItems = budget.chapters.flatMap((c) => c.items);
  const pricingConfig = pricingConfigFromBudget(budget);
  const { taxTotals: taxCalculations } = calcBudgetSummary(allItems, pricingConfig);

  const isAlreadySigned = budget.status === 'approved' && budget.signature;
  const linkedProject = projects.find((p) => p.budget_id === budget.id);
  const paymentAgreements = resolvePaymentAgreements(budget.payment_agreements);
  const agreementBaseDate = getAgreementBaseDate(budget.signature?.signed_at);

  // Vendedor: el responsable actual del prospecto; si no se puede resolver, el registrado en el presupuesto.
  const leadAssigneeId = budget.lead_id
    ? useLeadStore.getState().leads.find((l) => l.id === budget.lead_id)?.assignedUserId
    : undefined;
  const sellerName =
    (leadAssigneeId && assignees.find((m) => m.userId === leadAssigneeId)?.name) ||
    budget.seller_name?.trim() ||
    null;

  const handleSignProposal = async () => {
    if (signingProposal) return;
    if (!termsAccepted) {
      notify('Aceptación de términos: Debes aceptar las condiciones y alcance técnico de la propuesta.', 'warning');
      return;
    }
    if (!signerName.trim() || !signerId.trim()) {
      notify('Datos requeridos: Ingresa el nombre y cédula/documento de quien firma.', 'warning');
      return;
    }
    if (!signatureUri) {
      notify('Firma requerida: Dibuja la firma en el recuadro o adjunta una imagen de la firma.', 'warning');
      return;
    }

    const signature = {
      signer_name: signerName.trim(),
      signer_id_number: signerId.trim(),
      signature_png_base64: signatureUri,
      signed_at: new Date().toISOString(),
      terms_accepted: true,
    };

    setSigningProposal(true);
    try {
      await signBudget(budget.id, signature);

      // RN-004 / RF-020: Conversión automática a Obra Activa.
      // El backend crea la obra al aprobar el presupuesto, así que primero se recupera
      // la obra vinculada y solo se crea manualmente si no existe.
      let projectId = linkedProject?.id ?? null;
      if (!projectId && canViewProjects) {
        await fetchProjects();
        projectId =
          useProjectStore
            .getState()
            .projects.find((p) => p.budget_id === budget.id)?.id ?? null;
      }

      if (!projectId) {
        // La dirección de la obra proviene del prospecto/cliente asociado al
        // presupuesto; no se fija una ubicación por defecto.
        const lead = budget.lead_id
          ? useLeadStore.getState().leads.find((l) => l.id === budget.lead_id)
          : undefined;
        const client = useCrmStore
          .getState()
          .clients.find((c) => c.id === lead?.clientId);

        const projectAddress = [
          client?.address,
          client?.city,
          lead?.address,
        ]
          .filter(Boolean)
          .join(', ')
          .trim();

        try {
          const created = await createProjectRemote({
            budgetId: budget.id,
            name: budget.title,
            address: projectAddress || 'Dirección por confirmar',
            clientName: budget.client_name,
            initialBudget: Math.round(taxCalculations.directCost),
          });
          projectId = created.id;
        } catch (err) {
          const code = err instanceof ApiError ? err.errorCode : '';
          if (
            code === 'BUDGET_ALREADY_HAS_PROJECT' ||
            code === 'DEAL_ALREADY_HAS_PROJECT'
          ) {
            await fetchProjects();
            projectId =
              useProjectStore
                .getState()
                .projects.find((p) => p.budget_id === budget.id)?.id ?? null;
            // El servidor la creó al firmar: falta asignarle equipo.
            if (projectId) useProjectStore.getState().promptTeam(projectId);
          } else {
            notify(`La propuesta quedó firmada, pero no se pudo crear la obra. ${errorMessage(err)}`, 'danger');
          }
        }
      }

      if (projectId) useProjectStore.getState().setActiveProjectId(projectId);
      setPostSignProjectId(projectId);
      setPostSignVisible(true);
    } catch {
      // signBudget ya avisó y revirtió la firma.
    } finally {
      setSigningProposal(false);
    }
  };

  const handleClosePostSign = () => {
    setPostSignVisible(false);
    safeBack('/(tabs)/budgets');
  };

  return (
    <View style={styles.container}>
      {/* Cabecera */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => safeBack('/(tabs)/budgets')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Propuesta Comercial</Text>
          <Text style={styles.headerSubtitle}>{budget.client_name}</Text>
        </View>
        <Badge
          label={isAlreadySigned ? 'Aprobada' : 'Pendiente Firma'}
          variant={isAlreadySigned ? 'success' : 'warning'}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} scrollEnabled={!isDrawing}>
        {budget.changes_requested_at ? (
          <Card style={styles.coverCard} testID="proposal-change-request">
            <Badge label="El cliente pidió cambios" variant="warning" />
            <Text>
              {budget.change_requested_by}: {budget.change_request_comment}
            </Text>
            <Text>Ajusta el presupuesto y vuelve a enviar el enlace: saldrá como nueva versión.</Text>
          </Card>
        ) : null}

        {/* Portada de la Propuesta */}
        <Card style={styles.coverCard}>
          <View style={styles.coverIconBox}>
            <Ionicons name="business" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.coverTitle}>{budget.title}</Text>
          {budget.proposal_code || budget.code ? (
            <Text style={styles.coverDate} testID="proposal-code">
              {[budget.proposal_code ? `Propuesta ${budget.proposal_code}` : null, budget.code ? `Presupuesto ${budget.code}` : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
          <Text style={styles.coverSubtitle}>
            Contratista General: {companyIdentity.name}
            {companyIdentity.taxId ? ` · NIT ${companyIdentity.taxId}` : ''}
          </Text>
          {sellerName ? (
            <Text style={styles.coverSubtitle} testID="proposal-seller">
              Vendedor: {sellerName}
            </Text>
          ) : null}
          <Text style={styles.coverDate}>
            Fecha de emisión: {new Date(budget.created_at).toLocaleDateString('es-CO')}
          </Text>
        </Card>

        {/* Alcance y Desglose por Secciones (Precios de Venta al Cliente) */}
        <ProposalScopeTable
          chapters={budget.chapters}
          pricing={pricingConfig}
          testID="proposal-scope"
        />

        {/* Liquidación Económica */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Liquidación económica</Text>
        </View>
        <Card style={styles.totalBox}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal de la Obra:</Text>
            <Text style={styles.priceVal}>{formatMoney(taxCalculations.subtotal)}</Text>
          </View>
          {budget.tax_scheme === 'exempt' ? (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Impuestos (IVA):</Text>
              <Text style={[styles.priceVal, { color: Colors.successDark, fontWeight: '700' }]}>
                Exento ($0)
              </Text>
            </View>
          ) : (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>
                {budget.tax_scheme === 'aiu'
                  ? `IVA s/ Utilidad (${budget.vat_percentage}%):`
                  : `IVA General (${budget.vat_percentage}%):`}
              </Text>
              <Text style={styles.priceVal}>{formatMoney(taxCalculations.taxAmount)}</Text>
            </View>
          )}
          <View style={[styles.priceRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalLabel}>TOTAL DE LA PROPUESTA:</Text>
            <Text style={styles.grandTotalVal}>{formatMoney(taxCalculations.grandTotal)}</Text>
          </View>
        </Card>

        {/* Botón Descargar PDF Formal HU-09 */}
        <Button
          label="Descargar Propuesta Comercial (PDF Formal)"
          variant="outline"
          icon={<Ionicons name="download-outline" size={18} color={Colors.secondary} />}
          loading={pdf.busy}
          testID="proposal-download-pdf-btn"
          onPress={() => pdf.run(() => downloadProposalPdf(budget.id, budget.title))}
          style={{ marginBottom: Spacing.md }}
        />

        <SharePortalButton
          target={{ budgetId: budget.id }}
          label="Enviar al cliente para firma"
          testID="proposal-share-portal-btn"
          style={{ marginBottom: Spacing.md }}
        />

        {/* Condiciones de Pago */}
        <Card style={styles.termsCard}>
          <Text style={styles.termsTitle}>Condiciones de Pago y Ejecución</Text>
          {paymentAgreements.map((agreement, index) => {
            const schedule = describeAgreementSchedule(agreement, agreementBaseDate);
            return (
              <View key={agreement.id} style={styles.termStep}>
                <Text style={styles.termStepNum}>{index + 1}.</Text>
                <View style={styles.termStepBody}>
                  <Text style={styles.termStepText}>{agreement.description}</Text>
                  <Text style={styles.termStepMeta}>
                    {agreement.percentage}% ·{' '}
                    {formatMoney(paymentAgreementAmount(agreement.percentage, taxCalculations.grandTotal))}
                  </Text>
                  {schedule ? (
                    <Text style={styles.termStepSchedule}>{schedule}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </Card>

        {/* ================= SECCIÓN DE FIRMA ELECTRÓNICA ================= */}
        {isAlreadySigned ? (
          <>
            <Card style={styles.signedSealCard}>
              <View style={styles.sealHeader}>
                <Ionicons name="shield-checkmark" size={28} color="#047857" />
                <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                  <Text style={styles.sealTitle}>DOCUMENTO FIRMADO Y APROBADO</Text>
                  <Text style={styles.sealSub}>Línea Base Contractual Congelada</Text>
                </View>
              </View>
              <View style={styles.sealInfoRow}>
                <Text style={styles.sealLabel}>Firmado por:</Text>
                <Text style={styles.sealVal}>{budget.signature?.signer_name}</Text>
              </View>
              {sellerName ? (
                <View style={styles.sealInfoRow}>
                  <Text style={styles.sealLabel}>Vendedor:</Text>
                  <Text style={styles.sealVal}>{sellerName}</Text>
                </View>
              ) : null}
              <View style={styles.sealInfoRow}>
                <Text style={styles.sealLabel}>Documento:</Text>
                <Text style={styles.sealVal}>{budget.signature?.signer_id_number}</Text>
              </View>
              <View style={styles.sealInfoRow}>
                <Text style={styles.sealLabel}>Fecha y Hora:</Text>
                <Text style={styles.sealVal}>
                  {budget.signature?.signed_at ? new Date(budget.signature.signed_at).toLocaleString('es-CO') : ''}
                </Text>
              </View>
              {budget.signature?.signature_png_base64?.startsWith('data:image/') ? (
                <SignatureImage uri={budget.signature.signature_png_base64} style={{ marginTop: Spacing.sm }} testID="proposal-signature-image" />
              ) : null}
            </Card>
            <ProposalTransferCard
              budget={budget}
              projectId={linkedProject?.id}
              loadingProject={!linkedProject && projectsLoading}
            />
          </>
        ) : (
          <Card style={styles.signatureBox}>
            <Text style={styles.signatureTitle}>Firma Electrónica del Cliente</Text>
            <Text style={styles.signatureSub}>
              Firma con el mouse o el dedo, o adjunta una imagen de la firma, para aceptar esta propuesta
            </Text>

            <Input
              label="Nombre Completo del Firmante"
              required
              value={signerName}
              onChangeText={setSignerName}
              placeholder="Nombre del cliente..."
            />

            <Input
              label="Documento de Identidad (Cédula / NIT)"
              required
              value={signerId}
              onChangeText={setSignerId}
              placeholder="CC. 1.020.345.678"
            />

            <Text style={styles.canvasLabel}>Firma del cliente:</Text>
            <SignatureInput onChange={setSignatureUri} onDrawingChange={setIsDrawing} testID="proposal-signature" />

            {/* Checkbox Aceptación */}
            <TouchableOpacity
              onPress={() => setTermsAccepted(!termsAccepted)}
              style={styles.termsCheckbox}
            >
              <Ionicons
                name={termsAccepted ? 'checkbox' : 'square-outline'}
                size={22}
                color={termsAccepted ? Colors.primary : Colors.textMuted}
              />
              <Text style={styles.termsCheckboxText}>
                He leído y acepto el alcance técnico, especificaciones y condiciones comerciales descritas.
              </Text>
            </TouchableOpacity>

            <Button
              label="Firmar y Aprobar Propuesta"
              variant="primary"
              size="lg"
              loading={signingProposal}
              disabled={signingProposal}
              onPress={() => void handleSignProposal()}
              style={{ marginTop: Spacing.md }}
            />
          </Card>
        )}
      </ScrollView>

      {/* Modal posterior a la firma: opción de trasladar secciones e ítems al proyecto */}
      <Modal
        visible={postSignVisible}
        transparent
        animationType="fade"
        onRequestClose={handleClosePostSign}
      >
        <View style={styles.postSignOverlay}>
          <View style={styles.postSignCard} testID="proposal-post-sign-modal">
            <View style={styles.postSignHeaderRow}>
              <View style={styles.postSignIconBox}>
                <Ionicons name="checkmark-circle" size={28} color={Colors.successDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.postSignTitle}>Propuesta firmada</Text>
                <Text style={styles.postSignSubtitle}>
                  Presupuesto congelado como línea base contractual
                </Text>
              </View>
            </View>
            <Text style={styles.postSignBody}>
              La obra quedó activa. Puedes trasladar ahora las secciones e ítems del
              presupuesto al control de Costos del proyecto.
            </Text>
            <ProposalTransferCard
              budget={budget}
              projectId={postSignProjectId ?? undefined}
              testID="post-sign-transfer-card"
            />
            <Button
              label="Volver a presupuestos"
              variant="outline"
              size="md"
              onPress={handleClosePostSign}
              testID="proposal-post-sign-close-btn"
            />
          </View>
        </View>
      </Modal>

      <Toast
        visible={pdf.toast.visible}
        message={pdf.toast.message}
        type={pdf.toast.type}
        onDismiss={pdf.dismiss}
        testID="proposal-pdf-toast"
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
  headerTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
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
  coverCard: {
    alignItems: 'center',
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  coverIconBox: {
    width: 54,
    height: 54,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  coverTitle: {
    ...Typography.headline,
    color: Colors.secondary,
    textAlign: 'center',
  },
  coverSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  coverDate: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  sectionHeader: {
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  totalBox: {
    marginVertical: Spacing.md,
    backgroundColor: Colors.surface,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  priceLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  priceVal: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  grandTotalRow: {
    borderTopWidth: 1.5,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  grandTotalLabel: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  grandTotalVal: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.primaryHover,
  },
  termsCard: {
    marginBottom: Spacing.md,
  },
  termsTitle: {
    ...Typography.bodyBold,
    color: Colors.secondary,
    marginBottom: Spacing.sm,
  },
  termStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    marginVertical: 3,
  },
  termStepNum: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  termStepBody: {
    flex: 1,
    gap: 2,
  },
  termStepText: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  termStepMeta: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  termStepSchedule: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
  },
  signatureBox: {
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  signatureTitle: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  signatureSub: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  canvasLabel: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  signatureCanvas: {
    height: 120,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: Colors.borderMedium,
    borderStyle: 'dashed',
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signatureCanvasSigned: {
    borderColor: Colors.success,
    backgroundColor: Colors.successLight,
    borderStyle: 'solid',
  },
  canvasPlaceholder: {
    alignItems: 'center',
    gap: 4,
  },
  canvasPlaceholderText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  simulatedSignature: {
    alignItems: 'center',
  },
  simulatedSignatureText: {
    ...Typography.bodyBold,
    color: '#047857',
  },
  simulatedSignatureSub: {
    ...Typography.caption,
    fontSize: 10,
    color: '#047857',
  },
  clearSignBtn: {
    alignSelf: 'flex-end',
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  clearSignText: {
    ...Typography.caption,
    color: Colors.danger,
    fontWeight: '600',
  },
  termsCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  termsCheckboxText: {
    ...Typography.caption,
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  signedSealCard: {
    backgroundColor: Colors.successLight,
    borderWidth: 1.5,
    borderColor: Colors.success,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  postSignOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  postSignCard: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  postSignHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  postSignIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postSignTitle: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
  },
  postSignSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  postSignBody: {
    ...Typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  sealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#A7F3D0',
    paddingBottom: Spacing.sm,
  },
  sealTitle: {
    ...Typography.bodyBold,
    color: '#065F46',
  },
  sealSub: {
    ...Typography.caption,
    color: '#047857',
  },
  sealInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 2,
  },
  sealLabel: {
    ...Typography.caption,
    color: '#065F46',
    fontWeight: '600',
  },
  sealVal: {
    ...Typography.caption,
    color: '#065F46',
    fontWeight: '700',
  },
});
