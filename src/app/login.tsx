// src/app/login.tsx
// Pantalla de inicio de sesión multi-tenant de ObraFlow Mobile (Responsive Desktop / Tablet / Mobile).
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/features/auth';
import { ForgotPasswordModal } from '@/components/auth/ForgotPasswordModal';
import { LoginBrandPanel } from '@/components/auth/LoginBrandPanel';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterTenantModal } from '@/components/auth/RegisterTenantModal';
import { Toast, type ToastType } from '@/components/ui/Toast';
import { Colors, Radii, Shadows, Spacing } from '@/theme/tokens';

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const isTablet = width >= 600 && width < 960;

  const [email, setEmail] = useState('');
  const [forgotModalVisible, setForgotModalVisible] = useState(false);
  const [registerModalVisible, setRegisterModalVisible] = useState(false);

  // Aviso dejado por el store al cerrar sesión (p. ej. por inactividad) antes de montar esta pantalla.
  const [initialSessionNotice] = useState(() => useAuthStore.getState().sessionNotice);
  const clearSessionNotice = useAuthStore((s) => s.clearSessionNotice);

  const [toastVisible, setToastVisible] = useState(initialSessionNotice !== null);
  const [toastMessage, setToastMessage] = useState(initialSessionNotice ?? '');
  const [toastType, setToastType] = useState<ToastType>(
    initialSessionNotice !== null ? 'warning' : 'info'
  );

  const showToast = (msg: string, type: ToastType = 'info') => {
    setToastMessage(msg);
    setToastType(type);
    setToastVisible(true);
  };

  useEffect(() => {
    if (initialSessionNotice !== null) clearSessionNotice();
  }, [initialSessionNotice, clearSessionNotice]);

  const handleLoginSuccess = () => {
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView
      style={[
        styles.safeRoot,
        isDesktop ? styles.safeRootDark : styles.safeRootLight,
      ]}
      edges={['top', 'bottom']}
      testID="login-screen"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexRoot}
      >
        <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
          {/* Columna izquierda en Desktop / Cabecera compacta en Mobile & Tablet */}
          {isDesktop ? (
            <View style={styles.desktopPanelWrap}>
              <LoginBrandPanel />
            </View>
          ) : (
            <View style={[styles.mobileTopBar, isTablet && styles.tabletTopBar]}>
              <View style={[styles.mobileTopInner, isTablet && styles.tabletTopInner]}>
                <View style={styles.brandRow}>
                  <View style={styles.logoBadge}>
                    <Ionicons name="construct" size={18} color={Colors.textInverse} />
                  </View>
                  <View style={styles.mobileBrandTexts}>
                    <Text style={styles.brandNameCompact}>ObraFlow</Text>
                    <Text style={styles.brandTagCompact}>
                      Gestión técnica y financiera de obras
                    </Text>
                  </View>
                </View>
                <View style={styles.envBadge}>
                  <Ionicons name="shield-checkmark" size={12} color={Colors.successBright} />
                  <Text style={styles.envBadgeText}>API v1</Text>
                </View>
              </View>
            </View>
          )}

          {/* Área de formulario */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={[
              styles.formScrollContent,
              isDesktop && styles.formScrollContentDesktop,
              isTablet && styles.formScrollContentTablet,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.formCard, !isDesktop && !isTablet && styles.formCardMobile]}>
              <LoginForm
                emailValue={email}
                onEmailChange={setEmail}
                onSuccess={handleLoginSuccess}
                onOpenForgotPassword={() => setForgotModalVisible(true)}
                onOpenRegister={() => setRegisterModalVisible(true)}
                onShowToast={showToast}
                testID="login-screen-form"
              />
            </View>

            <View style={styles.footerInfo}>
              <Ionicons name="lock-closed-outline" size={13} color={Colors.textMuted} />
              <Text style={styles.footerInfoText}>
                Conexión segura con ObraFlow API (/api/v1)
              </Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      <ForgotPasswordModal
        visible={forgotModalVisible}
        initialEmail={email}
        onClose={() => setForgotModalVisible(false)}
        testID="login-forgot-password-modal"
      />

      <RegisterTenantModal
        visible={registerModalVisible}
        onClose={() => setRegisterModalVisible(false)}
        onRegistered={(registeredEmail) => {
          setEmail(registeredEmail);
          showToast('Cuenta creada. Verifica tu correo electrónico para iniciar sesión.', 'success');
        }}
        testID="login-register-tenant-modal"
      />

      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="login-toast"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  safeRootDark: {
    backgroundColor: Colors.secondary,
  },
  safeRootLight: {
    backgroundColor: Colors.secondary,
  },
  flexRoot: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  shell: {
    flex: 1,
    flexDirection: 'column',
  },
  shellDesktop: {
    flexDirection: 'row',
  },
  desktopPanelWrap: {
    width: '46%',
    minWidth: 420,
    maxWidth: 680,
  },
  mobileTopBar: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: Colors.primary,
  },
  tabletTopBar: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  mobileTopInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  tabletTopInner: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileBrandTexts: {
    flex: 1,
  },
  brandNameCompact: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
    color: Colors.textInverse,
    letterSpacing: -0.3,
  },
  brandTagCompact: {
    fontSize: 12,
    lineHeight: 16,
    color: '#CBD5E1',
  },
  envBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: '#334155',
  },
  envBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  formScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  formScrollContentTablet: {
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  formScrollContentDesktop: {
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
  formCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  formCardMobile: {
    padding: Spacing.lg,
    borderRadius: Radii.lg,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  footerInfoText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: Colors.textMuted,
  },
});
