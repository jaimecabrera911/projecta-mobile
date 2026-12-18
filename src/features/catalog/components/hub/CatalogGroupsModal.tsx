// Administración de categorías (grupos): árbol expandible con búsqueda, renombrar, subgrupos, activar y eliminar.
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ResponsiveModalSurface } from '@/components/ui/ResponsiveModalSurface';
import { catalogGroupsApi, type CatalogGroup } from '@/lib/catalog-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { GroupTree, TreeControls, useGroupTreeControls } from './GroupTree';
import { Hub } from './hub-theme';

interface Props {
  visible: boolean;
  groups: CatalogGroup[];
  onClose: () => void;
  /** Tras cualquier cambio, para recargar grupos e ítems. */
  onChanged: () => void;
}

const KIND_LABEL = { insumo: 'Insumos', acabado: 'Acabados' } as const;
const MAX_LEVELS = 3;

function depthOf(groups: CatalogGroup[], g: CatalogGroup): number {
  let d = 1;
  let cur: CatalogGroup | undefined = g;
  while (cur?.parentId && d < 10) {
    cur = groups.find((x) => x.id === cur?.parentId);
    d++;
  }
  return d;
}

function Body({ groups, onClose, onChanged }: Omit<Props, 'visible'>) {
  const controls = useGroupTreeControls(groups, 'all');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | 'root' | null>(null);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');

  const run = async (action: () => Promise<unknown>, expandId?: string) => {
    setMessage('');
    try {
      await action();
      if (expandId && !controls.expanded.has(expandId)) controls.toggle(expandId);
      setEditingId(null);
      setAddingTo(null);
      setText('');
      onChanged();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudo completar la acción.');
    }
  };

  const rename = (g: CatalogGroup) => text.trim() && void run(() => catalogGroupsApi.update(g.id, { name: text.trim() }));
  const create = (parent: CatalogGroup | null) =>
    text.trim() &&
    void run(
      () => catalogGroupsApi.create({ name: text.trim(), parentId: parent?.id ?? null, kind: parent?.kind ?? null }),
      parent?.id
    );

  return (
    <>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Categorías del catálogo</Text>
          <Text style={styles.sub}>Se reutilizan al registrar insumos y acabados. Hasta {MAX_LEVELS} niveles.</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.close} accessibilityLabel="Cerrar" testID="groups-modal-close">
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar categoría"
            placeholderTextColor={Colors.textMuted}
            accessibilityLabel="Buscar categoría"
            testID="groups-modal-search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} accessibilityLabel="Borrar búsqueda" testID="groups-modal-search-clear">
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        {controls.hasBranches && !query && (
          <TreeControls onExpandAll={controls.expandAll} onCollapseAll={controls.collapseAll} testIDPrefix="groups-modal-tree" />
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: Spacing.sm }} keyboardShouldPersistTaps="handled">
        {groups.length === 0 && addingTo !== 'root' && (
          <Text style={styles.empty} testID="groups-empty">
            Aún no hay categorías. Crea la primera, por ejemplo Tableros o Herrajes.
          </Text>
        )}
        <GroupTree
          groups={groups}
          showInactive
          query={query}
          controls={controls}
          testIDPrefix="groups-modal-tree"
          renderLabel={(g) =>
            editingId === g.id ? (
              <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                autoFocus
                onSubmitEditing={() => rename(g)}
                accessibilityLabel={`Nuevo nombre para ${g.name}`}
                testID={`group-rename-input-${g.id}`}
              />
            ) : (
              <View style={styles.labelBox}>
                <Text style={styles.name} numberOfLines={1}>{g.name}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {g.kind ? KIND_LABEL[g.kind] : 'Insumos y acabados'} · {g.itemCount} {g.itemCount === 1 ? 'ítem' : 'ítems'}
                  {g.isActive ? '' : ' · Desactivado'}
                </Text>
              </View>
            )
          }
          renderActions={(g) => (
            <View style={styles.actions}>
              {editingId === g.id ? (
                <IconBtn icon="checkmark" label="Guardar nombre" id={`group-rename-save-${g.id}`} onPress={() => rename(g)} />
              ) : (
                <IconBtn icon="create-outline" label={`Renombrar ${g.name}`} id={`group-rename-${g.id}`} onPress={() => { setEditingId(g.id); setAddingTo(null); setText(g.name); }} />
              )}
              {depthOf(groups, g) < MAX_LEVELS && (
                <IconBtn icon="add-circle-outline" label={`Agregar subcategoría a ${g.name}`} id={`group-add-${g.id}`} onPress={() => { setAddingTo(g.id); setEditingId(null); setText(''); }} />
              )}
              <IconBtn
                icon={g.isActive ? 'eye-off-outline' : 'eye-outline'}
                label={g.isActive ? `Desactivar ${g.name}` : `Activar ${g.name}`}
                id={`group-toggle-${g.id}`}
                onPress={() => void run(() => catalogGroupsApi.update(g.id, { name: g.name, isActive: !g.isActive }))}
              />
              <IconBtn icon="trash-outline" danger label={`Eliminar ${g.name}`} id={`group-delete-${g.id}`} onPress={() => void run(() => catalogGroupsApi.remove(g.id))} />
            </View>
          )}
          renderBelow={(g) =>
            addingTo === g.id ? (
              <AddRow placeholder="Nombre de la subcategoría" text={text} setText={setText} onSubmit={() => create(g)} testID={`group-add-input-${g.id}`} />
            ) : null
          }
        />
        {addingTo === 'root' && (
          <AddRow placeholder="Nombre de la categoría" text={text} setText={setText} onSubmit={() => create(null)} testID="group-add-input-root" />
        )}
      </ScrollView>

      {message ? <Text style={styles.error} testID="groups-error">{message}</Text> : null}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.newBtn} onPress={() => { setAddingTo('root'); setEditingId(null); setText(''); setQuery(''); }} accessibilityRole="button" testID="group-add-root">
          <Ionicons name="add" size={20} color={Colors.textInverse} />
          <Text style={styles.newText}>Nueva categoría</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

