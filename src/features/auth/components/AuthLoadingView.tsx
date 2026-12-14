// src/components/auth/AuthLoadingView.tsx
// Pantalla de carga inicial mientras se hidrata y valida la sesión JWT en ObraFlow.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '@/theme/tokens';

export interface AuthLoadingViewProps {
  message?: string;
  testID?: string;
}

export function AuthLoadingView({
  message = 'Verificando sesión...',
  testID = 'auth-loading-view',
}: AuthLoadingViewProps) {
  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.logoBox}>
        <Ionicons name="construct" size={28} color={Colors.textInverse} />
      </View>
      <Text style={styles.brandText}>ObraFlow</Text>
      <ActivityIndicator
        size="small"
        color={Colors.primary}
        style={styles.spinner}
      />
      <Text style={styles.messageText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: Radii.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  brandText: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textInverse,
    letterSpacing: -0.4,
    marginBottom: Spacing.lg,
  },
  spinner: {
    marginBottom: Spacing.sm,
  },
  messageText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textLight,
  },
});
