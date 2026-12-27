// Editor por módulo: nivel de acceso y, al desplegar, el permiso detallado.
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { levelOf, moduleKeys, ROLE_MODULES, withLevel, type AccessLevel, type RoleModule } from '@/features/platform/role-modules';
import type { PermissionGroup } from '@/lib/platform-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface Props {
  groups: PermissionGroup[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export function RoleModulePermissions({ groups, selected, onChange }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const set = new Set(selected);
  const all = groups.filter((g) => g.scope === 'TENANT').flatMap((g) => g.permissions);
  const mapped = new Set(ROLE_MODULES.flatMap(moduleKeys));
  const rest = all.filter((p) => !mapped.has(p.key));
  const modules: RoleModule[] = rest.length
    ? [...ROLE_MODULES, { id: 'other', name: 'Otros permisos', view: [], manage: [], extra: rest.map((p) => p.key) }]
    : ROLE_MODULES;

  return (
    <View style={styles.list}>
      {modules.map((m) => {
        const permissions = all.filter((p) => moduleKeys(m).includes(p.key));
        if (!permissions.length) return null;
        const level = levelOf(m, set);
        const expanded = open === m.id;
        const levels: { value: AccessLevel; label: string }[] = [
          { value: 'none', label: 'Sin acceso' },
          { value: 'view', label: m.labels?.view ?? 'Ver' },
          { value: 'manage', label: m.labels?.manage ?? 'Gestionar' },
        ];
        return (
          <View key={m.id} style={styles.module} testID={`role-module-${m.id}`}>
            <TouchableOpacity
              style={styles.head}
              onPress={() => setOpen(expanded ? null : m.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              testID={`role-module-toggle-${m.id}`}
            >
              <Text style={styles.name}>{m.name}</Text>
              <Text style={styles.hint}>{level === 'custom' ? 'Personalizado · ' : ''}Detalle</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textMuted} />
            </TouchableOpacity>
            {m.view.length > 0 && (
              <View style={styles.levels}>
                {levels.map((option) => {
                  const active = level === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.level, active && styles.levelActive]}
                      onPress={() => onChange(withLevel(m, option.value, selected))}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      testID={`role-module-${m.id}-${option.value}`}
                    >
                      <Text style={[styles.levelText, active && styles.levelTextActive]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            {expanded &&
              permissions.map((p) => {
                const checked = set.has(p.key);
                return (
                  <TouchableOpacity
                    key={p.key}
                    style={styles.permission}
                    onPress={() => onChange(checked ? selected.filter((k) => k !== p.key) : [...selected, p.key])}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    testID={`role-editor-permission-${p.key}`}
                  >
                    <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? Colors.primary : Colors.textMuted} />
                    <Text style={styles.description}>{p.description}</Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.sm },
  module: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md, padding: Spacing.sm, gap: Spacing.xs },
  head: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { ...Typography.bodyBold, color: Colors.secondary, flex: 1 },
  hint: { ...Typography.caption, color: Colors.textMuted },
  levels: { flexDirection: 'row', gap: Spacing.xs },
  level: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md },
  levelActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  levelText: { ...Typography.caption, color: Colors.textSecondary },
  levelTextActive: { color: Colors.primaryHover, fontWeight: '700' },
  permission: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  description: { ...Typography.caption, color: Colors.text, flex: 1 },
});