export function CatalogGroupsModal({ visible, groups, onClose, onChanged }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSurface>
        {/* Al cerrar se desmonta, para que la próxima vez arranque sin búsqueda ni edición pendiente. */}
        {visible && <Body groups={groups} onClose={onClose} onChanged={onChanged} />}
      </ResponsiveModalSurface>
    </Modal>
  );
}

function IconBtn({ icon, label, id, onPress, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; id: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={styles.iconBtn} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={id}>
      <Ionicons name={icon} size={20} color={danger ? Colors.dangerDark : Colors.text} />
    </TouchableOpacity>
  );
}

function AddRow({ placeholder, text, setText, onSubmit, testID }: { placeholder: string; text: string; setText: (v: string) => void; onSubmit: () => void; testID: string }) {
  return (
    <View style={styles.addRow}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        autoFocus
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        onSubmitEditing={onSubmit}
        accessibilityLabel={placeholder}
        testID={testID}
      />
      <TouchableOpacity style={styles.saveBtn} onPress={onSubmit} accessibilityRole="button" testID={`${testID}-save`}>
        <Text style={styles.saveText}>Crear</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title: { ...Typography.headline, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, padding: Spacing.sm, paddingHorizontal: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.background },
  searchInput: { flex: 1, minHeight: 44, ...Typography.body, color: Colors.text },
  labelBox: { flex: 1, gap: 1 },
  name: { ...Typography.bodyBold, color: Colors.text },
  meta: { ...Typography.caption, color: Colors.textMuted },
  actions: { flexDirection: 'row' },
  iconBtn: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingLeft: 56, paddingRight: Spacing.sm, paddingVertical: Spacing.xs },
  input: { flex: 1, minHeight: 48, paddingHorizontal: Spacing.md, borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.borderMedium, color: Colors.text, ...Typography.body },
  saveBtn: { minHeight: 48, paddingHorizontal: Spacing.lg, borderRadius: Radii.md, backgroundColor: Hub.clay, alignItems: 'center', justifyContent: 'center' },
  saveText: { ...Typography.bodyBold, color: Colors.textInverse },
  empty: { ...Typography.body, color: Colors.textSecondary, padding: Spacing.xl, textAlign: 'center' },
  error: { ...Typography.caption, color: Colors.dangerDark, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  footer: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border },
  newBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderRadius: Radii.md, backgroundColor: Hub.clay },
  newText: { ...Typography.bodyBold, color: Colors.textInverse },
});
