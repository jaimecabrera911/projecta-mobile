// src/features/crm/components/EditLeadModal.tsx
// Modal de edición completa de prospecto/lead (HU-01, HU-02, HU-03): datos del cliente, ubicación de la obra,
// detalles del proyecto y comentarios del equipo.
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Button, Input, SearchableSelect } from '@/components/ui';
import { CommentsThread } from '@/features/comments/components/CommentsThread';
import { type Lead } from '@/stores/lead-store';
import { formatThousands } from '@/lib/format-number';
import { TaskDescriptionEditor } from '@/features/schedule/components/TaskDescriptionEditor';
import { useCrmAssignees } from '../hooks/use-crm-assignees';
import { crmApi, type City, type Department } from '@/lib/crm-api';
import { identityError, identityFrom, identityName, type IdentityValue } from '../client-identity';
import { ClientIdentityFields } from './ClientIdentityFields';

const PROJECT_TYPES: Lead['project_type'][] = [
  'Remodelación Total',
  'Cocina',
  'Baño',
  'Pintura',
  'Comercial',
  'Otro',
];

type LeadUpdates = Partial<Omit<Lead, 'id' | 'created_at'>>;

interface EditLeadModalProps {
  visible: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSave: (id: string, updates: LeadUpdates) => void;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function EditLeadForm({ lead, onClose, onSave }: { lead: Lead; onClose: () => void; onSave: EditLeadModalProps['onSave'] }) {
  const [identity, setIdentity] = useState<IdentityValue>(() => identityFrom(lead));
  const [phone, setPhone] = useState(lead.phone || '');
  const [email, setEmail] = useState(lead.email || '');
  const [address, setAddress] = useState(lead.address || '');
  const [departmentId, setDepartmentId] = useState(lead.departmentId || '');
  const [cityId, setCityId] = useState(lead.cityId || '');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const selectedCity = cities.find((city) => city.id === cityId);
  const [projectType, setProjectType] = useState<Lead['project_type']>(lead.project_type || 'Remodelación Total');
  const [budgetStr, setBudgetStr] = useState(lead.estimated_budget ? formatThousands(String(lead.estimated_budget)) : '');
  const [notes, setNotes] = useState(lead.notes || '');
  const [assignedUserId, setAssignedUserId] = useState(lead.assignedUserId || '');
  const { assignees } = useCrmAssignees();
  const [errorMsg, setErrorMsg] = useState('');
  const [nameError, setNameError] = useState('');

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

  const clearError = () => errorMsg && setErrorMsg('');

  const handleSave = () => {
    const nameProblem = identityError(identity);
    setNameError(nameProblem);
    if (nameProblem) {
      setErrorMsg(nameProblem);
      return;
    }
    if (!phone.trim()) return setErrorMsg('El teléfono es obligatorio');
    if (!address.trim()) return setErrorMsg('La dirección es obligatoria');
    if (!departmentId || !cityId) return setErrorMsg('Selecciona departamento y ciudad de la obra');

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return setErrorMsg('El correo electrónico no tiene un formato válido');
    }

    const cleanBudget = budgetStr.replace(/[^0-9]/g, '');
    const isCompany = identity.clientType === 'company';

    onSave(lead.id, {
      name: identityName(identity),
      clientType: identity.clientType,
      documentType: identity.documentType,
      taxId: identity.documentNumber.trim(),
      firstName: isCompany ? '' : identity.firstName.trim(),
      lastName: isCompany ? '' : identity.lastName.trim(),
      phone: phone.trim(),
      email: cleanEmail,
      address: address.trim(),
      departmentId,
      cityId,
      city: selectedCity?.name,
      project_type: projectType,
      estimated_budget: cleanBudget ? parseInt(cleanBudget, 10) : undefined,
      // Un editor vacío deja etiquetas sin texto: se guarda como vacío.
      notes: notes.replace(/<[^>]*>|&nbsp;|\s/g, '') === '' ? '' : notes.trim(),
      assignedUserId: assignedUserId || null,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardContainer}>
      <View style={styles.modalContainer} testID="edit-lead-modal">
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderTitleRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="create-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.modalTitle}>Editar Prospecto</Text>
              <Text style={styles.modalSubtitle}>Modifica los datos del cliente y obra</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de edición"
            testID="edit-lead-close-btn"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {Boolean(errorMsg) && (
            <View style={styles.errorBox} testID="edit-lead-error">
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <Section title="DATOS DEL CLIENTE">
            <ClientIdentityFields
              testIDPrefix="edit-lead"
              value={identity}
              error={nameError}
              onChange={(next) => {
                setIdentity(next);
                if (nameError) setNameError('');
                clearError();
              }}
            />
            <View style={styles.row}>
              <Input
                testID="edit-lead-phone-input"
                containerStyle={styles.col}
                label="Teléfono / WhatsApp"
                required
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(v) => { setPhone(v); clearError(); }}
                placeholder="Ej: +57 300 123 4567"
              />
              <Input
                testID="edit-lead-email-input"
                containerStyle={styles.col}
                label="Correo Electrónico"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={(v) => { setEmail(v); clearError(); }}
                placeholder="Ej: cliente@empresa.com"
              />
            </View>
          </Section>

          <Section title="UBICACIÓN DE LA OBRA">
            <Input
              testID="edit-lead-address-input"
              label="Dirección del Inmueble"
              required
              value={address}
              onChangeText={(v) => { setAddress(v); clearError(); }}
              placeholder="Ej: Carrera 7 # 82-20, Bogotá"
            />
            <View style={styles.row}>
              <View style={styles.col}>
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
                  testID="edit-lead-department"
                />
              </View>
              <View style={styles.col}>
                <SearchableSelect
                  label="Ciudad"
                  options={cities.map((item) => ({ value: item.id, label: item.name }))}
                  value={cityId}
                  placeholder={departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'}
                  onChange={setCityId}
                  disabled={!departmentId}
                  testID="edit-lead-city"
                />
              </View>
            </View>
          </Section>

          <Section title="DETALLES DEL PROYECTO">
            <View style={styles.row}>
              {assignees.length > 0 && (
                <View style={styles.col}>
                  <SearchableSelect
                    label="Responsable asignado"
                    options={[{ value: '', label: 'Sin responsable' }, ...assignees.map((m) => ({ value: m.userId, label: m.name }))]}
                    value={assignedUserId}
                    placeholder="Selecciona un responsable"
                    onChange={setAssignedUserId}
                    testID="edit-lead-assignee"
                  />
                </View>
              )}
              <Input
                testID="edit-lead-budget-input"
                containerStyle={styles.col}
                label="Presupuesto Estimado ($ COP)"
                keyboardType="numeric"
                value={budgetStr}
                onChangeText={(v) => setBudgetStr(formatThousands(v))}
                placeholder="Ej: 15.000.000"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Tipo de Proyecto</Text>
              <View style={styles.chipsRow}>
                {PROJECT_TYPES.map((type) => {
                  const isSelected = projectType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setProjectType(type)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[styles.chip, isSelected && styles.chipSelected]}
                      testID={`edit-lead-type-${type}`}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{type}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Notas y Alcance Solicitado</Text>
              <TaskDescriptionEditor
                testID="edit-lead-notes-editor"
                initialHtml={lead.notes || ""}
                readOnly={false}
                height={300}
                onChange={setNotes}
              />
            </View>
          </Section>

          <View style={styles.commentsWrap}>
            <CommentsThread target={{ kind: 'deal', dealId: lead.id }} testID="edit-lead-comments" />
          </View>
        </ScrollView>

        <View style={styles.modalFooter}>
          <Text style={styles.footerNote}>* Campos obligatorios</Text>
          <View style={styles.footerActions}>
            <Button label="Cancelar" variant="outline" size="md" onPress={onClose} testID="edit-lead-cancel-btn" />
            <Button
              label="Guardar Cambios"
              variant="primary"
              size="md"
              onPress={handleSave}
              icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
              testID="edit-lead-save-btn"
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

export function EditLeadModal({ visible, lead, onClose, onSave }: EditLeadModalProps) {
  if (!visible || !lead) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <EditLeadForm key={lead.id} lead={lead} onClose={onClose} onSave={onSave} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  keyboardContainer: { width: '100%', maxWidth: 680, maxHeight: '94%' },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
    flexShrink: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalHeaderTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  headerText: { flex: 1 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: { ...Typography.title, fontSize: 18, fontWeight: '800', color: Colors.text },
  modalSubtitle: { ...Typography.caption, color: Colors.textSecondary },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: { flexGrow: 0, flexShrink: 1 },
  modalBodyContent: { padding: Spacing.lg, gap: Spacing.lg },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { ...Typography.caption, color: Colors.dangerDark, fontWeight: '600', flex: 1 },
  section: { gap: Spacing.sm },
  sectionTitle: { ...Typography.caption, fontWeight: '700', letterSpacing: 0.6, color: Colors.textSecondary },
  // Dos columnas que se apilan cuando no caben (celular).
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  col: { flexGrow: 1, flexBasis: 220 },
  formGroup: { gap: 6 },
  label: { ...Typography.caption, fontWeight: '700', color: Colors.text },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    minHeight: 48,
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 14,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  chipText: { ...Typography.caption, fontWeight: '600', color: Colors.textSecondary },
  chipTextSelected: { color: Colors.textInverse, fontWeight: '700' },
  commentsWrap: { paddingTop: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border },
  modalFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  footerNote: { ...Typography.caption, color: Colors.textSecondary },
  footerActions: { flexDirection: 'row', gap: Spacing.sm },
});
