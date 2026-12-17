// src/components/budgets/CreateBudgetModal.tsx
// Modal ergonómico para crear presupuestos desde la pestaña de Presupuestos o cards del CRM.
// Permite elegir entre presupuesto en blanco o partir de una plantilla estructurada.

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SelectChip } from '@/components/ui/SelectChip';
import { useBudgetStore, type Budget, type BudgetTemplate } from '@/stores/budget-store';
import type { TaxScheme } from '@/lib/budget-math';

export interface CreateBudgetModalProps {
  visible: boolean;
  prefillClientName?: string;
  prefillTitle?: string;
  prefillLeadId?: string;
  prefillTemplateId?: string;
  /** Vendedor asignado al prospecto; queda registrado en el presupuesto. */
  prefillSellerName?: string;
  onClose: () => void;
  onCreated: (newBudget: Budget) => void;
  testID?: string;
}

interface InnerFormProps {
  prefillClientName: string;
  prefillTitle: string;
  prefillLeadId?: string;
  prefillTemplateId?: string;
  templates: BudgetTemplate[];
  onClose: () => void;
  onSave: (params: {
    clientName: string;
    title: string;
    templateId?: string;
    leadId?: string;
    taxScheme: TaxScheme;
  }) => void;
  testID: string;
}

function InnerCreateBudgetForm({
  prefillClientName,
  prefillTitle,
  prefillLeadId,
  prefillTemplateId,
  templates,
  onClose,
  onSave,
  testID,
}: InnerFormProps) {
  const [clientName, setClientName] = useState(prefillClientName);
  const [title, setTitle] = useState(
    prefillTitle || (prefillClientName ? `Presupuesto - ${prefillClientName}` : '')
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    prefillTemplateId || null
  );
  const [taxScheme, setTaxScheme] = useState<TaxScheme>('aiu');

  // Errores
  const [clientError, setClientError] = useState('');
  const [titleError, setTitleError] = useState('');

  const taxSchemeOptions: { value: TaxScheme; label: string }[] = [
    { value: 'aiu', label: 'Esquema AIU (Obras y Construcción)' },
    { value: 'iva', label: 'Régimen IVA General' },
    { value: 'exempt', label: 'Sin Impuestos (0% / Exento)' },
  ];

  const handleSelectTemplate = (id: string | null) => {
    setSelectedTemplateId(id);
    if (id) {
      const tpl = templates.find((t) => t.id === id);
      if (tpl) {
        setTaxScheme(tpl.tax_scheme);
        if (!title.trim() || title.startsWith('Presupuesto - ')) {
          const clientPart = clientName.trim() ? ` - ${clientName.trim()}` : '';
          setTitle(`${tpl.name}${clientPart}`);
        }
      }
    }
  };

  const handleSubmit = () => {
    let isValid = true;

    if (!clientName.trim()) {
      setClientError('Ingresa el nombre del cliente o proyecto');
      isValid = false;
    } else {
      setClientError('');
    }

    if (!title.trim()) {
      setTitleError('El título del presupuesto es obligatorio');
      isValid = false;
    } else {
      setTitleError('');
    }

    if (!isValid) return;

    onSave({
      clientName: clientName.trim(),
      title: title.trim(),
      templateId: selectedTemplateId || undefined,
      leadId: prefillLeadId,
      taxScheme,
    });
  };

  return (
    <View style={styles.modalCard} testID={`${testID}-card`}>
      {/* Cabecera */}
      <View style={styles.modalHeader}>
        <View style={styles.headerTitleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons name="calculator" size={20} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.modalTitle}>Crear Nuevo Presupuesto</Text>
            <Text style={styles.modalSubtitle}>
              {prefillLeadId ? 'Vinculado a prospecto del CRM' : 'Cotización para cliente'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          accessibilityLabel="Cerrar modal"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID={`${testID}-close-btn`}
        >
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.formScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. Nombre del Cliente */}
        <Input
          label="Cliente o Entidad Contratante"
          placeholder="Ej: Arq. Mariana Silva, Constructora Bolívar..."
          value={clientName}
          onChangeText={(val) => {
            setClientName(val);
            if (clientError) setClientError('');
          }}
          error={clientError}
          required
          testID={`${testID}-input-client`}
        />

        {/* 2. Título de la Cotización */}
        <Input
          label="Título del Presupuesto / Obra"
          placeholder="Ej: Remodelación Apto 502 Chicó..."
          value={title}
          onChangeText={(val) => {
            setTitle(val);
            if (titleError) setTitleError('');
          }}
          error={titleError}
          required
          testID={`${testID}-input-title`}
        />

        {/* 3. Esquema Impositivo */}
        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>Esquema Tributario</Text>
          <SelectChip
            options={taxSchemeOptions}
            selectedValue={taxScheme}
            onSelect={(val) => setTaxScheme(val as TaxScheme)}
            scrollable={false}
          />
        </View>

        {/* 4. Selector de Base (Plantilla vs En Blanco) */}
        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>Estructura Base / Plantilla de Ítems</Text>
          <Text style={styles.fieldDesc}>
            Puedes empezar desde cero o precargar secciones e ítems de una plantilla.
          </Text>

          <View style={styles.templatesList}>
            {/* Opción En Blanco */}
            <TouchableOpacity
              onPress={() => handleSelectTemplate(null)}
              style={[
                styles.templateOptionCard,
                selectedTemplateId === null && styles.templateOptionCardSelected,
              ]}
              testID={`${testID}-option-blank`}
            >
              <View style={styles.optionHeader}>
                <View style={styles.optionRadio}>
                  {selectedTemplateId === null && <View style={styles.radioInner} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.templateOptionName,
                      selectedTemplateId === null && styles.templateOptionNameSelected,
                    ]}
                  >
                    Presupuesto en Blanco
                  </Text>
                  <Text style={styles.templateOptionDesc}>
                    Crea 3 secciones base vacías para agregar ítems manualmente.
                  </Text>
                </View>
                <Badge label="En blanco" variant="secondary" />
              </View>
            </TouchableOpacity>

            {/* Opciones de Plantillas del Store */}
            {templates.map((tpl) => {
              const isSelected = selectedTemplateId === tpl.id;
              const itemsCount = tpl.chapters.reduce((acc, ch) => acc + ch.items.length, 0);

              return (
                <TouchableOpacity
                  key={tpl.id}
                  onPress={() => handleSelectTemplate(tpl.id)}
                  style={[
                    styles.templateOptionCard,
                    isSelected && styles.templateOptionCardSelected,
                  ]}
                  testID={`${testID}-option-${tpl.id}`}
                >
                  <View style={styles.optionHeader}>
                    <View style={styles.optionRadio}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.tplNameRow}>
                        <Text
                          style={[
                            styles.templateOptionName,
                            isSelected && styles.templateOptionNameSelected,
                          ]}
                        >
                          {tpl.name}
                        </Text>
                      </View>
                      <Text style={styles.templateOptionDesc} numberOfLines={2}>
                        {tpl.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.tplFooterMeta}>
                    <View style={styles.tplMetaBadge}>
                      <Ionicons name="folder-outline" size={12} color={Colors.primary} />
                      <Text style={styles.tplMetaBadgeText}>{tpl.chapters.length} Secciones</Text>
                    </View>
                    <View style={styles.tplMetaBadge}>
                      <Ionicons name="cube-outline" size={12} color={Colors.infoHover} />
                      <Text style={styles.tplMetaBadgeText}>{itemsCount} Ítems</Text>
                    </View>
                    <Badge
                      label={tpl.tax_scheme.toUpperCase()}
                      variant={tpl.tax_scheme === 'aiu' ? 'primary' : 'secondary'}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Botones de Acción */}
      <View style={styles.modalActions}>
        <Button
          label="Cancelar"
          variant="outline"
          size="md"
          onPress={onClose}
          style={styles.cancelBtn}
          testID={`${testID}-cancel-btn`}
        />
        <Button
          label="Crear y Abrir Presupuesto"
          variant="primary"
          size="md"
          icon={<Ionicons name="arrow-forward" size={18} color={Colors.textInverse} />}
          onPress={handleSubmit}
          style={styles.submitBtn}
          testID="create-budget-submit-btn"
        />
      </View>
    </View>
  );
}

export function CreateBudgetModal({
  visible,
  prefillClientName = '',
  prefillTitle = '',
  prefillLeadId,
  prefillTemplateId,
  prefillSellerName,
  onClose,
  onCreated,
  testID = 'create-budget-modal',
}: CreateBudgetModalProps) {
  const { templates, createBudgetFromTemplate } = useBudgetStore();

  if (!visible) return null;

  const handleSave = (params: {
    clientName: string;
    title: string;
    templateId?: string;
    leadId?: string;
    taxScheme: TaxScheme;
  }) => {
    const newBudget = createBudgetFromTemplate({ ...params, sellerName: prefillSellerName });
    onCreated(newBudget);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <InnerCreateBudgetForm
          key={`${prefillClientName}_${prefillTemplateId || 'blank'}`}
          prefillClientName={prefillClientName}
          prefillTitle={prefillTitle}
          prefillLeadId={prefillLeadId}
          prefillTemplateId={prefillTemplateId}
          templates={templates}
          onClose={onClose}
          onSave={handleSave}
          testID={testID}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    ...Shadows.modal,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surfaceSubtle,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
    fontWeight: '800',
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  closeBtn: {
    padding: Spacing.xs,
    borderRadius: Radii.sm,
  },
  formScroll: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  fieldBlock: {
    gap: 4,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  fieldDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  templatesList: {
    gap: 8,
  },
  templateOptionCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  templateOptionCardSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.borderMedium,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  tplNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  templateOptionName: {
    ...Typography.bodyBold,
    fontSize: 13,
    color: Colors.secondary,
  },
  templateOptionNameSelected: {
    color: Colors.primaryHover,
  },
  templateOptionDesc: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  tplFooterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 30,
  },
  tplMetaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tplMetaBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
  },
  submitBtn: {
    flex: 1.8,
    minHeight: 48,
  },
});
