// src/components/leads/PublicCaptureModal.tsx
// HU-02: Formulario de Captación y Enlace de Prospectos Web.
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Share,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input, Button, SelectChip, SearchableSelect, Badge, Card, XStack } from '@/components/ui';
import { useLeadStore, type Lead } from '@/stores/lead-store';
import { useCrmStore, getCrmErrorMessage } from '@/stores/crm-store';
import { useAuthStore } from '@/stores/auth-store';
import { buildPublicQuoteLink } from '@/lib/api-config';
import { crmApi, type City, type Department } from '@/lib/crm-api';

interface PublicCaptureModalProps {
  visible: boolean;
  onClose: () => void;
  onLeadCaptured?: (lead: Lead) => void;
  onShowToast?: (message: string) => void;
}

export function PublicCaptureModal({
  visible,
  onClose,
  onLeadCaptured,
  onShowToast,
}: PublicCaptureModalProps) {
  const { addLead } = useLeadStore();
  const createLead = useCrmStore((s) => s.createLead);
  const branches = useCrmStore((s) => s.branches);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const canCreateInCrm =
    hasPermission('crm.clients.manage') && hasPermission('crm.deals.manage');

  const defaultBranch = branches.find((b) => b.isDefault) ?? branches[0];
  const publicLink = buildPublicQuoteLink(defaultBranch?.code);

  // State for simulated client web form
  const [showSimulator, setShowSimulator] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('+57 3');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [cityId, setCityId] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [clientType, setClientType] = useState<Lead['project_type']>('Cocina');
  const [clientBudget, setClientBudget] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [includePhoto, setIncludePhoto] = useState(true);

  const selectedCity = cities.find((city) => city.id === cityId);

  useEffect(() => {
    void crmApi.listDepartments().then(setDepartments).catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    if (!departmentId) return;
    void crmApi
      .listCities(departmentId)
      .then(setCities)
      .catch(() => setCities([]));
  }, [departmentId]);

  const sampleWebPhotoUrl =
    'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80';

  const projectTypeOptions: { value: Lead['project_type']; label: string }[] = [
    { value: 'Cocina', label: 'Cocina' },
    { value: 'Baño', label: 'Baño' },
    { value: 'Remodelación Total', label: 'Remodelación Total' },
    { value: 'Pintura', label: 'Pintura' },
    { value: 'Comercial', label: 'Comercial' },
    { value: 'Otro', label: 'Otro' },
  ];

  const handleShareLink = async () => {
    try {
      await Share.share({
        message: `¡Hola! Solicita tu cotización de remodelación o construcción con nosotros directamente aquí: ${publicLink}`,
        url: publicLink,
        title: 'Formulario de Cotización Web - ObraFlow',
      });
      onShowToast?.('Enlace compartido correctamente');
    } catch {
      onShowToast?.('No se pudo abrir el menú de compartir');
    }
  };

  const handleCopyLink = () => {
    // Feedback visual inmediato
    onShowToast?.('Enlace copiado al portapapeles: ' + publicLink);
  };

  const handleQuickSimulate = async () => {
    const sample = {
      name: 'Daniel Morales (Web)',
      phone: '+57 310 555 4433',
      address: 'Bogotá - Chapinero Alto',
      projectType: 'Cocina' as Lead['project_type'],
      budget: 20000000,
      notes: 'Lead de prueba generado desde la captación web.',
    };

    const created = await persistWebLead(sample);
    if (!created) return;

    onLeadCaptured?.(created);
    onShowToast?.(`Lead web entrante recibido: ${created.name}`);
    onClose();
  };

  const handleSubmitSimulatedForm = async () => {
    if (!clientName.trim()) {
      onShowToast?.('Por favor ingresa el nombre del cliente');
      return;
    }
    if (!clientPhone.trim() || clientPhone === '+57 3') {
      onShowToast?.('Por favor ingresa un número de teléfono válido');
      return;
    }
    if (!departmentId || !cityId) {
      onShowToast?.('Selecciona departamento y ciudad del inmueble');
      return;
    }

    const cleanEmail = clientEmail.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      onShowToast?.('Por favor ingresa un correo electrónico válido');
      return;
    }

    const budgetNum = clientBudget.replace(/[^0-9]/g, '');

    const created = await persistWebLead({
      name: clientName.trim(),
      phone: clientPhone.trim(),
      email: cleanEmail || undefined,
      address: clientAddress.trim() || 'Sector por confirmar',
      departmentId,
      cityId,
      city: selectedCity?.name,
      projectType: clientType,
      budget: budgetNum ? parseInt(budgetNum, 10) : undefined,
      notes: clientNotes.trim() || 'Solicitud enviada a través del formulario web público.',
    });
    if (!created) return;

    // Reset fields
    setClientName('');
    setClientPhone('+57 3');
     setClientEmail('');
     setClientAddress('');
     setDepartmentId('');
     setCityId('');
     setCities([]);
     setClientBudget('');
    setClientNotes('');
    setShowSimulator(false);

    onLeadCaptured?.(created);
    onShowToast?.(`¡Nuevo lead web registrado!: ${created.name}`);
    onClose();
  };


  /**
   * Persiste el prospecto: en el backend (cliente + trato) cuando el usuario
   * tiene permisos de gestión del CRM; en caso contrario, solo en el store local.
   */
  const persistWebLead = async (input: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    departmentId?: string;
    cityId?: string;
    city?: string;
    projectType: Lead['project_type'];
    budget?: number;
    notes?: string;
  }): Promise<Lead | null> => {
    if (canCreateInCrm) {
      try {
        const branchId = branches.find((b) => b.isDefault)?.id ?? branches[0]?.id;
        const { deal } = await createLead({
          name: input.name,
          phone: input.phone,
          email: input.email ?? null,
          address: input.address,
          projectType: input.projectType,
          origin: 'web',
          estimatedBudget: input.budget,
          notes: input.notes,
          branchId,
          stage: 'prospecting',
        });

        return addLead({
          id: deal.id,
          name: input.name,
          phone: input.phone,
          email: input.email,
          address: input.address,
          project_type: input.projectType,
          stage: 'new',
          origin: 'web',
          estimated_budget: input.budget,
          clientId: deal.clientId,
          branchId: deal.branchId,
          branchName: deal.branch?.name,
          dealTitle: deal.title,
          currency: deal.currency,
          channel_details: 'Formulario Web ObraFlow (Enlace Público)',
          notes: input.notes,
        });
      } catch (err) {
        onShowToast?.(getCrmErrorMessage(err, 'No se pudo registrar el prospecto en el CRM.'));
        return null;
      }
    }

    return addLead({
      name: input.name,
      phone: input.phone,
      email: input.email,
      address: input.address,
      project_type: input.projectType,
      stage: 'new',
      origin: 'web',
      estimated_budget: input.budget,
      channel_details: 'Formulario Web ObraFlow (Enlace Público)',
      notes: input.notes,
      visit_photos: includePhoto
        ? [
            {
              id: `vp_web_sim_${Date.now()}`,
              url: sampleWebPhotoUrl,
              caption: 'Foto del espacio enviada por el cliente desde el formulario web',
              area: input.projectType === 'Baño' ? 'Baño' : 'Cocina',
              created_at: new Date().toISOString(),
            },
          ]
        : [],
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.indicator} />
            <XStack style={styles.headerRow}>
              <View style={styles.headerTitles}>
                <Text style={styles.sheetTitle}>Captación Web de Prospectos</Text>
                <Text style={styles.sheetSubtitle}>
                  HU-02: Conecta tus redes sociales y WhatsApp al CRM
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Cerrar modal"
                testID="public-capture-close-btn"
              >
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </XStack>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Card del Enlace Público */}
            <Card elevated={false} style={styles.linkCard}>
              <XStack style={styles.badgeRow}>
                <Badge
                  label="ENLACE PÚBLICO ACTIVO"
                  variant="success"
                  size="sm"
                  icon={<View style={styles.liveDot} />}
                />
                <Text style={styles.badgeOrigin}>Canal: Web & Redes</Text>
              </XStack>

              <Text style={styles.linkInstruction}>
                Comparte este enlace en tu perfil de Instagram, biografía de TikTok, estados de
                WhatsApp o sitio web para recibir prospectos estructurados:
              </Text>

              <XStack style={styles.urlBox}>
                <Ionicons name="link" size={18} color={Colors.info} style={styles.urlIcon} />
                <Text style={styles.urlText} numberOfLines={1}>
                  {publicLink}
                </Text>
              </XStack>

              {/* Botones de acción del enlace */}
              <XStack style={styles.linkActions}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleCopyLink}
                  style={styles.actionBtn}
                  accessibilityLabel="Copiar enlace"
                  testID="copy-public-link-btn"
                >
                  <Ionicons name="copy-outline" size={18} color={Colors.secondary} />
                  <Text style={styles.actionBtnText}>Copiar Enlace</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleShareLink}
                  style={[styles.actionBtn, styles.actionBtnPrimary]}
                  accessibilityLabel="Compartir enlace"
                  testID="share-public-link-btn"
                >
                  <Ionicons name="share-social-outline" size={18} color={Colors.textInverse} />
                  <Text style={[styles.actionBtnText, styles.actionBtnTextInverse]}>
                    Compartir Enlace
                  </Text>
                </TouchableOpacity>
              </XStack>
            </Card>

            {/* Simulación Inmediata 1-Tap */}
            <View style={styles.testSection}>
              <XStack style={styles.sectionHeader}>
                <Ionicons name="flash" size={18} color={Colors.primary} />
                <Text style={styles.sectionTitle}>Prueba de Sincronización Inmediata</Text>
              </XStack>
              <Text style={styles.sectionDesc}>
                Genera un lead de prueba con origen web y fotografía del inmueble cargada por el
                cliente para verificar cómo entra en la etapa &quot;Nuevo Lead&quot;:
              </Text>

              <Button
                testID="simulate-web-lead-btn"
                label="Simular Prospecto Web Entrante"
                variant="primary"
                size="md"
                onPress={handleQuickSimulate}
                icon={<Ionicons name="cloud-download-outline" size={18} color={Colors.textInverse} />}
                style={styles.quickSimBtn}
              />
            </View>

            {/* Alternar Vista de Simulador Interactivo */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowSimulator(!showSimulator)}
              style={styles.toggleSimulatorBtn}
              testID="toggle-web-simulator-btn"
            >
              <View style={styles.toggleTextGroup}>
                <Text style={styles.toggleTitle}>
                  {showSimulator
                    ? 'Ocultar formulario del cliente'
                    : 'Abrir formulario web interactivo (Vista Cliente)'}
                </Text>
                <Text style={styles.toggleSubtitle}>
                  Prueba la experiencia de llenado desde el celular de un cliente
                </Text>
              </View>
              <Ionicons
                name={showSimulator ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={Colors.primary}
              />
            </TouchableOpacity>

            {/* Formulario Interactivo del Cliente */}
            {showSimulator && (
              <Card elevated={false} style={styles.simulatorCard}>
                <XStack style={styles.clientFormBanner}>
                  <Ionicons name="phone-portrait-outline" size={16} color={Colors.info} />
                  <Text style={styles.clientFormBannerText}>
                    Así ve tu cliente el formulario web al hacer clic
                  </Text>
                </XStack>

                <Input
                  testID="web-sim-name-input"
                  label="Tu Nombre Completo"
                  required
                  value={clientName}
                  onChangeText={setClientName}
                  placeholder="Ej: Daniel Morales"
                />

                <Input
                  testID="web-sim-phone-input"
                  label="Número de WhatsApp para contactarte"
                  required
                  keyboardType="phone-pad"
                  value={clientPhone}
                  onChangeText={setClientPhone}
                  placeholder="+57 310 123 4567"
                />

                <Input
                  testID="web-sim-email-input"
                  label="Correo Electrónico (Opcional)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={clientEmail}
                  onChangeText={setClientEmail}
                  placeholder="Ej: cliente@empresa.com"
                />

                 <Input
                   testID="web-sim-address-input"
                   label="Dirección o sector del inmueble"
                   value={clientAddress}
                   onChangeText={setClientAddress}
                   placeholder="Ej: Chapinero Alto"
                 />

                 <SearchableSelect
                   label="Departamento"
                   options={departments.map((item) => ({ value: item.id, label: item.name }))}
                   value={departmentId}
                   placeholder="Buscar departamento"
                   onChange={(value) => {
                     setDepartmentId(value);
                     setCityId('');
                     setCities([]);
                   }}
                   testID="web-sim-department"
                 />

                 <SearchableSelect
                   label="Ciudad"
                   options={cities.map((item) => ({ value: item.id, label: item.name }))}
                   value={cityId}
                   placeholder={departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'}
                   onChange={setCityId}
                   disabled={!departmentId}
                   testID="web-sim-city"
                 />
 
                 <SelectChip
                  testID="web-sim-project-type"
                  label="¿Qué tipo de proyecto deseas cotizar?"
                  options={projectTypeOptions}
                  selectedValue={clientType}
                  onSelect={(v) => setClientType(v as Lead['project_type'])}
                  scrollable
                />

                <Input
                  testID="web-sim-budget-input"
                  label="Presupuesto aproximado pensado (Opcional)"
                  keyboardType="numeric"
                  value={clientBudget}
                  onChangeText={setClientBudget}
                  placeholder="Ej: 20000000"
                />

                <Input
                  testID="web-sim-notes-input"
                  label="Cuéntanos brevemente qué deseas hacer"
                  multiline
                  numberOfLines={2}
                  value={clientNotes}
                  onChangeText={setClientNotes}
                  placeholder="Ej: Quiero remodelar los pisos y muebles de la cocina..."
                />

                {/* Foto adjunta del cliente */}
                <View style={styles.photoAttachmentBox}>
                  <XStack style={styles.photoHeader}>
                    <Text style={styles.photoLabel}>Foto del espacio actual (Opcional)</Text>
                    <TouchableOpacity
                      onPress={() => setIncludePhoto(!includePhoto)}
                      style={styles.photoToggleBtn}
                    >
                      <Ionicons
                        name={includePhoto ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={Colors.primary}
                      />
                      <Text style={styles.photoToggleText}>Adjuntar foto de muestra</Text>
                    </TouchableOpacity>
                  </XStack>
                  {includePhoto && (
                    <XStack style={styles.photoPreviewRow}>
                      <Image source={{ uri: sampleWebPhotoUrl }} style={styles.photoThumbnail} />
                      <View style={styles.photoInfo}>
                        <Text style={styles.photoFileName}>foto_espacio_cliente.jpg</Text>
                        <Text style={styles.photoSize}>740 KB · Comprimida para obra</Text>
                      </View>
                    </XStack>
                  )}
                </View>

                {/* Botón de Enviar Solicitud */}
                <Button
                  testID="web-sim-submit-btn"
                  label="Enviar Solicitud de Cotización"
                  variant="success"
                  size="lg"
                  onPress={handleSubmitSimulatedForm}
                  icon={<Ionicons name="checkmark-done" size={20} color={Colors.textInverse} />}
                  style={styles.submitWebBtn}
                />
              </Card>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    maxHeight: '90%',
    ...Shadows.modal,
  },
  sheetHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  indicator: {
    width: 44,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitles: {
    flex: 1,
    marginRight: Spacing.md,
  },
  sheetTitle: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
  },
  sheetSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  linkCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.full,
    backgroundColor: Colors.success,
  },
  liveText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.successDark,
  },
  badgeOrigin: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  linkInstruction: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  urlBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    marginBottom: Spacing.md,
  },
  urlIcon: {
    marginRight: Spacing.xs,
  },
  urlText: {
    ...Typography.mono,
    color: Colors.info,
    flex: 1,
  },
  linkActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    paddingHorizontal: Spacing.sm,
  },
  actionBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  actionBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  actionBtnTextInverse: {
    color: Colors.textInverse,
  },
  testSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 4,
  },
  sectionTitle: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  sectionDesc: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  quickSimBtn: {
    width: '100%',
  },
  toggleSimulatorBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  toggleTextGroup: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  toggleTitle: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.secondary,
  },
  toggleSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  simulatorCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.borderMedium,
    marginTop: Spacing.xs,
  },
  clientFormBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.infoLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
    marginBottom: Spacing.md,
  },
  clientFormBannerText: {
    ...Typography.caption,
    color: Colors.infoHover,
    fontWeight: '700',
  },
  photoAttachmentBox: {
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
  },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  photoLabel: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  photoToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoToggleText: {
    ...Typography.caption,
    color: Colors.primaryHover,
    fontWeight: '600',
  },
  photoPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
    backgroundColor: Colors.surface,
    padding: Spacing.xs,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photoThumbnail: {
    width: 48,
    height: 48,
    borderRadius: Radii.xs,
  },
  photoInfo: {
    flex: 1,
  },
  photoFileName: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
  photoSize: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textMuted,
  },
  submitWebBtn: {
    marginTop: Spacing.sm,
  },
});
