// Asigna personas a la obra activa. Requiere projects.manage; quien no tenga projects.view_all solo ve sus obras.
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { platformApi, type TenantMember } from '@/features/platform/api';
import { memberAreaLabel } from '@/features/users/member-areas';
import { Colors, Spacing } from '@/theme/tokens';
import { projectTeamApi } from '../team-api';
import { costingStyles as styles } from './costing-styles';

interface Props {
  visible: boolean;
  projectId: string | null;
  projectName: string;
  onClose: () => void;
}

export function ProjectTeamModal({ visible, projectId, projectName, onClose }: Props) {
  const [members, setMembers] = useState<TenantMember[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !projectId) return;
    let alive = true;
    Promise.all([platformApi.listMembers({ limit: 100 }), projectTeamApi.get(projectId)])
      .then(([list, team]) => {
        if (!alive) return;
        setMembers(list.data.filter((m) => m.activo !== false));
        setSelected(new Set(team.items.map((t) => t.userId)));
        setError(null);
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'No se pudo cargar el equipo'))
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [visible, projectId]);

  const loading = visible && !loaded;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? members.filter((m) => m.name.toLowerCase().includes(q) || (m.email ?? '').toLowerCase().includes(q)) : members;
  }, [members, search]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    if (!projectId || saving) return;
    setSaving(true);
    try {
      await projectTeamApi.set(projectId, [...selected]);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el equipo');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard} testID="project-team-modal">
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>Equipo de obra · {projectName}</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn} testID="project-team-close-btn" accessibilityLabel="Cerrar">
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={{ color: Colors.textSecondary, marginBottom: Spacing.sm }}>
            Los usuarios sin permiso para ver todas las obras solo verán las que tengan asignadas.
          </Text>
          {error ? <Text style={{ color: Colors.danger, marginBottom: Spacing.sm }} testID="project-team-error">{error}</Text> : null}

          <Input label="Buscar persona" value={search} onChangeText={setSearch} placeholder="Nombre o correo" testID="project-team-search" />

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ margin: Spacing.lg }} />
          ) : (
            <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
              {filtered.map((m) => {
                const on = selected.has(m.userId);
                return (
                  <TouchableOpacity
                    key={m.userId}
                    onPress={() => toggle(m.userId)}
                    style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xs }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    testID={`project-team-member-${m.userId}`}
                  >
                    <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? Colors.primary : Colors.textSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: Colors.text, fontWeight: '700' }} numberOfLines={1}>{m.name}</Text>
                      <Text style={{ color: Colors.textSecondary, fontSize: 12 }} numberOfLines={1}>
                        {[memberAreaLabel(m.area), m.role.name].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
              {filtered.length === 0 ? <Text style={{ color: Colors.textSecondary, padding: Spacing.md }}>Sin resultados.</Text> : null}
            </ScrollView>
          )}

          <View style={styles.modalFooter}>
            <Button label="Cancelar" variant="outline" onPress={onClose} testID="project-team-cancel-btn" />
            <Button label={`Guardar (${selected.size})`} loading={saving} onPress={save} testID="project-team-save-btn" />
          </View>
        </View>
      </View>
    </Modal>
  );
}
