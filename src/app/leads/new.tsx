// src/app/leads/new.tsx
// HU-01: Captura Rápida de Lead en Campo (< 15 Segundos).
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { SelectChip } from '@/components/ui/SelectChip';
import { useLeadStore, type Lead, type LeadOrigin } from '@/stores/lead-store';
import { safeBack } from '@/lib/navigation';

export default function NewLeadModal() {
  const { addLead } = useLeadStore();

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [phone, setPhone] = useState('+57 ');
  const [phoneError, setPhoneError] = useState('');
  const [address, setAddress] = useState('');
  const [projectType, setProjectType] = useState<Lead['project_type']>('Remodelación Total');
  const [origin, setOrigin] = useState<LeadOrigin>('manual');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [loading, setLoading] = useState(false);

  const projectTypeOptions: { value: Lead['project_type']; label: string }[] = [
    { value: 'Remodelación Total', label: 'Remodelación Total' },
    { value: 'Cocina', label: 'Cocina' },
    { value: 'Baño', label: 'Baño' },
    { value: 'Pintura', label: 'Pintura' },
    { value: 'Comercial', label: 'Comercial' },
    { value: 'Otro', label: 'Otro' },
  ];

  const originOptions: { value: LeadOrigin; label: string }[] = [
    { value: 'manual', label: 'En Campo' },
    { value: 'whatsapp', label: 'WhatsApp' },
    { value: 'referido', label: 'Referido' },
    { value: 'web', label: 'Web / Redes' },
  ];

  const handleSave = () => {
    let hasError = false;
    if (!name.trim()) {
      setNameError('Ingresa el nombre del prospecto');
      hasError = true;
    } else {
      setNameError('');
    }

    if (!phone.trim() || phone.trim() === '+57') {
      setPhoneError('Ingresa el número de WhatsApp o teléfono del cliente');
      hasError = true;
    } else {
      setPhoneError('');
    }

    if (hasError) return;

    setLoading(true);

    const budgetNum = estimatedBudget.replace(/[^0-9]/g, '');

    addLead({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || 'Por definir en visita',
      project_type: projectType,
      stage: 'new',
      origin,
      estimated_budget: budgetNum ? parseInt(budgetNum, 10) : undefined,
    });

    setLoading(false);
    safeBack('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Text style={styles.title}>Captura Rápida de Lead</Text>
          <Text style={styles.subtitle}>
            Registra un nuevo contacto en obra en menos de 15 segundos
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => safeBack('/(tabs)')}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          testID="new-lead-close-btn"
        >
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Campo 1: Nombre */}
        <Input
          testID="new-lead-name-input"
          label="1. Nombre del Cliente / Contacto"
          required
          autoFocus
          autoCapitalize="words"
          value={name}
          error={nameError}
          onChangeText={(val) => {
            setName(val);
            if (nameError) setNameError('');
          }}
          placeholder="Ej: Carolina Restrepo"
        />

        {/* Campo 2: Teléfono / WhatsApp */}
        <Input
          testID="new-lead-phone-input"
          label="2. Teléfono / WhatsApp"
          required
          keyboardType="phone-pad"
          value={phone}
          error={phoneError}
          onChangeText={(val) => {
            setPhone(val);
            if (phoneError) setPhoneError('');
          }}
          placeholder="+57 300 123 4567"
        />

        {/* Campo 3: Dirección / Zona */}
        <Input
          testID="new-lead-address-input"
          label="3. Dirección o Sector de la Obra"
          value={address}
          onChangeText={setAddress}
          placeholder="Ej: Calle 116 # 18-20 Apto 401"
        />

        {/* Campo 4: Tipo de Proyecto (Chips rápidos) */}
        <SelectChip
          testID="new-lead-project-type"
          label="4. Tipo de Proyecto"
          options={projectTypeOptions}
          selectedValue={projectType}
          onSelect={(val) => setProjectType(val as Lead['project_type'])}
          scrollable
        />

        {/* Origen del Prospecto */}
        <SelectChip
          testID="new-lead-origin"
          label="Canal / Origen del Contacto"
          options={originOptions}
          selectedValue={origin}
          onSelect={(val) => setOrigin(val as LeadOrigin)}
          scrollable
        />

        {/* Presupuesto Estimado Opcional */}
        <Input
          testID="new-lead-budget-input"
          label="Presupuesto Estimado del Cliente (Opcional)"
          keyboardType="numeric"
          value={estimatedBudget}
          onChangeText={setEstimatedBudget}
          placeholder="Ej: 35000000"
        />

        {/* Botón de Guardar Inmediato */}
        <Button
          testID="new-lead-save-btn"
          label="Guardar Prospecto"
          variant="primary"
          size="lg"
          loading={loading}
          onPress={handleSave}
          icon={<Ionicons name="flash" size={18} color={Colors.textInverse} />}
          style={styles.saveBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  titleGroup: {
    flex: 1,
    marginRight: Spacing.md,
  },
  title: {
    ...Typography.headline,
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
  content: {
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  saveBtn: {
    marginTop: Spacing.md,
  },
});
