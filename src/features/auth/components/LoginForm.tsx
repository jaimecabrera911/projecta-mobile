// src/features/auth/components/LoginForm.tsx
// Formulario de inicio de sesión conectado a POST /auth/login con manejo completo de errores y ergonomía táctil.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/api-client';
import { authApi } from '@/lib/auth-api';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface LoginFormProps {
  emailValue?: string;
  onEmailChange?: (email: string) => void;
  onSuccess: () => void;
  onOpenForgotPassword: () => void;
  onOpenRegister: () => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'warning' | 'danger') => void;
  testID?: string;
}

export function LoginForm({
  emailValue,
  onEmailChange,
  onSuccess,
  onOpenForgotPassword,
  onOpenRegister,
  onShowToast,
  testID = 'login-form',
}: LoginFormProps) {
  const login = useAuthStore((s) => s.login);

  const [internalEmail, setInternalEmail] = useState('');
  const email = emailValue !== undefined ? emailValue : internalEmail;
  const setEmail = (val: string) => {
    if (onEmailChange) {
      onEmailChange(val);
    } else {
      setInternalEmail(val);
    }
  };

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);

  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);
  const [apiError, setApiError] = useState<{
    code: string;
    message: string;
  } | null>(null);

  const validate = (): boolean => {
    let valid = true;
    const cleaned = email.trim();

    if (!cleaned || cleaned.length < 2) {
      setEmailError('Ingresa tu correo, número de documento o celular.');
      valid = false;
    } else {
      setEmailError(undefined);
    }

    if (!password) {
      setPasswordError('Ingresa tu contraseña.');
      valid = false;
    } else {
      setPasswordError(undefined);
    }

    return valid;
  };

  const formatRetryMinutes = (details: unknown): string | null => {
    if (
      details &&
      typeof details === 'object' &&
      'retryAfter' in details &&
      typeof (details as { retryAfter?: unknown }).retryAfter === 'number'
    ) {
      const mins = Math.max(1, Math.ceil((details as { retryAfter: number }).retryAfter / 60));
      return `${mins} ${mins === 1 ? 'minuto' : 'minutos'}`;
    }
    return null;
  };

  const handleLogin = async () => {
    setApiError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      await login(email, password);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.errorCode) {
          case 'INVALID_CREDENTIALS':
            setApiError({
              code: err.errorCode,
              message: 'Email o contraseña incorrectos, o la cuenta no tiene membresías activas.',
            });
            break;
          case 'EMAIL_NOT_VERIFIED':
            setApiError({
              code: err.errorCode,
              message: 'Tu correo aún no está verificado. Confírmalo antes de ingresar.',
            });
            break;
          case 'TENANT_SUSPENDED':
            setApiError({
              code: err.errorCode,
              message: 'La empresa (tenant) asociada está suspendida. Contacta al administrador.',
            });
            break;
          case 'ACCOUNT_LOCKED': {
            const waitStr = formatRetryMinutes(err.details);
            setApiError({
              code: err.errorCode,
              message: waitStr
                ? `Cuenta bloqueada temporalmente por intentos fallidos. Intenta en ${waitStr}.`
                : 'Cuenta bloqueada temporalmente por múltiples intentos fallidos (15 minutos).',
            });
            break;
          }
          case 'RATE_LIMITED':
            setApiError({
              code: err.errorCode,
              message: 'Demasiados intentos de inicio de sesión. Espera un momento.',
            });
            break;
          case 'VALIDATION_ERROR':
            setApiError({
              code: err.errorCode,
              message: Array.isArray(err.details) && err.details.length > 0
                ? err.details.map((d) => d.message).join('. ')
                : err.message,
            });
            break;
          default:
            setApiError({
              code: err.errorCode,
              message: err.message,
            });
        }
      } else {
        setApiError({
          code: 'UNKNOWN_ERROR',
          message: 'No pudimos iniciar sesión. Intenta nuevamente.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned) return;
    setResendingVerification(true);
    try {
      const res = await authApi.resendVerification(cleaned);
      onShowToast?.(
        res.message || 'Si la cuenta existe y no está verificada, enviamos un correo.',
        'info'
      );
    } catch (err) {
      if (err instanceof ApiError) {
        onShowToast?.(err.message, 'warning');
      } else {
        onShowToast?.('No se pudo reenviar el correo de verificación.', 'danger');
      }
    } finally {
      setResendingVerification(false);
    }
  };

  return (
    <View style={styles.formContainer} testID={testID}>
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Iniciar Sesión</Text>
        <Text style={styles.subtitle}>
          Accede al panel operativo de obras, presupuestos y despieces.
        </Text>
      </View>

      {apiError && (
        <View style={styles.errorBanner} testID="login-error-banner">
          <View style={styles.errorBannerRow}>
            <Ionicons
              name={apiError.code === 'ACCOUNT_LOCKED' ? 'lock-closed' : 'alert-circle'}
              size={18}
              color={Colors.dangerDark}
            />
            <Text style={styles.errorBannerText}>{apiError.message}</Text>
          </View>

          {apiError.code === 'EMAIL_NOT_VERIFIED' && (
            <TouchableOpacity
              onPress={handleResendVerification}
              disabled={resendingVerification}
              style={styles.resendBtn}
              accessibilityRole="button"
              accessibilityLabel="Reenviar correo de verificación"
              testID="login-resend-verification-btn"
            >
              <Ionicons name="send-outline" size={14} color={Colors.infoHover} />
              <Text style={styles.resendBtnText}>
                {resendingVerification ? 'Reenviando...' : 'Reenviar correo de verificación'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <Input
        label="Correo, documento o celular"
        required
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (emailError) setEmailError(undefined);
          if (apiError) setApiError(null);
        }}
        placeholder="correo@empresa.com, 10203040 o 3001234567"
        keyboardType="default"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        returnKeyType="next"
        leftAccessory={<Ionicons name="mail-outline" size={18} color={Colors.textMuted} />}
        error={emailError}
        testID="login-email-input"
      />

      <Input
        label="Contraseña"
        required
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (passwordError) setPasswordError(undefined);
          if (apiError) setApiError(null);
        }}
        placeholder="Ingresa tu contraseña"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={handleLogin}
        leftAccessory={<Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />}
        rightAccessory={
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            testID="login-toggle-password-btn"
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Colors.textMuted}
            />
          </TouchableOpacity>
        }
        error={passwordError}
        testID="login-password-input"
      />

      <View style={styles.forgotRow}>
        <TouchableOpacity
          onPress={onOpenForgotPassword}
          style={styles.forgotBtn}
          accessibilityRole="button"
          accessibilityLabel="Recuperar contraseña"
          testID="login-forgot-password-btn"
        >
          <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
        </TouchableOpacity>
      </View>

      <Button
        label="Ingresar al Dashboard"
        variant="primary"
        size="lg"
        loading={loading}
        onPress={handleLogin}
        icon={<Ionicons name="log-in-outline" size={20} color={Colors.textInverse} />}
        style={styles.submitBtn}
        testID="login-submit-btn"
      />

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>o</Text>
        <View style={styles.dividerLine} />
      </View>

      <Button
        label="Crear cuenta de empresa"
        variant="outline"
        size="md"
        onPress={onOpenRegister}
        icon={<Ionicons name="business-outline" size={18} color={Colors.secondary} />}
        testID="login-register-btn"
      />

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => router.push('/invitaciones/index')}
        style={styles.acceptInviteCard}
        accessibilityRole="button"
        accessibilityLabel="Aceptar una invitación con código o enlace"
        testID="login-accept-invitation-btn"
      >
        <View style={styles.acceptInviteIconBox}>
          <Ionicons name="mail-outline" size={20} color={Colors.infoHover} />
        </View>
        <Text style={styles.acceptInviteText}>
          ¿Recibiste una invitación? <Text style={styles.acceptInviteStrong}>Ingresar con código</Text>
        </Text>
        <Ionicons name="chevron-forward" size={18} color={Colors.infoHover} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    width: '100%',
  },
  headerBlock: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
    letterSpacing: -0.4,
    color: Colors.secondary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
    fontWeight: '400',
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  errorBanner: {
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  errorBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.caption,
    fontSize: 12.5,
    color: Colors.dangerDark,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  resendBtnText: {
    ...Typography.caption,
    color: Colors.infoHover,
    fontWeight: '700',
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: -Spacing.xs,
    marginBottom: Spacing.md,
  },
  forgotBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
  },
  forgotText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  submitBtn: {
    width: '100%',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  acceptInviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 60,
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.lg,
    backgroundColor: Colors.infoLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  acceptInviteIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptInviteText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  acceptInviteStrong: {
    fontWeight: '700',
    color: Colors.infoHover,
  },
});
