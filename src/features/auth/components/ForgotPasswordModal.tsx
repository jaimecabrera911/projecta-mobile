// src/features/auth/components/ForgotPasswordModal.tsx
// Modal para solicitar recuperación de contraseña vía POST /auth/forgot-password.
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface ForgotPasswordModalProps {
  visible: boolean;
  initialEmail?: string;
  onClose: () => void;
  testID?: string;
}

export function ForgotPasswordModal({
  visible,
  initialEmail = '',
  onClose,
  testID = 'forgot-password-modal',
}: ForgotPasswordModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleClose = () => {
    setErrorMsg(null);
    setSentMessage(null);
    onClose();
  };

  const handleSubmit = async () => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(cleaned);
      setSentMessage(
        res.message || 'Si la cuenta existe, enviamos un correo con instrucciones.'
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'RATE_LIMITED') {
          setErrorMsg('Demasiados intentos. Espera unos minutos antes de volver a intentarlo.');
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo procesar la solicitud. Intenta nuevamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          testID={`${testID}-backdrop`}
        />
        <View style={styles.sheet} testID={testID}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="key-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Recuperar Contraseña</Text>
              <Text style={styles.subtitle}>
                Te enviaremos un enlace válido por 1 hora si tu cuenta está verificada.
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal de recuperación"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {sentMessage ? (
            <View style={styles.successBox} testID={`${testID}-success`}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.successDark} />
                <Text style={styles.successTitle}>Solicitud enviada</Text>
              </View>
              <Text style={styles.successBody}>{sentMessage}</Text>
              <Button
                label="Volver al inicio de sesión"
                variant="primary"
                onPress={handleClose}
                testID={`${testID}-done-btn`}
              />
            </View>
          ) : (
            <View>
              <Input
                label="Correo electrónico registrado"
                required
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="ana@acme.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                leftAccessory={<Ionicons name="mail-outline" size={18} color={Colors.textMuted} />}
                error={errorMsg || undefined}
                testID={`${testID}-email-input`}
              />

              <View style={styles.actionsRow}>
                <Button
                  label="Cancelar"
                  variant="outline"
                  onPress={handleClose}
                  style={styles.cancelBtn}
                  testID={`${testID}-cancel-btn`}
                />
                <Button
                  label="Enviar instrucciones"
                  variant="primary"
                  loading={loading}
                  onPress={handleSubmit}
                  style={styles.submitBtn}
                  icon={<Ionicons name="mail-outline" size={17} color={Colors.textInverse} />}
                  testID={`${testID}-submit-btn`}
                />
              </View>
            </View>
          )}
        </View>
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
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.modal,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: Radii.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: {
    flex: 1,
  },
  title: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.secondary,
    marginBottom: 2,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  cancelBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 2,
  },
  successBox: {
    backgroundColor: Colors.successLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  successTitle: {
    ...Typography.bodyBold,
    color: Colors.successDeep,
  },
  successBody: {
    ...Typography.body,
    color: Colors.successDark,
    fontSize: 13.5,
  },
});
