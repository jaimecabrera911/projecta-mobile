// src/components/designs/CreateDesignProjectModal.tsx
// Modal reutilizable para crear un Nuevo Proyecto de Diseño (desde el tab Diseño o desde una card del CRM).
import React, { useState } from 'react';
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
import type { Lead } from '@/stores/lead-store';
import { Colors, Radii, Spacing } from '@/theme/tokens';

export interface CreateDesignProjectInput {
  leadId?: string;
  projectName: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
}

export interface CreateDesignProjectModalProps {
  visible: boolean;
  leads: Pick<Lead, 'id' | 'name' | 'project_type' | 'phone' | 'address'>[];
  initialLead?: Pick<Lead, 'id' | 'name' | 'project_type' | 'phone' | 'address'> | null;
  initialSpaces?: string[];
  onClose: () => void;
  onSave: (data: CreateDesignProjectInput) => void;
}

function CreateDesignProjectForm({
  leads,
  initialLead,
  initialSpaces,
  onClose,
  onSave,
}: Omit<CreateDesignProjectModalProps, 'visible'>) {
  const [selectedLeadId, setSelectedLeadId] = useState<string>(initialLead?.id || '');
  const [projectName, setProjectName] = useState(
    initialLead ? `Diseño ${initialLead.project_type} - ${initialLead.name}` : ''
  );
  const [clientName, setClientName] = useState(initialLead?.name || '');
  const [clientPhone, setClientPhone] = useState(initialLead?.phone || '');
  const [clientAddress, setClientAddress] = useState(initialLead?.address || '');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectLeadPreset = (leadId: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    setSelectedLeadId(lead.id);
    setProjectName(`Diseño ${lead.project_type} - ${lead.name}`);
    setClientName(lead.name);
    setClientPhone(lead.phone);
    setClientAddress(lead.address);
    if (errorMsg) setErrorMsg('');
  };

  const handleSave = () => {
    if (!projectName.trim() || !clientName.trim()) {
      setErrorMsg('Ingresa al menos el nombre del proyecto y del cliente.');
      return;
    }
    onSave({
      leadId: selectedLeadId || undefined,
      projectName: projectName.trim(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim(),
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.modalOverlay}
    >
      <View style={styles.modalSheet} testID="create-design-project-modal">
        <View style={styles.modalHeaderRow}>
          <View style={styles.modalHeaderTitles}>
            <Text style={styles.modalTitle}>Nuevo Proyecto de Diseño</Text>
            <Text style={styles.modalSubtitle}>
              Inicia el levantamiento de medidas, planos y distribución modular.
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.modalCloseBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            testID="create-design-close-btn"
          >
            <Ionicons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formScrollContent}
        >
          {errorMsg ? (
            <View style={styles.errorBanner} testID="create-design-error">
              <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          ) : null}

          {!initialLead && leads.length > 0 && (
            <View style={styles.presetSection}>
              <Text style={styles.inputLabel}>O vincular a un Prospecto existente:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.leadsPresetScroll}
              >
                {leads.map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    onPress={() => handleSelectLeadPreset(l.id)}
                    style={[
                      styles.leadPresetChip,
                      selectedLeadId === l.id && styles.leadPresetChipActive,
                    ]}
                    testID={`create-design-lead-preset-${l.id}`}
                  >
                    <Text
                      style={[
                        styles.leadPresetChipText,
                        selectedLeadId === l.id && styles.leadPresetChipTextActive,
                      ]}
                    >
                      {l.name} ({l.project_type})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {initialSpaces && initialSpaces.length > 0 ? (
            <View style={styles.projectSpacesBox} testID="create-design-project-spaces">
              <Text style={styles.projectSpacesTitle}>
                Espacios que se trasladarán del proyecto
              </Text>
              <View style={styles.projectSpacesChips}>
                {initialSpaces.map((spaceName) => (
                  <View key={spaceName} style={styles.projectSpaceChip}>
                    <Ionicons name="cube-outline" size={13} color={Colors.primary} />
                    <Text style={styles.projectSpaceChipText}>{spaceName}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.projectSpacesHint}>
                Podrás agregar más espacios dentro del diseño.
              </Text>
            </View>
          ) : null}

          <Text style={styles.inputLabel}>Nombre del Proyecto:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Remodelación Cocina y Baños Apto 502"
            placeholderTextColor="#94A3B8"
            value={projectName}
            onChangeText={(v) => {
              setProjectName(v);
              if (errorMsg) setErrorMsg('');
            }}
            autoFocus={!initialLead}
            testID="create-design-project-name-input"
          />

          <Text style={styles.inputLabel}>Nombre del Cliente:</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="Ej: Arq. Mariana Silva"
            placeholderTextColor="#94A3B8"
            value={clientName}
            onChangeText={(v) => {
              setClientName(v);
              if (errorMsg) setErrorMsg('');
            }}
            testID="create-design-client-name-input"
          />

          <View style={styles.dimsRow}>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Teléfono / WhatsApp</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="+57 310 000 0000"
                placeholderTextColor="#94A3B8"
                value={clientPhone}
                onChangeText={setClientPhone}
                testID="create-design-client-phone-input"
              />
            </View>
            <View style={styles.dimInputBox}>
              <Text style={styles.dimLabel}>Dirección de Obra</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Calle 127 # 15-40"
                placeholderTextColor="#94A3B8"
                value={clientAddress}
                onChangeText={setClientAddress}
                testID="create-design-client-address-input"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.modalButtonsRow}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.modalCancelBtn}
            testID="create-design-cancel-btn"
          >
            <Text style={styles.modalCancelText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSave}
            style={styles.modalConfirmBtn}
            testID="create-design-submit-btn"
          >
            <Text style={styles.modalConfirmText}>Crear Diseño</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

export function CreateDesignProjectModal({
  visible,
  leads,
  initialLead,
  initialSpaces,
  onClose,
  onSave,
}: CreateDesignProjectModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? (
        <CreateDesignProjectForm
          key={initialLead?.id ?? 'new-design-project'}
          leads={leads}
          initialLead={initialLead}
          initialSpaces={initialSpaces}
          onClose={onClose}
          onSave={onSave}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    maxHeight: '88%',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalHeaderTitles: {
    flex: 1,
    paddingRight: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  modalCloseBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formScrollContent: {
    paddingBottom: 6,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm + 2,
    borderRadius: Radii.md,
    marginBottom: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  presetSection: {
    marginBottom: 10,
  },
  projectSpacesBox: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  projectSpacesTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9A3412',
    marginBottom: 6,
  },
  projectSpacesChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  projectSpaceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  projectSpaceChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#7C2D12',
  },
  projectSpacesHint: {
    fontSize: 11,
    color: '#9A3412',
    marginTop: 6,
  },
  leadsPresetScroll: {
    flexDirection: 'row',
  },
  leadPresetChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  leadPresetChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: Colors.primary,
  },
  leadPresetChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  leadPresetChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
    marginTop: 4,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
    marginBottom: 8,
  },
  dimsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dimInputBox: {
    flex: 1,
  },
  dimLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalCancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
  modalConfirmBtn: {
    flex: 1.4,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
