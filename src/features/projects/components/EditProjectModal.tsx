// src/features/projects/components/EditProjectModal.tsx
// Modal Bottom-Sheet (Operate Mode) para editar todos los campos operativos de un Proyecto.
// El consecutivo (code) permanece de solo lectura.
import { useAuthStore } from '@/stores/auth-store';
import React, { useMemo, useState } from 'react';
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
import type { AssignableMember } from '@/features/platform/api';
import { useLocationCatalogs } from '@/hooks/use-location-catalogs';
import { useCrmStore } from '@/stores/crm-store';
import type { Project } from '@/stores/project-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface EditProjectInput {
  clientId: string | null;
  name: string;
  clientName: string;
  clientPhone: string;
  address: string;
  department: string;
  city: string;
  projectType: string;
  assignedUserId: string | null;
  status: Project['status'];
  initialBudget?: number;
  estimatedEndDate: string | null;
  notes: string;
}

export interface EditProjectModalProps {
  visible: boolean;
  project: Project | null;
  assignees: AssignableMember[];
  onClose: () => void;
  onSave: (projectId: string, input: EditProjectInput) => Promise<void>;
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Activo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Finalizado' },
];

const PROJECT_TYPE_OPTIONS = [
  { value: 'Remodelación Integral', label: 'Remodelación Integral' },
  { value: 'Cocina Integral', label: 'Cocina Integral' },
  { value: 'Baño / Zona Húmeda', label: 'Baño / Zona Húmeda' },
  { value: 'Carpintería / Mobiliario', label: 'Carpintería / Mobiliario' },
  { value: 'Closets y Vestier', label: 'Closets y Vestier' },
  { value: 'Adecuación Comercial', label: 'Adecuación Comercial' },
  { value: 'Oficina / Estudio', label: 'Oficina / Estudio' },
];

