// src/features/crm/components/CreateProjectFromLeadModal.tsx
// Modal de 2 pasos (Operate Mode) para crear un Proyecto padre real desde un Lead del CRM
// y opcionalmente precargar sus espacios iniciales y abrir el módulo de Diseños.
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DatePickerModal, SearchableSelect } from '@/components/ui';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { crmApi, type CrmClient } from '@/lib/crm-api';
import { htmlToPlainText } from '@/lib/html-text';
import { useAuthStore } from '@/stores/auth-store';
import { useCrmStore } from '@/stores/crm-store';
import type { Lead } from '@/stores/lead-store';
import type { SpaceType } from '@/stores/design-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import type { AssignableMember } from '@/features/platform/api';

export interface CreateProjectFromLeadInput {
  leadId: string;
  name: string;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  address: string;
  department: string;
  city: string;
  projectType: string;
  initialBudget: number;
  assignedUserId?: string;
  estimatedEndDate?: string; // YYYY-MM-DD
  notes: string;
  initialSpaces: { name: string; type: SpaceType }[];
  openDesignsAfter: boolean;
}

export interface CreateProjectFromLeadModalProps {
  visible: boolean;
  lead: Lead | null;
  assignees: AssignableMember[];
  onClose: () => void;
  onSubmit: (input: CreateProjectFromLeadInput) => Promise<void>;
}

const PROJECT_TYPE_OPTIONS = [
  { value: 'Remodelación Integral', label: 'Remodelación Integral' },
  { value: 'Cocina Integral', label: 'Cocina Integral' },
  { value: 'Baño / Zona Húmeda', label: 'Baño / Zona Húmeda' },
  { value: 'Carpintería / Mobiliario', label: 'Carpintería / Mobiliario' },
  { value: 'Closets y Vestier', label: 'Closets y Vestier' },
  { value: 'Adecuación Comercial', label: 'Adecuación Comercial' },
  { value: 'Oficina / Estudio', label: 'Oficina / Estudio' },
];

const INITIAL_SPACE_PRESETS: { id: string; name: string; type: SpaceType; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'kitchen', name: 'Cocina', type: 'kitchen', icon: 'restaurant-outline' },
  { id: 'bathroom', name: 'Baño', type: 'bathroom', icon: 'water-outline' },
  { id: 'closet', name: 'Closet / Vestier', type: 'closet', icon: 'shirt-outline' },
  { id: 'social', name: 'Zona Social', type: 'social', icon: 'home-outline' },
  { id: 'bedroom', name: 'Habitación', type: 'bedroom', icon: 'bed-outline' },
  { id: 'laundry', name: 'Zona de Ropas', type: 'laundry', icon: 'sparkles-outline' },
  { id: 'office', name: 'Estudio / Oficina', type: 'office', icon: 'desktop-outline' },
];

function inferDefaultSpaces(projectType: string): string[] {
  const lower = projectType.toLowerCase();
  const matched: string[] = [];
  if (lower.includes('cocina')) matched.push('kitchen');
  if (lower.includes('baño') || lower.includes('bano')) matched.push('bathroom');
  if (lower.includes('closet') || lower.includes('vestier')) matched.push('closet');
  if (lower.includes('oficina') || lower.includes('estudio')) matched.push('office');
  if (lower.includes('integral') && matched.length === 0) {
    matched.push('kitchen', 'bathroom', 'social');
  }
  return matched;
}

