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
import { YStack, XStack } from 'tamagui';
import { useAuthStore } from '@/features/auth';
import { ForgotPasswordModal } from '@/components/auth/ForgotPasswordModal';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterTenantModal } from '@/components/auth/RegisterTenantModal';
import { Toast, type ToastType } from '@/components/ui/Toast';
import { Colors, Radii, Shadows, Spacing } from '@/theme/tokens';

const PLATFORM_HIGHLIGHTS = [
  {
    icon: 'calculator-outline' as const,
    title: 'Presupuestos IVA y AIU',
    desc: 'Control de costos directos, márgenes protegidos por rol y firma en pantalla.',
  },
  {
    icon: 'cut-outline' as const,
    title: 'Despiece y Enchape de Cantos',
    desc: 'Captura rápida en mm o cm con cálculo automático de metros lineales.',
  },
  {
    icon: 'camera-outline' as const,
    title: 'Bitácora y Caja Menor en Obra',
    desc: 'Soporte fotográfico obligatorio en terreno y portal transparente para el cliente.',
  },
];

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
            <YStack style={styles.desktopSidebar}>
              <XStack style={styles.brandRow}>
                <View style={styles.logoBadge}>
                  <Ionicons name="construct" size={20} color={Colors.textInverse} />
                </View>
                <View>
                  <Text style={styles.brandName}>ObraFlow</Text>
                  <Text style={styles.brandTag}>Gestión de Obras & Presupuestos</Text>
                </View>
              </XStack>

              <View style={styles.desktopHero}>
                <View style={styles.accentRule} />
                <Text style={styles.heroHeadline}>
                  Control técnico y financiero de cada obra, desde el levantamiento hasta la entrega.
                </Text>
                <Text style={styles.heroSubcopy}>
                  Ingresa con tu cuenta corporativa para acceder al tablero operativo de tu empresa.
                </Text>

                <View style={styles.highlightsList}>
                  {PLATFORM_HIGHLIGHTS.map((item) => (
                    <View key={item.title} style={styles.highlightItem}>
                      <View style={styles.highlightIconBox}>
                        <Ionicons name={item.icon} size={18} color={Colors.primary} />
                      </View>
                      <View style={styles.highlightTexts}>
                        <Text style={styles.highlightTitle}>{item.title}</Text>
                        <Text style={styles.highlightDesc}>{item.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.securityNote}>
                <Ionicons name="shield-checkmark-outline" size={16} color={Colors.successBright} />
                <Text style={styles.securityNoteText}>
                  Sesión protegida con JWT rotativo y aislamiento por tenant
                </Text>
              </View>
            </YStack>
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
  desktopSidebar: {
    width: '44%',
    minWidth: 380,
    maxWidth: 520,
    backgroundColor: Colors.secondary,
    justifyContent: 'space-between',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xxl,
    borderRightWidth: 1,
    borderRightColor: Colors.secondaryLight,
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
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
    color: Colors.textInverse,
    letterSpacing: -0.4,
  },
  brandTag: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: Colors.textLight,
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
  desktopHero: {
    gap: Spacing.md,
    marginVertical: Spacing.lg,
  },
  accentRule: {
    width: 44,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Colors.primary,
  },
  heroHeadline: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.5,
    color: Colors.textInverse,
  },
  heroSubcopy: {
    fontSize: 14,
    lineHeight: 21,
    color: '#CBD5E1',
  },
  highlightsList: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.secondaryLight,
  },
  highlightIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTexts: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  highlightDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#94A3B8',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.secondaryLight,
  },
  securityNoteText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: '#CBD5E1',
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
