// src/components/ui/Toast.tsx
// Notificación flotante no bloqueante para feedback táctil en obra (Operate Mode).
// Regla de proyecto: ningún toast se embebe en el flujo/scroll; siempre flota
// superpuesto en la parte superior, centrado horizontalmente.
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Text,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';

export type ToastType = 'success' | 'info' | 'warning' | 'danger';

export interface ToastProps {
  visible: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
  /**
   * Desplazamiento vertical extra desde el borde superior. Por defecto se
   * respeta el safe area del dispositivo. Poner 0 cuando el contenedor padre
   * ya aplica el safe area (por ejemplo dentro de un SafeAreaView).
   */
  topOffset?: number;
  testID?: string;
}

export function Toast({
  visible,
  message,
  type = 'success',
  duration = 2600,
  onDismiss,
  style,
  topOffset,
  testID = 'ui-toast',
}: ToastProps) {
  const insets = useSafeAreaInsets();
  const resolvedTop = topOffset ?? insets.top + Spacing.sm;
  // Stable Animated Values compatibles con React Compiler / React 19
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(-16));

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -16,
            duration: 180,
            useNativeDriver: true,
          }),
        ]).start(() => {
          onDismiss?.();
        });
      }, duration);

      return () => clearTimeout(timer);
    } else {
      opacity.setValue(0);
      translateY.setValue(-16);
    }
  }, [visible, duration, onDismiss, opacity, translateY]);

  if (!visible) return null;

  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'success':
        return 'checkmark-circle';
      case 'warning':
        return 'warning';
      case 'danger':
        return 'alert-circle';
      case 'info':
      default:
        return 'information-circle';
    }
  };

  const getColor = () => {
    switch (type) {
      case 'success':
        return Colors.successBright;
      case 'warning':
        return '#FCD34D';
      case 'danger':
        return '#FCA5A5';
      case 'info':
      default:
        return '#93C5FD';
    }
  };

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.container,
        { top: resolvedTop, opacity, transform: [{ translateY }] },
        style,
      ]}
    >
      <View style={[styles.content, type === 'danger' && styles.contentDanger]}>
        <Ionicons name={getIcon()} size={20} color={getColor()} style={styles.icon} />
        <Text style={styles.message} numberOfLines={3}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 9999,
    elevation: 24,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.secondaryLight,
    maxWidth: 520,
    width: '100%',
    ...Shadows.modal,
  },
  contentDanger: {
    borderColor: Colors.danger,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  message: {
    ...Typography.bodyBold,
    color: Colors.textInverse,
    fontSize: 13,
    flex: 1,
  },
});
