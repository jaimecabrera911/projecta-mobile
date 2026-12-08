// src/components/platform/CreateTenantModal.tsx
// Modal Super Admin para crear tenants asistidos (POST /platform/tenants) o directos con usuario (POST /auth/register).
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
import { usePlatformStore } from '@/stores/platform-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

type CreationMode = 'assisted' | 'direct';

export interface CreateTenantModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated?: (summary: string) => void;
  testID?: string;
}

export function CreateTenantModal({
  visible,
  onClose,
  onCreated,
  testID = 'create-tenant-modal',
}: CreateTenantModalProps) {
  const { createAssistedTenant, createDirectUserAndTenant } = usePlatformStore();

  const [mode, setMode] = useState<CreationMode>('assisted');
  const [tenantName, setTenantName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const resetForm = () => {
    setTenantName('');
    setOwnerEmail('');
    setOwnerName('');
    setPassword('');
    setShowPassword(false);
    setErrorMsg(null);
    setResultInfo(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const cleanTenant = tenantName.trim();
    const cleanEmail = ownerEmail.trim().toLowerCase();

    if (cleanTenant.length < 2 || cleanTenant.length > 120) {
      setErrorMsg('El nombre del tenant debe tener entre 2 y 120 caracteres.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Ingresa un correo electrónico válido para el propietario.');
      return;
    }

    if (mode === 'direct') {
      if (ownerName.trim().length < 2 || ownerName.trim().length > 120) {
        setErrorMsg('Ingresa el nombre completo del usuario propietario (mínimo 2 caracteres).');
        return;
      }
      if (password.length < 12 || password.length > 128) {
        setErrorMsg('La contraseña inicial debe tener entre 12 y 128 caracteres.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'assisted') {
        const res = await createAssistedTenant({
          name: cleanTenant,
          ownerEmail: cleanEmail,
        });
        const expDate = new Date(res.invitation.expiresAt).toLocaleDateString('es-CO');
        setResultInfo({
          title: `Tenant "${res.tenant.name}" creado`,
          detail: `Se generó la invitación de propietario para ${res.invitation.email} (válida hasta ${expDate}) junto con la sucursal Casa Matriz y los roles del sistema.`,
        });
        onCreated?.(`Tenant "${res.tenant.name}" creado e invitación enviada`);
      } else {
        await createDirectUserAndTenant({
          name: ownerName.trim(),
          tenantName: cleanTenant,
          email: cleanEmail,
          password,
        });
        setResultInfo({
          title: `Tenant "${cleanTenant}" y usuario creados`,
          detail: `Se creó el usuario ${ownerName.trim()} (${cleanEmail}) como propietario de "${cleanTenant}". Deberá verificar su correo antes del primer ingreso.`,
        });
        onCreated?.(`Tenant "${cleanTenant}" y usuario registrados`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'CONFLICT') {
          setErrorMsg('Ya existe una cuenta registrada con ese correo electrónico.');
        } else if (err.errorCode === 'FORBIDDEN') {
          setErrorMsg('Solo un Super Admin de plataforma (isPlatformAdmin) puede ejecutar esta acción.');
        } else if (Array.isArray(err.details) && err.details.length > 0) {
          setErrorMsg(err.details.map((d) => d.message).join('. '));
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo crear el tenant. Verifica tu conexión.');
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
              <Ionicons name="business-outline" size={20} color={Colors.primary} />
            </View>
            <View style={styles.headerTexts}>
              <Text style={styles.title}>Crear Nuevo Tenant</Text>
              <Text style={styles.subtitle}>
                Provisiona una nueva empresa constructora y su usuario propietario inicial.
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal de creación de tenant"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {resultInfo ? (
            <View style={styles.successBox} testID={`${testID}-success`}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={22} color={Colors.successDark} />
                <Text style={styles.successTitle}>{resultInfo.title}</Text>
              </View>
              <Text style={styles.successBody}>{resultInfo.detail}</Text>
              <View style={styles.actionsRow}>
                <Button
                  label="Crear Otro"
                  variant="outline"
                  onPress={resetForm}
                  style={styles.cancelBtn}
                  testID={`${testID}-another-btn`}
                />
                <Button
                  label="Listo"
                  variant="primary"
                  onPress={handleClose}
                  style={styles.submitBtn}
                  testID={`${testID}-done-btn`}
                />
              </View>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Selector de modalidad */}
              <View style={styles.modeTabs} testID={`${testID}-mode-tabs`}>
                <TouchableOpacity
                  onPress={() => {
                    setMode('assisted');
                    setErrorMsg(null);
                  }}
                  style={[styles.modeTab, mode === 'assisted' && styles.modeTabActive]}
                  accessibilityRole="button"
                  testID={`${testID}-mode-assisted`}
                >
                  <Ionicons
                    name="mail-outline"
                    size={15}
                    color={mode === 'assisted' ? Colors.primaryHover : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'assisted' && styles.modeTabTextActive,
                    ]}
                  >
                    Asistido (Invitación)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setMode('direct');
                    setErrorMsg(null);
                  }}
                  style={[styles.modeTab, mode === 'direct' && styles.modeTabActive]}
                  accessibilityRole="button"
                  testID={`${testID}-mode-direct`}
                >
                  <Ionicons
                    name="person-add-outline"
                    size={15}
                    color={mode === 'direct' ? Colors.primaryHover : Colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'direct' && styles.modeTabTextActive,
                    ]}
                  >
                    Usuario + Contraseña
                  </Text>
                </TouchableOpacity>
              </View>

              {errorMsg && (
                <View style={styles.errorBanner} testID={`${testID}-error`}>
                  <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
                  <Text style={styles.errorBannerText}>{errorMsg}</Text>
                </View>
              )}

              <Input
                label="Nombre de la empresa / tenant"
                required
                value={tenantName}
                onChangeText={setTenantName}
                placeholder="Constructora Beta S.A.S."
                autoCapitalize="words"
                leftAccessory={<Ionicons name="business-outline" size={18} color={Colors.textMuted} />}
                testID={`${testID}-name-input`}
              />

              {mode === 'direct' && (
                <Input
                  label="Nombre completo del propietario"
                  required
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Ana Pérez"
                  autoCapitalize="words"
                  leftAccessory={<Ionicons name="person-outline" size={18} color={Colors.textMuted} />}
                  testID={`${testID}-owner-name-input`}
                />
              )}

              <Input
                label="Correo electrónico del propietario"
                required
                value={ownerEmail}
                onChangeText={setOwnerEmail}
                placeholder="owner@beta.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                helper={
                  mode === 'assisted'
                    ? 'Recibirá una invitación con rol owner válida por 7 días.'
                    : 'Se enviará correo de verificación al usuario.'
                }
                leftAccessory={<Ionicons name="mail-outline" size={18} color={Colors.textMuted} />}
                testID={`${testID}-owner-email-input`}
              />

              {mode === 'direct' && (
                <Input
                  label="Contraseña inicial"
                  required
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 12 caracteres"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  helper="Entre 12 y 128 caracteres, sin contraseñas comunes."
                  leftAccessory={
                    <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
                  }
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
              )}

              <View style={styles.actionsRow}>
                <Button
                  label="Cancelar"
                  variant="outline"
                  onPress={handleClose}
                  style={styles.cancelBtn}
                  testID={`${testID}-cancel-btn`}
                />
                <Button
                  label={mode === 'assisted' ? 'Crear Tenant' : 'Registrar Todo'}
                  variant="primary"
                  loading={loading}
                  onPress={handleSubmit}
                  style={styles.submitBtn}
                  icon={<Ionicons name="add-circle-outline" size={18} color={Colors.textInverse} />}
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
    maxWidth: 480,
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
    marginBottom: Spacing.md,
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
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: 4,
    gap: 4,
    marginBottom: Spacing.md,
  },
  modeTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
  },
  modeTabActive: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modeTabTextActive: {
    color: Colors.primaryHover,
    fontWeight: '700',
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
    flex: 1,
  },
  successBody: {
    ...Typography.body,
    color: Colors.successDark,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
