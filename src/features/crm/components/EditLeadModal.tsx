// src/components/leads/EditLeadModal.tsx
// Modal de edición completa de prospecto/lead (HU-01, HU-02, HU-03).
import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography } from '@/theme/tokens';
import { Button, SearchableSelect, XStack } from '@/components/ui';
import { type Lead } from '@/stores/lead-store';
import { useCrmAssignees } from '../hooks/use-crm-assignees';
import { crmApi, type City, type Department } from '@/lib/crm-api';

const PROJECT_TYPES: Lead['project_type'][] = [
  'Remodelación Total',
  'Cocina',
  'Baño',
  'Pintura',
  'Comercial',
  'Otro',
];

interface EditLeadModalProps {
  visible: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSave: (id: string, updates: Partial<Omit<Lead, 'id' | 'created_at'>>) => void;
}

function EditLeadForm({
  lead,
  onClose,
  onSave,
}: {
  lead: Lead;
  onClose: () => void;
  onSave: (id: string, updates: Partial<Omit<Lead, 'id' | 'created_at'>>) => void;
}) {
  const [name, setName] = useState(lead.name || '');
  const [phone, setPhone] = useState(lead.phone || '');
  const [email, setEmail] = useState(lead.email || '');
   const [address, setAddress] = useState(lead.address || '');
   const [departmentId, setDepartmentId] = useState(lead.departmentId || '');
   const [cityId, setCityId] = useState(lead.cityId || '');
   const [departments, setDepartments] = useState<Department[]>([]);
   const [cities, setCities] = useState<City[]>([]);
   const selectedCity = cities.find((city) => city.id === cityId);
   const [projectType, setProjectType] = useState<Lead['project_type']>(lead.project_type || 'Remodelación Total');
  const [budgetStr, setBudgetStr] = useState(lead.estimated_budget ? String(lead.estimated_budget) : '');
  const [notes, setNotes] = useState(lead.notes || '');
  const [assignedUserId, setAssignedUserId] = useState(lead.assignedUserId || '');
  const { assignees } = useCrmAssignees();
   const [errorMsg, setErrorMsg] = useState('');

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
 
   const handleSave = () => {
    if (!name.trim()) {
      setErrorMsg('El nombre del cliente es obligatorio');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('El teléfono es obligatorio');
      return;
    }
    if (!address.trim()) {
      setErrorMsg('La dirección es obligatoria');
      return;
    }
    if (!departmentId || !cityId) {
      setErrorMsg('Selecciona departamento y ciudad de la obra');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('El correo electrónico no tiene un formato válido');
      return;
    }

    const cleanBudget = budgetStr.replace(/[^0-9]/g, '');
    const numBudget = cleanBudget ? parseInt(cleanBudget, 10) : undefined;

    onSave(lead.id, {
      name: name.trim(),
      phone: phone.trim(),
      email: cleanEmail,
       address: address.trim(),
       departmentId,
       cityId,
       city: selectedCity?.name,
       project_type: projectType,
      estimated_budget: numBudget,
      notes: notes.trim(),
      assignedUserId: assignedUserId || null,
    });

    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <View style={styles.modalContainer} testID="edit-lead-modal">
        {/* Cabecera del Modal */}
        <XStack style={styles.modalHeader}>
          <XStack style={styles.modalHeaderTitleRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="create-outline" size={18} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.modalTitle}>Editar Prospecto</Text>
              <Text style={styles.modalSubtitle}>Modifica los datos del cliente y obra</Text>
            </View>
          </XStack>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de edición"
            testID="edit-lead-close-btn"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </XStack>

        {/* Formulario Scrolleable */}
        <ScrollView
          style={styles.modalBody}
          contentContainerStyle={styles.modalBodyContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Nombre del Cliente */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Nombre del Cliente *</Text>
            <TextInput
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej: Dr. Roberto Mendoza"
              placeholderTextColor={Colors.textLight}
              style={styles.input}
              testID="edit-lead-name-input"
            />
          </View>

          {/* Teléfono */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Teléfono / WhatsApp *</Text>
            <TextInput
              value={phone}
              onChangeText={(val) => {
                setPhone(val);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej: +57 300 123 4567"
              placeholderTextColor={Colors.textLight}
              keyboardType="phone-pad"
              style={styles.input}
              testID="edit-lead-phone-input"
            />
          </View>

          {/* Correo Electrónico */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Correo Electrónico</Text>
            <TextInput
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej: cliente@empresa.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              testID="edit-lead-email-input"
            />
          </View>

          {/* Dirección de Obra */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Dirección del Inmueble *</Text>
            <TextInput
              value={address}
              onChangeText={(val) => {
                setAddress(val);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej: Carrera 7 # 82-20, Bogotá"
              placeholderTextColor={Colors.textLight}
              style={styles.input}
              testID="edit-lead-address-input"
            />
           </View>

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

           <SearchableSelect
             label="Ciudad"
             options={cities.map((item) => ({ value: item.id, label: item.name }))}
             value={cityId}
             placeholder={departmentId ? 'Buscar ciudad' : 'Selecciona primero un departamento'}
             onChange={setCityId}
             disabled={!departmentId}
             testID="edit-lead-city"
           />
 
           {assignees.length > 0 && (
             <SearchableSelect
               label="Responsable (ventas / administrativa)"
               options={[
                 { value: '', label: 'Sin responsable' },
                 ...assignees.map((m) => ({ value: m.userId, label: m.name })),
               ]}
               value={assignedUserId}
               placeholder="Selecciona un responsable"
               onChange={setAssignedUserId}
               testID="edit-lead-assignee"
             />
           )}

           {/* Tipo de Proyecto */}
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
                    style={[
                      styles.chip,
                      isSelected && styles.chipSelected,
                    ]}
                    testID={`edit-lead-type-${type}`}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Presupuesto Estimado */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Presupuesto Estimado ($ COP)</Text>
            <TextInput
              value={budgetStr}
              onChangeText={setBudgetStr}
              placeholder="Ej: 15000000"
              placeholderTextColor={Colors.textLight}
              keyboardType="numeric"
              style={styles.input}
              testID="edit-lead-budget-input"
            />
          </View>

          {/* Notas de Alcance */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Notas y Alcance Solicitado</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Detalles de la remodelación..."
              placeholderTextColor={Colors.textLight}
              multiline
              numberOfLines={3}
              style={[styles.input, styles.textarea]}
              testID="edit-lead-notes-input"
            />
          </View>
        </ScrollView>

        {/* Footer de Acciones */}
        <XStack style={styles.modalFooter}>
          <Button
            label="Cancelar"
            variant="outline"
            size="md"
            onPress={onClose}
            style={styles.cancelBtn}
            testID="edit-lead-cancel-btn"
          />
          <Button
            label="Guardar Cambios"
            variant="primary"
            size="md"
            onPress={handleSave}
            icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
            style={styles.saveBtn}
            testID="edit-lead-save-btn"
          />
        </XStack>
      </View>
    </KeyboardAvoidingView>
  );
}

export function EditLeadModal({
  visible,
  lead,
  onClose,
  onSave,
}: EditLeadModalProps) {
  if (!visible || !lead) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <EditLeadForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onSave={onSave}
        />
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
  keyboardContainer: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
  },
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
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSubtitle: {
    ...Typography.caption,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    maxHeight: 460,
  },
  modalBodyContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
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
  errorText: {
    ...Typography.caption,
    fontSize: 12,
    color: Colors.dangerDark,
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    gap: 5,
  },
  label: {
    ...Typography.caption,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.sm + 2,
    fontSize: 14,
    color: Colors.text,
  },
  textarea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  chipText: {
    ...Typography.caption,
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextSelected: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  cancelBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  saveBtnText: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.textInverse,
    fontWeight: '800',
  },
});
