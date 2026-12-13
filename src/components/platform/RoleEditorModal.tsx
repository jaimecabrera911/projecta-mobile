import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { PermissionGroup, RoleInput, TenantRole } from '@/lib/platform-api';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

export interface RoleEditorModalProps {
  visible: boolean;
  role: TenantRole | null;
  permissions: PermissionGroup[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (input: RoleInput) => Promise<void>;
}

export function RoleEditorModal(props: RoleEditorModalProps) {
  if (!props.visible) return null;
  return <RoleEditorForm key={props.role?.id ?? 'new'} {...props} />;
}

function RoleEditorForm({ role, permissions, loading, onClose, onSubmit }: RoleEditorModalProps) {
  const [name, setName] = useState(role?.name ?? '');
  const [description, setDescription] = useState(role?.description ?? '');
  const [selected, setSelected] = useState<string[]>(role?.permissions ?? []);
  const [error, setError] = useState<string | null>(null);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const toggle = (key: string) => setSelected((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);

  const save = async () => {
    if (name.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!selected.length) {
      setError('Selecciona al menos un permiso.');
      return;
    }
    setError(null);
    try {
      await onSubmit({ name, description: description.trim() || null, permissions: selected });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el rol.');
    }
  };

  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} onPress={loading ? undefined : onClose} />
      <View style={styles.sheet} testID="role-editor-modal">
        <View style={styles.header}>
          <View style={styles.icon}><Ionicons name="shield-checkmark-outline" size={22} color={Colors.primary} /></View>
          <View style={styles.headerText}><Text style={styles.title}>{role ? 'Editar rol' : 'Nuevo rol'}</Text><Text style={styles.subtitle}>Define sus permisos para el tenant activo.</Text></View>
          <TouchableOpacity disabled={loading} onPress={onClose} style={styles.close} testID="role-editor-close"><Ionicons name="close" size={22} color={Colors.text} /></TouchableOpacity>
        </View>
        {error && <View style={styles.error}><Ionicons name="alert-circle" size={18} color={Colors.dangerDark} /><Text style={styles.errorText}>{error}</Text></View>}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Input label="Nombre" required value={name} onChangeText={setName} testID="role-editor-name" />
          <Input label="Descripción" value={description} onChangeText={setDescription} testID="role-editor-description" />
          <Text style={styles.sectionTitle}>Permisos ({selected.length})</Text>
          {permissions.filter((group) => group.scope === 'TENANT').map((group) => <View key={group.group} style={styles.group}>
            <Text style={styles.groupTitle}>{group.name}</Text><Text style={styles.groupDescription}>{group.description}</Text>
            {group.permissions.map((permission) => {
              const checked = selectedSet.has(permission.key);
              return <TouchableOpacity key={permission.key} onPress={() => toggle(permission.key)} style={[styles.permission, checked && styles.permissionChecked]} testID={`role-editor-permission-${permission.key}`} accessibilityRole="checkbox" accessibilityState={{ checked }}>
                <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? Colors.primary : Colors.textMuted} />
                <View style={styles.permissionText}><Text style={styles.permissionKey}>{permission.key}</Text><Text style={styles.permissionDescription}>{permission.description}</Text></View>
              </TouchableOpacity>;
            })}
          </View>)}
        </ScrollView>
        <View style={styles.actions}><Button label="Cancelar" variant="outline" disabled={loading} onPress={onClose} style={styles.cancel} testID="role-editor-cancel" /><Button label={role ? 'Guardar rol' : 'Crear rol'} loading={loading} onPress={() => void save()} style={styles.save} testID="role-editor-save" /></View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, backgroundColor: Colors.backdrop },
  sheet: { width: '100%', maxWidth: 620, maxHeight: '88%', borderRadius: Radii.xl, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, overflow: 'hidden', ...Shadows.modal },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  icon: { width: 44, height: 44, borderRadius: Radii.full, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight },
  headerText: { flex: 1 }, title: { ...Typography.title, color: Colors.secondary }, subtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  close: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  error: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', margin: Spacing.lg, padding: Spacing.sm, borderRadius: Radii.md, backgroundColor: Colors.dangerLight }, errorText: { ...Typography.caption, flex: 1, color: Colors.dangerDark },
  content: { padding: Spacing.lg, gap: Spacing.md }, sectionTitle: { ...Typography.bodyBold, color: Colors.secondary, marginTop: Spacing.sm }, group: { gap: Spacing.xs }, groupTitle: { ...Typography.bodyBold, color: Colors.secondary, marginTop: Spacing.sm }, groupDescription: { ...Typography.caption, color: Colors.textMuted, marginBottom: Spacing.xs },
  permission: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radii.md }, permissionChecked: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight }, permissionText: { flex: 1 }, permissionKey: { ...Typography.bodyBold, color: Colors.secondary }, permissionDescription: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border }, cancel: { flex: 1 }, save: { flex: 2 },
});
