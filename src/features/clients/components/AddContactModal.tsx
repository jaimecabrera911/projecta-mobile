// src/components/clients/AddContactModal.tsx
// Modal para agregar una persona de contacto a un cliente (/crm/clients/{id}/contacts).
import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { CreateContactRequest } from '@/lib/crm-api';
import { getCrmErrorMessage } from '@/stores/crm-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Button, Input, XStack } from '@/components/ui';

export interface AddContactModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateContactRequest) => Promise<void>;
}

function AddContactForm({
  onClose,
  onSubmit,
}: Omit<AddContactModalProps, 'visible'>) {
  const [name, setName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = async () => {
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setErrorMsg('El nombre del contacto debe tener al menos 2 caracteres.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      await onSubmit({
        name: cleanName,
        jobTitle: jobTitle.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        address: address.trim() || null,
        isPrimary,
      });
      onClose();
    } catch (err) {
      setErrorMsg(getCrmErrorMessage(err, 'No se pudo agregar el contacto.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardWrap}
    >
      <View style={styles.sheet} testID="add-contact-modal">
        <XStack style={styles.header}>
          <Text style={styles.title}>Agregar Contacto</Text>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de contacto"
            testID="add-contact-close-btn"
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </XStack>

        <View style={styles.body}>
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          ) : null}

          <Input
            label="Nombre completo"
            required
            placeholder="Ej. Carlos Mendoza"
            value={name}
            onChangeText={setName}
            testID="add-contact-name-input"
          />
          <Input
            label="Cargo"
            placeholder="Ej. Director de Proyectos"
            value={jobTitle}
            onChangeText={setJobTitle}
            testID="add-contact-job-input"
          />
          <Input
            label="Teléfono"
            placeholder="+57 310 000 0000"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            testID="add-contact-phone-input"
          />
          <Input
            label="Correo electrónico"
            placeholder="contacto@empresa.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            testID="add-contact-email-input"
          />

          <Input
            label="Dirección"
            placeholder="Calle 85 # 12-30"
            value={address}
            onChangeText={setAddress}
            testID="add-contact-address-input"
          />

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsPrimary((prev) => !prev)}
            style={styles.primaryToggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isPrimary }}
            testID="add-contact-primary-toggle"
          >
            <Ionicons
              name={isPrimary ? 'checkbox' : 'square-outline'}
              size={22}
              color={isPrimary ? Colors.primary : Colors.textMuted}
            />
            <Text style={styles.primaryToggleText}>
              Marcar como contacto principal del cliente
            </Text>
          </TouchableOpacity>
        </View>

        <XStack style={styles.footer}>
          <Button
            label="Cancelar"
            variant="outline"
            size="md"
            onPress={onClose}
            disabled={saving}
            style={styles.cancelBtn}
            testID="add-contact-cancel-btn"
          />
          <Button
            label={saving ? 'Guardando...' : 'Agregar Contacto'}
            variant="primary"
            size="md"
            loading={saving}
            disabled={saving}
            onPress={handleSave}
            style={styles.submitBtn}
            testID="add-contact-submit-btn"
          />
        </XStack>
      </View>
    </KeyboardAvoidingView>
  );
}

export function AddContactModal({ visible, onClose, onSubmit }: AddContactModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {visible ? <AddContactForm onClose={onClose} onSubmit={onSubmit} /> : null}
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
  keyboardWrap: {
    width: '100%',
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingBottom: Spacing.sm,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    ...Typography.title,
    color: Colors.text,
  },
  closeBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    padding: Spacing.sm + 2,
    borderRadius: Radii.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  primaryToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
  },
  primaryToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  footer: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 1.5,
  },
});
