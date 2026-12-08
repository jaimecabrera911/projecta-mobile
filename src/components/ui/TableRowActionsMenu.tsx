// src/components/ui/TableRowActionsMenu.tsx
// Renderiza acciones en línea si son pocas (<= maxInline) o un menú desplegable con tres puntos verticales si hay muchas.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DropdownMenu from 'zeego/dropdown-menu';
import type { SFSymbol } from 'sf-symbols-typescript';
import { Colors, Radii } from '@/theme/tokens';
import { ActionTooltip } from './ActionTooltip';

export interface TableRowAction {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iosIcon?: SFSymbol;
  destructive?: boolean;
  disabled?: boolean;
  tone?: 'default' | 'success' | 'primary' | 'danger';
  badgeCount?: number;
  onPress: () => void;
}

export interface TableRowActionsMenuProps {
  actions: TableRowAction[];
  maxInline?: number;
  accessibilityLabel?: string;
  testID?: string;
}

export function TableRowActionsMenu({
  actions,
  maxInline = 3,
  accessibilityLabel = 'Abrir menú de acciones',
  testID = 'table-row-actions',
}: TableRowActionsMenuProps) {
  if (actions.length <= maxInline) {
    return (
      <View style={styles.inlineRow} testID={testID}>
        {actions.map((action) => {
          const iconColor = action.disabled
            ? Colors.textMuted
            : action.tone === 'success'
            ? Colors.successMuted
            : action.tone === 'primary'
            ? Colors.primaryHover
            : action.destructive || action.tone === 'danger'
            ? Colors.danger
            : Colors.textSecondary;

          return (
            <ActionTooltip key={action.key} label={action.label} align="right">
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={action.onPress}
                disabled={action.disabled}
                style={[
                  styles.inlineBtn,
                  action.tone === 'success' && styles.inlineBtnSuccess,
                  action.tone === 'primary' && styles.inlineBtnPrimary,
                  (action.destructive || action.tone === 'danger') && styles.inlineBtnDanger,
                  action.disabled && styles.inlineBtnDisabled,
                ]}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                testID={`${testID}-${action.key}`}
              >
                <Ionicons name={action.icon} size={17} color={iconColor} />
                {typeof action.badgeCount === 'number' && action.badgeCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{action.badgeCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </ActionTooltip>
          );
        })}
      </View>
    );
  }

  const totalBadges = actions.reduce((sum, a) => sum + (a.badgeCount || 0), 0);

  return (
    <View style={styles.menuHost}>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          aria-label={accessibilityLabel}
          style={
            Platform.OS === 'web'
              ? {
                  backgroundColor: 'transparent',
                  borderWidth: 0,
                  padding: 0,
                  margin: 0,
                  cursor: 'pointer',
                }
              : undefined
          }
        >
          <ActionTooltip label="Más acciones" align="right">
            <View
              style={styles.triggerBtn}
              testID={`${testID}-trigger`}
            >
              <Ionicons name="ellipsis-vertical" size={18} color={Colors.textSecondary} />
              {totalBadges > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{totalBadges}</Text>
                </View>
              )}
            </View>
          </ActionTooltip>
        </DropdownMenu.Trigger>

        <DropdownMenu.Content align="end" sideOffset={6}>
          {actions.map((action) => {
            const labelText =
              typeof action.badgeCount === 'number' && action.badgeCount > 0
                ? `${action.label} (${action.badgeCount})`
                : action.label;
            const iconColor = action.disabled
              ? Colors.textMuted
              : action.destructive
              ? Colors.dangerDark
              : action.tone === 'success'
              ? Colors.successDark
              : action.tone === 'primary'
              ? Colors.primaryHover
              : Colors.textSecondary;

            return (
              <DropdownMenu.Item
                key={action.key}
                textValue={labelText}
                disabled={action.disabled}
                {...(Platform.OS !== 'web' && action.destructive ? { destructive: true } : {})}
                onSelect={() => {
                  if (!action.disabled) {
                    action.onPress();
                  }
                }}
              >
                <DropdownMenu.ItemIcon ios={{ name: action.iosIcon ?? 'ellipsis' }}>
                  <Ionicons name={action.icon} size={16} color={iconColor} />
                </DropdownMenu.ItemIcon>
                <DropdownMenu.ItemTitle
                  style={
                    Platform.OS === 'web' && action.destructive
                      ? { color: Colors.dangerDark }
                      : undefined
                  }
                >
                  {labelText}
                </DropdownMenu.ItemTitle>
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </View>
  );
}

const styles = StyleSheet.create({
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  inlineBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inlineBtnSuccess: {
    backgroundColor: Colors.successLight,
  },
  inlineBtnPrimary: {
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
  },
  inlineBtnDanger: {
    backgroundColor: Colors.dangerLight,
  },
  inlineBtnDisabled: {
    opacity: 0.4,
  },
  menuHost: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  triggerBtn: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.textInverse,
  },
});
