// src/features/auth/components/AuthLoadingView.tsx
// Pantalla de carga inicial mientras se hidrata y valida la sesión JWT en ObraFlow.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Colors, Spacing } from '@/theme/tokens';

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
      <BrandLogo variant="light" width={220} testID="auth-loading-logo" style={styles.logo} />
      <ActivityIndicator size="small" color={Colors.primary} style={styles.spinner} />
      <Text style={styles.messageText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  logo: {
    marginBottom: Spacing.xl,
  },
  spinner: {
    marginBottom: Spacing.sm,
  },
  messageText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
});
