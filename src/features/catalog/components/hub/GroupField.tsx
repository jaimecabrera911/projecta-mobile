// Campo de categoría para el formulario de ítems: muestra la ruta elegida y despliega un árbol con
// buscador, categorías recientes y alta en línea. Escala a cientos de grupos sin filas de botones.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { catalogGroupsApi, type CatalogGroup, type CatalogKind } from '@/lib/catalog-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { ancestorPath } from '../../catalog-hub';
import { GroupTree, TreeControls, useGroupTreeControls } from './GroupTree';
import { Hub } from './hub-theme';

const MAX_LEVELS = 3;
const RECENTS_KEY = 'obraflow_catalog_recent_groups';
const RECENTS_MAX = 4;

interface Props {
  groups: CatalogGroup[];
  kind: CatalogKind;
  value: string | null;
  canCreate: boolean;
  onChange: (id: string | null) => void;
  /** Tras crear una categoría, para que la pantalla recargue su lista. */
  onCreated: (group: CatalogGroup) => void;
}

export function GroupField({ groups, kind, value, canCreate, onChange, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<string[]>([]);
  const [created, setCreated] = useState<CatalogGroup[]>([]);
  const [creating, setCreating] = useState<'root' | 'child' | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Las categorías recién creadas se ven al instante, antes de que la pantalla termine de recargar.
  const all = useMemo(() => [...groups, ...created.filter((c) => !groups.some((g) => g.id === c.id))], [groups, created]);
  const controls = useGroupTreeControls(all, 'selected', value ?? undefined);
  const path = value ? ancestorPath(all, value) : [];
  const pathLabel = path.map((g) => g.name).join(' / ');

  useEffect(() => {
    AsyncStorage.getItem(RECENTS_KEY)
      .then((raw) => raw && setRecents(JSON.parse(raw) as string[]))
      .catch(() => undefined);
  }, []);

  const remember = useCallback((id: string) => {
    setRecents((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, RECENTS_MAX);
      AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const pick = (id: string | null) => {
    onChange(id);
    if (id) remember(id);
    setOpen(false);
    setQuery('');
  };

  const recentGroups = recents
    .map((id) => all.find((g) => g.id === id))
    .filter((g): g is CatalogGroup => !!g && g.isActive && (g.kind === null || g.kind === kind));

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Escribe el nombre de la categoría.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const parent = creating === 'child' ? value : null;
      const made = await catalogGroupsApi.create({ name: trimmed, parentId: parent, kind });
      setCreated((prev) => [...prev, made]);
      onCreated(made);
      pick(made.id);
      setCreating(null);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la categoría.');
    } finally {
      setSaving(false);
    }
  };

  const canAddChild = !!value && path.length < MAX_LEVELS;

  return (
    <View style={styles.root} testID="group-field">
      <Text style={styles.label}>Categoría</Text>
      <View style={[styles.field, open && styles.fieldOpen]}>
        <TouchableOpacity
          style={styles.fieldMain}
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`Categoría: ${pathLabel || 'Sin categoría'}`}
          accessibilityState={{ expanded: open }}
          testID="group-field-trigger"
        >
          <Ionicons name="folder-outline" size={18} color={Colors.textSecondary} />
          <Text style={[styles.value, !pathLabel && styles.placeholder]} numberOfLines={1}>
            {pathLabel || 'Sin categoría'}
          </Text>
        </TouchableOpacity>
        {value && (
          <TouchableOpacity style={styles.iconBtn} onPress={() => pick(null)} accessibilityRole="button" accessibilityLabel="Quitar categoría" testID="group-field-clear">
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.iconBtn} onPress={() => setOpen((v) => !v)} accessibilityElementsHidden importantForAccessibility="no" testID="group-field-chevron">
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {open && (
        <View style={styles.panel} testID="group-field-panel">
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar categoría"
                placeholderTextColor={Colors.textMuted}
                autoFocus
                accessibilityLabel="Buscar categoría"
                testID="group-field-search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Borrar búsqueda" testID="group-field-search-clear">
                  <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            {controls.hasBranches && !query && (
              <TreeControls onExpandAll={controls.expandAll} onCollapseAll={controls.collapseAll} testIDPrefix="group-field-tree" />
            )}
          </View>

          {!query && recentGroups.length > 0 && (
            <View style={styles.recents} testID="group-field-recents">
              <Text style={styles.recentsLabel}>Recientes</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
                {recentGroups.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={styles.recentChip}
                    onPress={() => pick(g.id)}
                    accessibilityRole="button"
                    testID={`group-field-recent-${g.id}`}
                  >
                    <Text style={styles.recentText} numberOfLines={1}>
                      {ancestorPath(all, g.id).map((n) => n.name).join(' / ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <ScrollView style={styles.treeScroll} contentContainerStyle={{ padding: Spacing.sm }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {all.length === 0 && (
              <Text style={styles.empty} testID="group-field-empty">
                Aún no hay categorías. Crea la primera con el botón de abajo.
              </Text>
            )}
            <GroupTree
              groups={all}
              kind={kind}
              selectedId={value ?? ''}
              onSelect={(id) => pick(id || null)}
              allLabel={query ? undefined : 'Sin categoría'}
              query={query}
              controls={controls}
              testIDPrefix="group-field-tree"
            />
          </ScrollView>

          {canCreate && (
            <View style={styles.footer}>
              {creating ? (
                <View style={{ gap: 6 }}>
                  <Text style={styles.createHint}>
                    {creating === 'child' ? `Nueva subcategoría dentro de ${path[path.length - 1]?.name}` : 'Nueva categoría principal'}
                  </Text>
                  <View style={styles.createRow}>
                    <TextInput
                      style={styles.createInput}
                      value={name}
                      onChangeText={setName}
                      placeholder="Nombre"
                      placeholderTextColor={Colors.textMuted}
                      autoFocus
                      onSubmitEditing={() => void create()}
                      accessibilityLabel="Nombre de la nueva categoría"
                      testID="group-field-create-input"
                    />
                    <TouchableOpacity style={[styles.createBtn, saving && { opacity: 0.6 }]} onPress={() => void create()} disabled={saving} accessibilityRole="button" testID="group-field-create-save">
                      <Text style={styles.createBtnText}>Crear</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => { setCreating(null); setError(''); }} accessibilityLabel="Cancelar" testID="group-field-create-cancel">
                      <Ionicons name="close" size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  {error ? <Text style={styles.error} testID="group-field-error">{error}</Text> : null}
                </View>
              ) : (
                <View style={styles.footerBtns}>
                  <TouchableOpacity style={styles.addBtn} onPress={() => { setCreating('root'); setName(''); setError(''); }} accessibilityRole="button" testID="group-field-add-root">
                    <Ionicons name="add" size={18} color={Hub.clayText} />
                    <Text style={styles.addText}>Nueva categoría</Text>
                  </TouchableOpacity>
                  {canAddChild && (
                    <TouchableOpacity style={styles.addBtn} onPress={() => { setCreating('child'); setName(''); setError(''); }} accessibilityRole="button" testID="group-field-add-child">
                      <Ionicons name="return-down-forward-outline" size={18} color={Hub.clayText} />
                      <Text style={styles.addText} numberOfLines={1}>Subcategoría en {path[path.length - 1]?.name}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  label: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface },
  fieldOpen: { borderColor: Hub.clay },
  fieldMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md },
  value: { ...Typography.body, color: Colors.text, flexShrink: 1 },
  placeholder: { color: Colors.textMuted },
  iconBtn: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, overflow: 'hidden' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, padding: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.background },
  searchInput: { flex: 1, minHeight: 44, ...Typography.body, color: Colors.text },
  recents: { gap: 6, padding: Spacing.sm, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  recentsLabel: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary },
  recentChip: { minHeight: 44, maxWidth: 240, justifyContent: 'center', paddingHorizontal: Spacing.md, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface },
  recentText: { ...Typography.bodyBold, fontSize: 13, color: Colors.textSecondary },
  treeScroll: { maxHeight: 280 },
  empty: { ...Typography.caption, color: Colors.textMuted, padding: Spacing.md },
  footer: { padding: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  footerBtns: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderStyle: 'dashed', borderColor: Hub.clay, flexShrink: 1 },
  addText: { ...Typography.bodyBold, color: Hub.clayText, flexShrink: 1 },
  createHint: { ...Typography.caption, color: Colors.textSecondary },
  createRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  createInput: { flex: 1, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, color: Colors.text, ...Typography.body },
  createBtn: { minHeight: 48, paddingHorizontal: Spacing.lg, borderRadius: Radii.md, backgroundColor: Hub.clay, alignItems: 'center', justifyContent: 'center' },
  createBtnText: { ...Typography.bodyBold, color: Colors.textInverse },
  error: { ...Typography.caption, color: Colors.dangerDark },
});
