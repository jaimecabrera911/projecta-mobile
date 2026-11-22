// src/components/leads/StagePickerModal.tsx
// Selector táctil de etapas para Kanban y embudo comercial (HU-03).
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import {
  type Lead,
  type LeadStage,
  LEAD_STAGES_CONFIG,
} from '@/stores/lead-store';

interface StagePickerModalProps {
  visible: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSelectStage: (leadId: string, stage: LeadStage, lostReason?: string) => void;
}

export function StagePickerModal({
  visible,
  lead,
  onClose,
  onSelectStage,
}: StagePickerModalProps) {
  const [selectedStage, setSelectedStage] = useState<LeadStage | null>(null);
  const [lostReason, setLostReason] = useState('');

  if (!lead) return null;

  const currentStage = selectedStage ?? lead.stage;

  const handleConfirm = () => {
    if (!selectedStage) return;
    onSelectStage(lead.id, selectedStage, selectedStage === 'lost' ? lostReason : undefined);
    setSelectedStage(null);
    setLostReason('');
    onClose();
  };

  const lostReasonOptions = [
    'Presupuesto superior al esperado',
    'Decidió aplazar la obra',
    'Eligió a otro contratista',
    'No volvió a responder llamadas',
    'Alcance fuera de especialidad',
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
        testID="stage-picker-overlay"
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.sheet}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.indicator} />

          <View style={styles.header}>
            <View style={styles.headerTitles}>
              <Text style={styles.title}>Mover Etapa del Prospecto</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {lead.name} · {lead.project_type}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar selector de etapas"
              testID="stage-picker-close-btn"
            >
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.stageList} showsVerticalScrollIndicator={false}>
            {(Object.keys(LEAD_STAGES_CONFIG) as LeadStage[]).map((stageKey) => {
              const conf = LEAD_STAGES_CONFIG[stageKey];
              const isCurrent = lead.stage === stageKey;
              const isSelected = currentStage === stageKey;

              return (
                <TouchableOpacity
                  key={stageKey}
                  activeOpacity={0.8}
                  onPress={() => setSelectedStage(stageKey)}
                  style={[
                    styles.stageItem,
                    isSelected && styles.stageItemSelected,
                    { borderLeftColor: conf.color },
                  ]}
                  testID={`stage-option-${stageKey}`}
                >
                  <View style={styles.stageItemContent}>
                    <View style={styles.stageTitleRow}>
                      <View style={[styles.colorDot, { backgroundColor: conf.color }]} />
                      <Text style={styles.stageLabel}>{conf.label}</Text>
                      {isCurrent && (
                        <View style={styles.currentBadge}>
                          <Text style={styles.currentBadgeText}>ACTUAL</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.stageDesc}>{conf.description}</Text>
                  </View>

                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={isSelected ? Colors.primary : Colors.borderMedium}
                  />
                </TouchableOpacity>
              );
            })}

            {/* Motivo de pérdida si selecciona 'lost' */}
            {currentStage === 'lost' && (
              <View style={styles.lostSection}>
                <Text style={styles.lostTitle}>Motivo de la pérdida (Opcional):</Text>
                <View style={styles.lostOptionsWrap}>
                  {lostReasonOptions.map((reason) => (
                    <TouchableOpacity
                      key={reason}
                      onPress={() => setLostReason(reason)}
                      style={[
                        styles.lostReasonChip,
                        lostReason === reason && styles.lostReasonChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.lostReasonText,
                          lostReason === reason && styles.lostReasonTextSelected,
                        ]}
                      >
                        {reason}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Input
                  label="O especifica otro motivo"
                  value={lostReason}
                  onChangeText={setLostReason}
                  placeholder="Ej: Inmueble en sucesión"
                />
              </View>
            )}
          </ScrollView>

          {/* Botón de confirmar */}
          <View style={styles.footer}>
            <Button
              testID="stage-picker-confirm-btn"
              label="Guardar Cambio de Etapa"
              variant="primary"
              size="lg"
              disabled={!selectedStage || selectedStage === lead.stage}
              onPress={handleConfirm}
              icon={<Ionicons name="checkmark-circle" size={20} color={Colors.textInverse} />}
            />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '85%',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    ...Shadows.modal,
  },
  indicator: {
    width: 40,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.borderMedium,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.md,
  },
  headerTitles: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  title: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
  },
  subtitle: {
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
  stageList: {
    maxHeight: 380,
  },
  stageItem: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.xs + 4,
  },
  stageItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  stageItemContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
  },
  stageLabel: {
    ...Typography.bodyBold,
    color: Colors.text,
  },
  currentBadge: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.xs,
    marginLeft: Spacing.xs,
  },
  currentBadgeText: {
    ...Typography.caption,
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  stageDesc: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
    fontSize: 11,
  },
  lostSection: {
    marginTop: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: '#FEF2F2',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    marginBottom: Spacing.md,
  },
  lostTitle: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.dangerDark,
    marginBottom: Spacing.xs,
  },
  lostOptionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  lostReasonChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lostReasonChipSelected: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  lostReasonText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  lostReasonTextSelected: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  footer: {
    marginTop: Spacing.md,
  },
});
