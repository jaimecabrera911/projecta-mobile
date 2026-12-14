import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export default function ResetPasswordScreen() {
  const { token: tokenParam } = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(typeof tokenParam === 'string' ? tokenParam : '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (!token.trim()) {
      setErrorMsg('El enlace no contiene un token válido.');
      return;
    }
    if (newPassword.length < 12) {
      setErrorMsg('La contraseña debe tener al menos 12 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      await authApi.resetPassword(token, newPassword);
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (Array.isArray(err.details) && err.details.length > 0) {
          setErrorMsg(
            err.details
              .map((d) => (typeof d === 'object' && d && 'message' in d ? String(d.message) : ''))
              .filter(Boolean)
              .join('. ') || err.message
          );
        } else {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('No se pudo restablecer la contraseña.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconBox}>
              <Ionicons name="key-outline" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.title}>Restablecer contraseña</Text>
            <Text style={styles.subtitle}>
              Ingresa tu nueva contraseña (mínimo 12 caracteres, mayúsculas, minúsculas y números).
            </Text>
          </View>

          {done ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={28} color={Colors.successDark} />
              <Text style={styles.successTitle}>¡Contraseña actualizada!</Text>
              <Text style={styles.successText}>
                Ya puedes iniciar sesión con tu nueva contraseña.
              </Text>
              <Button
                label="Ir a iniciar sesión"
                variant="primary"
                onPress={() => router.replace('/login')}
                style={styles.fullBtn}
              />
            </View>
          ) : (
            <View style={styles.form}>
              {errorMsg && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={18} color={Colors.dangerDark} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              {!tokenParam && (
                <Input
                  label="Token de recuperación"
                  required
                  value={token}
                  onChangeText={setToken}
                  placeholder="Pega el token recibido"
                  autoCapitalize="none"
                />
              )}

              <Input
                label="Nueva contraseña"
                required
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showPassword}
                placeholder="Mínimo 12 caracteres"
                rightAccessory={
                  <TouchableOpacity
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={Colors.textMuted}
                    />
                  </TouchableOpacity>
                }
              />

              <Input
                label="Confirmar contraseña"
                required
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                placeholder="Repite la contraseña"
              />

              <Button
                label="Guardar nueva contraseña"
                variant="primary"
                loading={loading}
                onPress={() => void handleSubmit()}
                style={styles.fullBtn}
              />

              <TouchableOpacity
                onPress={() => router.replace('/login')}
                style={styles.backLink}
              >
                <Text style={styles.backLinkText}>Volver al inicio de sesión</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.md,
    ...Shadows.modal,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    gap: Spacing.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  successBox: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  successTitle: {
    ...Typography.title,
    color: Colors.successDark,
  },
  successText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  eyeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullBtn: {
    width: '100%',
    marginTop: Spacing.xs,
  },
  backLink: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  backLinkText: {
    ...Typography.caption,
    color: Colors.infoHover,
    fontWeight: '700',
  },
});
