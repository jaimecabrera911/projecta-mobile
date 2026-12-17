// src/features/auth/components/RegisterTenantModal.tsx
// Modal de registro de usuario y creación de empresa/tenant vía POST /auth/register.
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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

export interface RegisterTenantModalProps {
  visible: boolean;
  onClose: () => void;
  onRegistered?: (email: string) => void;
  testID?: string;
}

export function RegisterTenantModal({
  visible,
  onClose,
  onRegistered,
  testID = 'register-tenant-modal',
}: RegisterTenantModalProps) {
  const [name, setName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdSuccess, setCreatedSuccess] = useState(false);

  const resetAndClose = () => {
    setErrorMsg(null);
    setCreatedSuccess(false);
    onClose();
  };

  const handleRegister = async () => {
    if (name.trim().length < 2) {
      setErrorMsg('Ingresa tu nombre completo (mínimo 2 caracteres).');
      return;
    }
    if (tenantName.trim().length < 2) {
      setErrorMsg('Ingresa el nombre de tu empresa o constructora (mínimo 2 caracteres).');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setErrorMsg('La contraseña debe tener entre 12 y 128 caracteres.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      await authApi.register({
        name,
        tenantName,
        email: cleanEmail,
        password,
      });
      setCreatedSuccess(true);
      onRegistered?.(cleanEmail);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'CONFLICT') {
          setErrorMsg('Este correo electrónico ya está registrado en ObraFlow.');
        } else if (err.errorCode === 'RATE_LIMITED') {
          setErrorMsg('Has superado el límite de registros por hora. Intenta más tarde.');
        } else if (Array.isArray(err.details) && err.details.length > 0) {
          setErrorMsg(err.details.map((d) => d.message).join('. '));
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo completar el registro. Intenta nuevamente.');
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
      onRequestClose={resetAndClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={resetAndClose}
          testID={`${testID}-backdrop`}
        />
        <View style={styles.sheet} testID={testID}>
          <View style={styles.headerRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="business-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Crear Cuenta de Empresa</Text>
              <Text style={styles.subtitle}>
                Configura tu espacio multi-tenant con rol propietario en ObraFlow.
              </Text>
            </View>
            <TouchableOpacity
              onPress={resetAndClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar registro"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {createdSuccess ? (
            <View style={styles.successBox} testID={`${testID}-success`}>
              <View style={styles.successHeader}>
                <Ionicons name="mail-unread-outline" size={22} color={Colors.successDark} />
                <Text style={styles.successTitle}>Cuenta creada — Verifica tu correo</Text>
              </View>
              <Text style={styles.successBody}>
                Registramos tu empresa <Text style={styles.bold}>{tenantName}</Text>. Revisa la
                bandeja de <Text style={styles.bold}>{email.trim().toLowerCase()}</Text> y confirma
                tu correo antes de iniciar sesión.
              </Text>
              <Button
                label="Ir a Iniciar Sesión"
                variant="primary"
                onPress={resetAndClose}
                testID={`${testID}-go-login-btn`}
              />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {errorMsg && (
                <View style={styles.errorBanner} testID={`${testID}-error`}>
                  <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
                  <Text style={styles.errorBannerText}>{errorMsg}</Text>
                </View>
              )}

              <Input
                label="Nombre completo"
                required
                value={name}
                onChangeText={setName}
                placeholder="Ana Pérez"
                autoCapitalize="words"
                leftAccessory={<Ionicons name="person-outline" size={18} color={Colors.textMuted} />}
                testID={`${testID}-name-input`}
              />

              <Input
                label="Empresa u Obra (Tenant)"
                required
                value={tenantName}
                onChangeText={setTenantName}
                placeholder="ACME Construcciones"
                autoCapitalize="words"
                leftAccessory={<Ionicons name="business-outline" size={18} color={Colors.textMuted} />}
                testID={`${testID}-tenant-input`}
              />

              <Input
                label="Correo electrónico corporativo"
                required
                value={email}
                onChangeText={setEmail}
                placeholder="ana@acme.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                leftAccessory={<Ionicons name="mail-outline" size={18} color={Colors.textMuted} />}
                testID={`${testID}-email-input`}
              />

              <Input
                label="Contraseña"
                required
                value={password}
                onChangeText={setPassword}
                placeholder="Mínimo 12 caracteres"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                helper="Entre 12 y 128 caracteres, sin contraseñas comunes."
                leftAccessory={<Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />}
                rightAccessory={
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    testID={`${testID}-toggle-password-btn`}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={Colors.textMuted}
                    />
                  </TouchableOpacity>
                }
                testID={`${testID}-password-input`}
              />

              <View style={styles.actionsRow}>
                <Button
                  label="Cancelar"
                  variant="outline"
                  onPress={resetAndClose}
                  style={styles.cancelBtn}
                  testID={`${testID}-cancel-btn`}
                />
                <Button
                  label="Crear Cuenta"
                  variant="primary"
                  loading={loading}
                  onPress={handleRegister}
                  style={styles.submitBtn}
                  icon={<Ionicons name="checkmark-circle-outline" size={18} color={Colors.textInverse} />}
                  testID={`${testID}-submit-btn`}
                />
              </View>
            </ScrollView>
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
    maxWidth: 460,
    maxHeight: '90%',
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorBannerText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    fontWeight: '600',
    flex: 1,
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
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
  bold: {
    fontWeight: '700',
    color: Colors.successDeep,
  },
});