function EditProjectForm({
  project,
  assignees,
  onClose,
  onSave,
}: Omit<EditProjectModalProps, 'visible'> & { project: Project }) {
  const clients = useCrmStore((s) => s.clients);
  const [clientId, setClientId] = useState(project.client_id || '');
  const [name, setName] = useState(project.name || '');
  const [clientName, setClientName] = useState(project.client_name || '');
  const [clientPhone, setClientPhone] = useState(project.client_phone || '');
  const [address, setAddress] = useState(project.address || '');
  const [departmentId, setDepartmentId] = useState('');
  const [departmentName, setDepartmentName] = useState(project.department || '');
  const [cityId, setCityId] = useState('');
  const [cityName, setCityName] = useState(project.city || '');
  const [projectType, setProjectType] = useState(project.project_type || '');
  const [status, setStatus] = useState<Project['status']>(project.status);
  const [budgetText, setBudgetText] = useState(
    project.budget_direct_cost ? String(Math.round(project.budget_direct_cost)) : ''
  );
  const [initialBudgetText] = useState(budgetText);
  const canViewMargins = useAuthStore((s) => s.hasPermission('budgets.margins.view'));
  const [assignedUserId, setAssignedUserId] = useState(project.assigned_user_id || '');
  const [estimatedEndDate, setEstimatedEndDate] = useState(
    project.estimated_end_date ? project.estimated_end_date.split('T')[0] : ''
  );
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [notes, setNotes] = useState(project.notes || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { departments, cities } = useLocationCatalogs({ departamentoId: departmentId });

  const clientOptions = useMemo(
    () => clients.map((c) => ({ value: c.id, label: c.name })),
    [clients]
  );

  const assigneeOptions = useMemo(
    () => assignees.map((a) => ({ value: a.userId, label: a.name })),
    [assignees]
  );

  const projectTypeOptions = useMemo(() => {
    const exists = PROJECT_TYPE_OPTIONS.some((o) => o.value === projectType);
    if (!projectType || exists) return PROJECT_TYPE_OPTIONS;
    return [{ value: projectType, label: projectType }, ...PROJECT_TYPE_OPTIONS];
  }, [projectType]);

  const handleSave = async () => {
    if (name.trim().length < 2) {
      setErrorMsg('El nombre del proyecto debe tener al menos 2 caracteres.');
      return;
    }
    setErrorMsg('');
    setSaving(true);
    try {
      const parsedBudget = Number(budgetText.replace(/[^\d]/g, '')) || 0;
      await onSave(project.id, {
        clientId: clientId || null,
        name: name.trim(),
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        address: address.trim(),
        department: departmentName.trim(),
        city: cityName.trim(),
        projectType: projectType.trim(),
        assignedUserId: assignedUserId || null,
        status,
        // Solo si cambió: reenviar el valor redondeado choca con un presupuesto aprobado (RN-004).
        ...(canViewMargins && budgetText !== initialBudgetText ? { initialBudget: parsedBudget } : {}),
        estimatedEndDate: estimatedEndDate ? `${estimatedEndDate}T18:00:00Z` : null,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo actualizar el proyecto.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <Pressable style={styles.backdrop} onPress={saving ? undefined : onClose} />
      <View style={styles.sheet} testID="edit-project-modal">
        <View style={styles.dragHandle} />

        <View style={styles.headerRow}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.title}>Editar Proyecto</Text>
            <Text style={styles.subtitle}>
              Consecutivo: {project.code || 'Sin código'} (solo lectura)
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            disabled={saving}
            style={styles.closeBtn}
            testID="edit-project-close-btn"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMsg ? (
            <View style={styles.errorBanner} testID="edit-project-error">
              <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <View style={styles.formStack}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Consecutivo</Text>
              <View style={styles.readOnlyField}>
                <Text style={styles.readOnlyText}>{project.code || '—'}</Text>
                <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nombre del proyecto *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Nombre del proyecto"
                placeholderTextColor={Colors.textMuted}
                testID="edit-project-name-input"
              />
            </View>

            {clientOptions.length > 0 && (
              <View style={styles.fieldGroup}>
                <SearchableSelect
                  label="Cliente vinculado (CRM)"
                  options={clientOptions}
                  value={clientId}
                  placeholder="Seleccionar cliente existente"
                  onChange={(val) => {
                    setClientId(val);
                    const found = clients.find((c) => c.id === val);
                    if (found) {
                      setClientName(found.name);
                      if (found.phone) setClientPhone(found.phone);
                    }
                  }}
                  testID="edit-project-client-select"
                />
              </View>
            )}

            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <Text style={styles.label}>Cliente</Text>
                <TextInput
                  style={styles.input}
                  value={clientName}
                  onChangeText={setClientName}
                  placeholder="Nombre del cliente"
                  placeholderTextColor={Colors.textMuted}
                  testID="edit-project-client-name-input"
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
                  testID="edit-project-client-phone-input"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Dirección de obra</Text>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Dirección exacta"
                placeholderTextColor={Colors.textMuted}
                testID="edit-project-address-input"
              />
            </View>

            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <SearchableSelect
                  label="Departamento"
                  options={departments}
                  value={departmentId}
                  placeholder={departmentName || 'Seleccionar'}
                  onChange={(val) => {
                    setDepartmentId(val);
                    const found = departments.find((d) => d.value === val);
                    setDepartmentName(found?.label || '');
                    setCityId('');
                    setCityName('');
                  }}
                  testID="edit-project-department"
                />
              </View>
              <View style={styles.col}>
                <SearchableSelect
                  label="Ciudad"
                  options={cities}
                  value={cityId}
                  placeholder={cityName || (departmentId ? 'Seleccionar' : 'Elige depto')}
                  disabled={!departmentId}
                  onChange={(val) => {
                    setCityId(val);
                    const found = cities.find((c) => c.value === val);
                    setCityName(found?.label || '');
                  }}
                  testID="edit-project-city"
                />
              </View>
            </View>

            <View style={styles.rowTwoCols}>
              <View style={styles.col}>
                <SearchableSelect
                  label="Tipo de proyecto"
                  options={projectTypeOptions}
                  value={projectType}
                  placeholder="Seleccionar"
                  onChange={setProjectType}
                  testID="edit-project-type"
                />
              </View>
              <View style={styles.col}>
                <SearchableSelect
                  label="Estado"
                  options={STATUS_OPTIONS}
                  value={status}
                  placeholder="Estado"
                  onChange={(v) => setStatus(v as Project['status'])}
                  testID="edit-project-status"
                />
              </View>
            </View>

            <View style={styles.rowTwoCols}>
              {canViewMargins && (
              <View style={styles.col}>
                <Text style={styles.label}>Presupuesto base (COP)</Text>
                <TextInput
                  style={styles.input}
                  value={budgetText}
                  onChangeText={(v) => setBudgetText(v.replace(/[^\d]/g, ''))}
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  testID="edit-project-budget-input"
                />
              </View>
              )}
              <View style={styles.col}>
                <Text style={styles.label}>Fecha estimada</Text>
                <TouchableOpacity
                  style={styles.dateTrigger}
                  onPress={() => setDatePickerVisible(true)}
                  testID="edit-project-date-trigger"
                >
                  <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                  <Text
                    style={[
                      styles.dateTriggerText,
                      !estimatedEndDate && styles.dateTriggerPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {estimatedEndDate || 'Sin fecha'}
                  </Text>
                </TouchableOpacity>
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
                  testID="edit-project-assignee"
                />
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Alcance / notas</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={notes}
                onChangeText={setNotes}
                placeholder="Notas del proyecto"
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                testID="edit-project-notes-input"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={onClose}
            disabled={saving}
            testID="edit-project-cancel-btn"
          >
            <Text style={styles.secondaryBtnText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, saving && styles.btnDisabled]}
            onPress={() => void handleSave()}
            disabled={saving}
            testID="edit-project-save-btn"
          >
            {saving ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Ionicons name="checkmark" size={18} color={Colors.textInverse} />
            )}
            <Text style={styles.primaryBtnText}>Guardar cambios</Text>
          </TouchableOpacity>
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
        testID="edit-project-date-picker"
      />
    </KeyboardAvoidingView>
  );
}

export function EditProjectModal({
  visible,
  project,
  assignees,
  onClose,
  onSave,
}: EditProjectModalProps) {
  if (!visible || !project) return null;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <EditProjectForm
        key={project.id}
        project={project}
        assignees={assignees}
        onClose={onClose}
        onSave={onSave}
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
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: Spacing.lg,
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
  readOnlyField: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readOnlyText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textSecondary,
    fontVariant: ['tabular-nums'],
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
    minHeight: 88,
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
    gap: Spacing.xs,
  },
  dateTriggerText: {
    ...Typography.body,
    color: Colors.text,
    flex: 1,
  },
  dateTriggerPlaceholder: {
    color: Colors.textMuted,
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
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.md,
    backgroundColor: Colors.surface,
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  secondaryBtnText: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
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
  primaryBtnText: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