function CreateProjectFromLeadForm({
  lead,
  assignees,
  onClose,
  onSubmit,
}: Omit<CreateProjectFromLeadModalProps, 'visible'> & { lead: Lead }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(
    lead.project_type ? `${lead.project_type} - ${lead.name}` : `Proyecto ${lead.name}`
  );
  const [clientName, setClientName] = useState(lead.name || '');
  const [clientPhone, setClientPhone] = useState(lead.phone || '');
  const crmClients = useCrmStore((s) => s.clients);
  const canViewClients = useAuthStore((s) => s.hasPermission('crm.clients.view'));
  const linkedClientId = lead.clientId || '';
  const [fetchedClient, setFetchedClient] = useState<CrmClient | null>(null);
  const [selectedClientId, setSelectedClientId] = useState(() => {
    if (linkedClientId) return '';
    const match = crmClients.find(
      (c) => c.name.trim().toLowerCase() === (lead.name || '').trim().toLowerCase()
    );
    return match?.id || '';
  });
  const linkedClient = useMemo(() => {
    if (!linkedClientId) return null;
    return crmClients.find((c) => c.id === linkedClientId) || fetchedClient;
  }, [crmClients, linkedClientId, fetchedClient]);
  const clientDisplayName = linkedClient?.name || lead.name || '';
  const clientDisplayPhone =
    linkedClient?.phone || linkedClient?.primaryContact?.phone || lead.phone || '';
  const clientDisplayEmail = linkedClient?.email || linkedClient?.primaryContact?.email || '';
  const useCrmClientSelect = !linkedClientId && crmClients.length > 0;
  const crmClientOptions = useMemo(
    () => crmClients.map((c) => ({ value: c.id, label: c.name })),
    [crmClients]
  );

  useEffect(() => {
    if (!linkedClientId || linkedClient || !canViewClients) return;
    let cancelled = false;
    crmApi
      .getClient(linkedClientId)
      .then((client) => {
        if (!cancelled) setFetchedClient(client);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [linkedClientId, linkedClient, canViewClients]);
  const [address, setAddress] = useState(lead.address || '');
  const [departmentId, setDepartmentId] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [cityId, setCityId] = useState('');
  const [cityName, setCityName] = useState('');
  const [projectType, setProjectType] = useState<string>(
    lead.project_type || PROJECT_TYPE_OPTIONS[0].value
  );
  const [budgetText, setBudgetText] = useState(
    lead.estimated_budget ? String(Math.round(lead.estimated_budget)) : ''
  );
  const [assignedUserId, setAssignedUserId] = useState(lead.assignedUserId || '');
  const [estimatedEndDate, setEstimatedEndDate] = useState('');
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [notes, setNotes] = useState(() => htmlToPlainText(lead.notes));
  const [selectedSpaceIds, setSelectedSpaceIds] = useState<string[]>(() =>
    inferDefaultSpaces(lead.project_type || '')
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'none' | 'only' | 'designs'>('none');

  const { departments, cities } = useLocationCatalogs({ departamentoId: departmentId });

  const assigneeOptions = useMemo(
    () => assignees.map((a) => ({ value: a.userId, label: a.name })),
    [assignees]
  );

  const projectTypeOptions = useMemo(() => {
    const exists = PROJECT_TYPE_OPTIONS.some((o) => o.value === projectType);
    if (!projectType || exists) return PROJECT_TYPE_OPTIONS;
    return [{ value: projectType, label: projectType }, ...PROJECT_TYPE_OPTIONS];
  }, [projectType]);

  const toggleSpace = (spaceId: string) => {
    setSelectedSpaceIds((prev) =>
      prev.includes(spaceId) ? prev.filter((id) => id !== spaceId) : [...prev, spaceId]
    );
  };

  const handleNextStep = () => {
    if (name.trim().length < 2) {
      setErrorMsg('Ingresa un nombre de proyecto de al menos 2 caracteres.');
      return;
    }
    if (!linkedClientId) {
      if (useCrmClientSelect) {
        if (!selectedClientId) {
          setErrorMsg('Selecciona un cliente del CRM.');
          return;
        }
      } else if (!clientName.trim()) {
        setErrorMsg('Ingresa el nombre del cliente.');
        return;
      }
    }
    setErrorMsg('');
    setStep(2);
  };

  const handleConfirm = async (openDesignsAfter: boolean) => {
    if (submittingMode !== 'none') return;
    setErrorMsg('');
    setSubmittingMode(openDesignsAfter ? 'designs' : 'only');
    try {
      const parsedBudget = Number(budgetText.replace(/[^\d]/g, '')) || 0;
      const initialSpaces = INITIAL_SPACE_PRESETS.filter((s) =>
        selectedSpaceIds.includes(s.id)
      ).map((s) => ({ name: s.name, type: s.type }));

      const resolvedClient: Pick<
        CreateProjectFromLeadInput,
        'clientId' | 'clientName' | 'clientPhone'
      > = (() => {
        if (linkedClientId) {
          return {
            clientId: linkedClientId,
            clientName: clientDisplayName.trim(),
            clientPhone: clientDisplayPhone.trim(),
          };
        }
        if (useCrmClientSelect) {
          const picked = crmClients.find((c) => c.id === selectedClientId);
          return {
            clientId: picked?.id,
            clientName: (picked?.name || '').trim(),
            clientPhone: (picked?.phone || picked?.primaryContact?.phone || '').trim(),
          };
        }
        return {
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
        };
      })();

      await onSubmit({
        leadId: lead.id,
        name: name.trim(),
        ...resolvedClient,
        address: address.trim(),
        department: departmentName.trim(),
        city: cityName.trim(),
        projectType: projectType.trim(),
        initialBudget: parsedBudget,
        assignedUserId: assignedUserId || undefined,
        estimatedEndDate: estimatedEndDate || undefined,
        notes: notes.trim(),
        initialSpaces,
        openDesignsAfter,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo crear el proyecto. Intenta de nuevo.';
      setErrorMsg(msg);
      setSubmittingMode('none');
    }
  };

  const isSubmitting = submittingMode !== 'none';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <Pressable style={styles.backdrop} onPress={isSubmitting ? undefined : onClose} />
      <View style={styles.sheet} testID="create-project-from-lead-modal">
        <View style={styles.dragHandle} />

        {/* Cabecera */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.title}>Crear Proyecto</Text>
            <Text style={styles.subtitle}>
              {step === 1
                ? 'Paso 1 de 2 · Datos base del proyecto y ubicación'
                : 'Paso 2 de 2 · Alcance y espacios iniciales para diseño'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            disabled={isSubmitting}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            testID="create-project-close-btn"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Barra de progreso */}
        <View style={styles.progressTrack} testID="create-project-progress">
          <View style={[styles.progressSegment, styles.progressSegmentActive]} />
          <View
            style={[
              styles.progressSegment,
              step === 2 && styles.progressSegmentActive,
            ]}
          />
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMsg ? (
            <View style={styles.errorBanner} testID="create-project-error">
              <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.formStack}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nombre del proyecto *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={(v) => {
                    setName(v);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Ej: Cocina Integral Apto 502"
                  placeholderTextColor={Colors.textMuted}
                  testID="create-project-name-input"
                />
              </View>

              {linkedClientId ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Cliente vinculado</Text>
                  <View style={styles.linkedClientCard} testID="create-project-client-linked">
                    <View style={styles.linkedClientIcon}>
                      <Ionicons name="person-outline" size={18} color={Colors.primary} />
                    </View>
                    <View style={styles.linkedClientInfo}>
                      <Text style={styles.linkedClientName} numberOfLines={2}>
                        {clientDisplayName || 'Cliente del CRM'}
                      </Text>
                      {clientDisplayPhone ? (
                        <Text style={styles.linkedClientMeta}>{clientDisplayPhone}</Text>
                      ) : null}
                      {clientDisplayEmail ? (
                        <Text style={styles.linkedClientMeta} numberOfLines={1}>
                          {clientDisplayEmail}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.linkedClientBadge}>
                      <Ionicons name="link-outline" size={12} color={Colors.primary} />
                      <Text style={styles.linkedClientBadgeText}>CRM</Text>
                    </View>
                  </View>
                  <Text style={styles.helperText}>
                    Asociado automáticamente al cliente del prospecto.
                  </Text>
                </View>
              ) : useCrmClientSelect ? (
                <View style={styles.fieldGroup}>
                  <SearchableSelect
                    label="Cliente *"
                    options={crmClientOptions}
                    value={selectedClientId}
                    placeholder="Seleccionar cliente CRM"
                    onChange={(val) => {
                      setSelectedClientId(val);
                      if (errorMsg) setErrorMsg('');
                    }}
                    testID="create-project-client-select"
                  />
                </View>
              ) : (
                <View style={styles.rowTwoCols}>
                  <View style={styles.col}>
                    <Text style={styles.label}>Cliente *</Text>
                    <TextInput
                      style={styles.input}
                      value={clientName}
                      onChangeText={(v) => {
                        setClientName(v);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Nombre del cliente"
                      placeholderTextColor={Colors.textMuted}
                      testID="create-project-client-name-input"
                    />
                  </View>
                  <View style={styles.col}>
                    <Text style={styles.label}>Teléfono</Text>
                    <TextInput
                      style={styles.input}
                      value={clientPhone}
                      onChangeText={setClientPhone}
                      placeholder="+57 300 000 0000"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="phone-pad"
                      testID="create-project-client-phone-input"
                    />
                  </View>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Dirección de obra</Text>
                <TextInput
                  style={styles.input}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Ej: Calle 127 # 15-40 Apto 502"
                  placeholderTextColor={Colors.textMuted}
                  testID="create-project-address-input"
                />
              </View>

              <View style={styles.rowTwoCols}>
                <View style={styles.col}>
                  <SearchableSelect
                    label="Departamento"
                    options={departments}
                    value={departmentId}
                    placeholder="Seleccionar"
                    onChange={(val) => {
                      setDepartmentId(val);
                      const found = departments.find((d) => d.value === val);
                      setDepartmentName(found?.label || '');
                      setCityId('');
                      setCityName('');
                    }}
                    testID="create-project-department"
                  />
                </View>
                <View style={styles.col}>
                  <SearchableSelect
                    label="Ciudad"
                    options={cities}
                    value={cityId}
                    placeholder={departmentId ? 'Seleccionar' : 'Elige depto'}
                    disabled={!departmentId}
                    onChange={(val) => {
                      setCityId(val);
                      const found = cities.find((c) => c.value === val);
                      setCityName(found?.label || '');
                    }}
                    testID="create-project-city"
                  />
                </View>
              </View>

              <View style={styles.rowTwoCols}>
                <View style={styles.col}>
                  <SearchableSelect
                    label="Tipo de proyecto"
                    options={projectTypeOptions}
                    value={projectType}
                    placeholder="Tipo de obra"
                    onChange={setProjectType}
                    testID="create-project-type"
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Presupuesto estimado (COP)</Text>
                  <TextInput
                    style={styles.input}
                    value={budgetText}
                    onChangeText={(v) => setBudgetText(v.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                    testID="create-project-budget-input"
                  />
                </View>
              </View>

              {assigneeOptions.length > 0 && (
                <View style={styles.fieldGroup}>
                  <SearchableSelect
                    label="Responsable asignado"
                    options={assigneeOptions}
                    value={assignedUserId}
                    placeholder="Seleccionar responsable"
                    onChange={setAssignedUserId}
                    testID="create-project-assignee"
                  />
                </View>
              )}
            </View>
          ) : (
            <View style={styles.formStack}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Fecha estimada de entrega o visita</Text>
                <TouchableOpacity
                  style={styles.dateTrigger}
                  onPress={() => setDatePickerVisible(true)}
                  accessibilityRole="button"
                  testID="create-project-date-trigger"
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={estimatedEndDate ? Colors.primary : Colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.dateTriggerText,
                      !estimatedEndDate && styles.dateTriggerPlaceholder,
                    ]}
                  >
                    {estimatedEndDate || 'Seleccionar fecha estimada (opcional)'}
                  </Text>
                  {estimatedEndDate ? (
                    <TouchableOpacity
                      onPress={() => setEstimatedEndDate('')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      testID="create-project-date-clear"
                    >
                      <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                    </TouchableOpacity>
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Alcance / notas iniciales</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Describe brevemente requerimientos del cliente, acabados deseados o restricciones de obra."
                  placeholderTextColor={Colors.textMuted}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  testID="create-project-notes-input"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Espacios iniciales para diseñar</Text>
                <Text style={styles.helperText}>
                  Los espacios seleccionados se crearán automáticamente en el primer diseño del proyecto.
                </Text>
                <View style={styles.spacesGrid}>
                  {INITIAL_SPACE_PRESETS.map((space) => {
                    const active = selectedSpaceIds.includes(space.id);
                    return (
                      <TouchableOpacity
                        key={space.id}
                        style={[styles.spaceChip, active && styles.spaceChipActive]}
                        onPress={() => toggleSpace(space.id)}
                        accessibilityRole="button"
                        testID={`create-project-space-${space.id}`}
                      >
                        <Ionicons
                          name={space.icon}
                          size={18}
                          color={active ? Colors.textInverse : Colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.spaceChipText,
                            active && styles.spaceChipTextActive,
                          ]}
                        >
                          {space.name}
                        </Text>
                        {active && (
                          <Ionicons name="checkmark-circle" size={16} color={Colors.textInverse} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer de acciones (Thumb Zone) */}
        <View style={styles.footer}>
          {step === 1 ? (
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={onClose}
                testID="create-project-cancel-btn"
              >
                <Text style={styles.secondaryBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleNextStep}
                testID="create-project-next-btn"
              >
                <Text style={styles.primaryBtnText}>Siguiente</Text>
                <Ionicons name="arrow-forward" size={18} color={Colors.textInverse} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.footerStack}>
              <TouchableOpacity
                style={[styles.primaryBtn, styles.fullWidthBtn, isSubmitting && styles.btnDisabled]}
                onPress={() => handleConfirm(true)}
                disabled={isSubmitting}
                testID="create-project-submit-designs-btn"
              >
                {submittingMode === 'designs' ? (
                  <ActivityIndicator size="small" color={Colors.textInverse} />
                ) : (
                  <Ionicons name="shapes-outline" size={18} color={Colors.textInverse} />
                )}
                <Text style={styles.primaryBtnText}>Crear Proyecto y abrir Diseños</Text>
              </TouchableOpacity>

              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => setStep(1)}
                  disabled={isSubmitting}
                  testID="create-project-back-btn"
                >
                  <Ionicons name="arrow-back" size={18} color={Colors.textSecondary} />
                  <Text style={styles.secondaryBtnText}>Atrás</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, styles.onlyCreateBtn, isSubmitting && styles.btnDisabled]}
                  onPress={() => handleConfirm(false)}
                  disabled={isSubmitting}
                  testID="create-project-submit-only-btn"
                >
                  {submittingMode === 'only' ? (
                    <ActivityIndicator size="small" color={Colors.text} />
                  ) : null}
                  <Text style={styles.secondaryBtnText}>Solo crear Proyecto</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      <DatePickerModal
        visible={datePickerVisible}
        value={estimatedEndDate}
        onChange={(date) => {
          setEstimatedEndDate(date);
          setDatePickerVisible(false);
        }}
        onClose={() => setDatePickerVisible(false)}
        title="Fecha estimada de entrega"
        testID="create-project-date-picker"
      />
    </KeyboardAvoidingView>
  );
}

export function CreateProjectFromLeadModal({
  visible,
  lead,
  assignees,
  onClose,
  onSubmit,
}: CreateProjectFromLeadModalProps) {
  if (!visible || !lead) return null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <CreateProjectFromLeadForm
        key={lead.id}
        lead={lead}
        assignees={assignees}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '92%',
    paddingTop: Spacing.sm,
    ...Shadows.modal,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  headerTextGroup: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  title: {
    ...Typography.headline,
    color: Colors.text,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
  },
  progressSegmentActive: {
    backgroundColor: Colors.primary,
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  formStack: {
    gap: Spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
    gap: 6,
  },
  label: {
    ...Typography.caption,
    fontWeight: '600',
    color: Colors.text,
  },
  helperText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  linkedClientCard: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  linkedClientIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
  },
  linkedClientInfo: {
    flex: 1,
    gap: 2,
  },
  linkedClientName: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.text,
  },
  linkedClientMeta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  linkedClientBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  linkedClientBadgeText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
    color: Colors.text,
  },
  textArea: {
    minHeight: 96,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  dateTrigger: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dateTriggerText: {
    flex: 1,
    ...Typography.body,
    color: Colors.text,
  },
  dateTriggerPlaceholder: {
    color: Colors.textMuted,
  },
  spacesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  spaceChip: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spaceChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  spaceChipText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  spaceChipTextActive: {
    color: Colors.textInverse,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginBottom: Spacing.md,
  },
  errorText: {
    flex: 1,
    ...Typography.caption,
    color: Colors.dangerDark,
    fontWeight: '500',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.md,
    backgroundColor: Colors.surface,
  },
  footerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  footerStack: {
    gap: Spacing.sm,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  fullWidthBtn: {
    flex: 0,
    width: '100%',
  },
  primaryBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  onlyCreateBtn: {
    flex: 1,
  },
  backBtn: {
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
  },
  secondaryBtnText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
