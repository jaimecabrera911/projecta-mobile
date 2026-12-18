// src/components/ui/ActionSheetMenu.tsx
// Menú de acciones tipo bottom-sheet en JS puro (sin módulos nativos): funciona en Expo Go, iOS, Android y Web.
// Reemplaza al DropdownMenu nativo (zeego, ya eliminado). Áreas táctiles >= 56 dp, zona del pulgar y safe area.
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radii, Spacing } from '@/theme/tokens';

export interface ActionSheetItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface ActionSheetMenuProps {
  /** Contenido visual del disparador (avatar, icono de tres puntos, etc.). */
  trigger: React.ReactNode;
  actions: ActionSheetItem[];
  title?: string;
  accessibilityLabel: string;
  testID: string;
}

export function ActionSheetMenu({
  trigger,
  actions,
  title,
  accessibilityLabel,
  testID,
}: ActionSheetMenuProps) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const close = () => setOpen(false);

  const handleSelect = (action: ActionSheetItem) => {
    if (action.disabled) return;
    close();
    action.onPress();
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={8}
        testID={`${testID}-trigger`}
      >
        {trigger}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={close}
        statusBarTranslucent
      >
        <View style={styles.overlay} testID={`${testID}-sheet`}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityLabel="Cerrar menú"
            testID={`${testID}-backdrop`}
          />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
            <View style={styles.handle} />
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {actions.map((action) => {
              const color = action.disabled
                ? Colors.textMuted
                : action.destructive
                  ? Colors.dangerDark
                  : Colors.text;
              return (
                <Pressable
                  key={action.key}
                  onPress={() => handleSelect(action)}
                  disabled={action.disabled}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  accessibilityState={{ disabled: !!action.disabled }}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                  testID={`${testID}-item-${action.key}`}
                >
                  <Ionicons name={action.icon} size={22} color={color} />
                  <Text style={[styles.itemLabel, { color }]}>{action.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.backdrop,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    paddingHorizontal: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 56,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.md,
  },
  itemPressed: {
    backgroundColor: Colors.surfaceSubtle,
  },
  itemLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
