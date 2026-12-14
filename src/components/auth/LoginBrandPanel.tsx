// src/components/auth/LoginBrandPanel.tsx
// Panel de marca de la pantalla de login en escritorio: propuesta de valor, módulos y garantías de seguridad.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '@/theme/tokens';

const HIGHLIGHTS = [
  {
    id: 'budgets',
    icon: 'calculator-outline' as const,
    title: 'Presupuestos IVA y AIU',
    desc: 'Control de costos directos, márgenes protegidos por rol y firma en pantalla.',
  },
  {
    id: 'cutting',
    icon: 'cut-outline' as const,
    title: 'Despiece y Enchape de Cantos',
    desc: 'Captura rápida en mm o cm con cálculo automático de metros lineales.',
  },
  {
    id: 'logs',
    icon: 'camera-outline' as const,
    title: 'Bitácora y Caja Menor en Obra',
    desc: 'Soporte fotográfico obligatorio en terreno y portal transparente para el cliente.',
  },
];

const TAGLINE_WORDS = ['CONSTRUYE', 'CONTROL', 'CRECIMIENTO'];

export function LoginBrandPanel() {
  return (
    <View style={styles.panel} testID="login-brand-panel">
      {/* Formas decorativas de fondo (sin imágenes externas) */}
      <View style={styles.decorSlab} pointerEvents="none" />
      <View style={styles.decorAccent} pointerEvents="none" />

      <View style={styles.content}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="construct" size={22} color={Colors.textInverse} />
          </View>
          <View>
            <Text style={styles.brandName}>
              Obra<Text style={styles.brandNameAccent}>Flow</Text>
            </Text>
            <Text style={styles.brandTag}>Gestión de Obras & Presupuestos</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowRule} />
            <Text style={styles.eyebrowText}>OBRAS MÁS EFICIENTES</Text>
          </View>

          <Text style={styles.headline}>
            Control técnico y financiero de cada obra,{'\n'}
            <Text style={styles.headlineAccent}>desde el levantamiento{'\n'}hasta la entrega.</Text>
          </Text>

          <Text style={styles.subcopy}>
            Digitaliza tus procesos, centraliza la información y toma decisiones con datos en
            tiempo real.
          </Text>
        </View>

        <View style={styles.highlights}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.id} style={styles.highlightItem} testID={`login-highlight-${item.id}`}>
              <View style={styles.highlightIconBox}>
                <Ionicons name={item.icon} size={22} color={Colors.primary} />
              </View>
              <View style={styles.highlightTexts}>
                <Text style={styles.highlightTitle}>{item.title}</Text>
                <Text style={styles.highlightDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <View style={styles.securityRow}>
            <Ionicons name="shield-checkmark-outline" size={26} color={Colors.successBright} />
            <View style={styles.securityTexts}>
              <Text style={styles.securityTitle}>Tu información segura, siempre.</Text>
              <Text style={styles.securityDesc}>
                Sesión protegida con JWT rotativo y aislamiento por tenant.
              </Text>
            </View>
          </View>

          <View style={styles.taglineBlock}>
            {TAGLINE_WORDS.map((word) => (
              <Text key={word} style={styles.taglineText}>
                {word}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Colors.secondary,
    borderRightWidth: 1,
    borderRightColor: Colors.secondaryLight,
  },
  decorSlab: {
    position: 'absolute',
    top: 0,
    right: '-12%',
    width: '46%',
    height: '120%',
    backgroundColor: Colors.secondaryLight,
    opacity: 0.55,
    transform: [{ skewX: '-8deg' }],
  },
  decorAccent: {
    position: 'absolute',
    bottom: '14%',
    right: '-18%',
    width: 260,
    height: 260,
    borderRadius: Radii.xxl,
    backgroundColor: Colors.primary,
    opacity: 0.22,
    transform: [{ rotate: '24deg' }],
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxl,
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 30,
    letterSpacing: -0.5,
    color: Colors.textInverse,
  },
  brandNameAccent: {
    color: Colors.primary,
  },
  brandTag: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textLight,
  },
  hero: {
    gap: Spacing.md,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  eyebrowRule: {
    width: 36,
    height: 3,
    borderRadius: Radii.full,
    backgroundColor: Colors.primary,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.4,
    color: Colors.primary,
  },
  headline: {
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.8,
    color: Colors.textInverse,
  },
  headlineAccent: {
    color: Colors.primary,
  },
  subcopy: {
    fontSize: 16,
    lineHeight: 24,
    color: '#CBD5E1',
    maxWidth: 480,
  },
  highlights: {
    gap: Spacing.lg,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  highlightIconBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.lg,
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTexts: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  highlightDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#94A3B8',
  },
  footer: {
    gap: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.secondaryLight,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  securityTexts: {
    flex: 1,
    gap: 2,
  },
  securityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  securityDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#94A3B8',
  },
  taglineBlock: {
    gap: 4,
    paddingTop: Spacing.sm,
  },
  taglineText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    color: Colors.textMuted,
  },
});
