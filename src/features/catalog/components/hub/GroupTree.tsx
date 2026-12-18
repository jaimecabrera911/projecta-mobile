// Árbol de grupos con expandir/contraer, guías de nivel y contadores acumulados.
// Se usa como panel de filtro (selección) y como lista de administración (acciones por fila).
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { CatalogGroup, CatalogKind } from '@/lib/catalog-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { ancestorPath } from '../../catalog-hub';
import { Hub } from './hub-theme';

const INDENT = 18;

interface Props {
  groups: CatalogGroup[];
  /** Solo muestra nodos aplicables a este tipo ('all' = todos). */
  kind?: CatalogKind | 'all';
  showInactive?: boolean;
  /** Nodo resaltado; '' = ninguno. */
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Fila "Todos" al inicio (modo filtro). */
  allLabel?: string;
  /** Árbol inicial: todo abierto o solo la ruta del nodo elegido. */
  initiallyExpanded?: 'all' | 'selected';
  /** Texto de búsqueda: deja solo los nodos que coinciden (y sus ancestros), todo abierto. */
  query?: string;
  renderLabel?: (g: CatalogGroup) => React.ReactNode | null;
  renderActions?: (g: CatalogGroup) => React.ReactNode;
  renderBelow?: (g: CatalogGroup) => React.ReactNode;
  testIDPrefix?: string;
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function sortGroups(list: CatalogGroup[]) {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es'));
}

/** Estado de expandir/contraer: lo que el usuario toca manda; si no, "all" abre todo y "selected" solo la ruta elegida. */
export function useGroupTreeControls(groups: CatalogGroup[], initial: 'all' | 'selected', selectedId?: string) {
  const parents = useMemo(() => [...new Set(groups.filter((g) => g.parentId).map((g) => g.parentId as string))], [groups]);
  const [overrides, setOverrides] = useState<Map<string, boolean>>(() => new Map());

  const pathOpen = useMemo(
    () => new Set(selectedId ? ancestorPath(groups, selectedId).slice(0, -1).map((n) => n.id) : []),
    [groups, selectedId]
  );
  const expanded = useMemo(() => {
    const open = new Set<string>();
    for (const id of parents) {
      const forced = overrides.get(id);
      if (forced ?? (initial === 'all' || pathOpen.has(id))) open.add(id);
    }
    return open;
  }, [parents, overrides, initial, pathOpen]);

  const toggle = useCallback(
    (id: string) => setOverrides((prev) => new Map(prev).set(id, !expanded.has(id))),
    [expanded]
  );
  const expandAll = useCallback(() => setOverrides(new Map(parents.map((id) => [id, true]))), [parents]);
  const collapseAll = useCallback(() => setOverrides(new Map(parents.map((id) => [id, false]))), [parents]);
  return { expanded, toggle, expandAll, collapseAll, hasBranches: parents.length > 0 };
}

export function TreeControls({ onExpandAll, onCollapseAll, testIDPrefix = 'group-tree' }: { onExpandAll: () => void; onCollapseAll: () => void; testIDPrefix?: string }) {
  return (
    <View style={styles.controls}>
      <TouchableOpacity style={styles.ctrlBtn} onPress={onExpandAll} accessibilityRole="button" accessibilityLabel="Expandir todos los grupos" testID={`${testIDPrefix}-expand-all`}>
        <Ionicons name="chevron-down-circle-outline" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.ctrlBtn} onPress={onCollapseAll} accessibilityRole="button" accessibilityLabel="Contraer todos los grupos" testID={`${testIDPrefix}-collapse-all`}>
        <Ionicons name="chevron-up-circle-outline" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

export function GroupTree({
  groups,
  kind = 'all',
  showInactive = false,
  selectedId = '',
  onSelect,
  allLabel,
  controls,
  query = '',
  renderLabel,
  renderActions,
  renderBelow,
  testIDPrefix = 'group-tree',
}: Props & { controls: ReturnType<typeof useGroupTreeControls> }) {
  const { expanded, toggle } = controls;

  const normalizedQuery = normalize(query.trim());
  const visible = useMemo(() => {
    const base = groups.filter(
      (g) => (showInactive || g.isActive) && (kind === 'all' || g.kind === null || g.kind === kind)
    );
    if (!normalizedQuery) return base;
    const keep = new Set<string>();
    for (const g of base) {
      if (normalize(g.name).includes(normalizedQuery)) {
        ancestorPath(groups, g.id).forEach((n) => keep.add(n.id));
      }
    }
    return base.filter((g) => keep.has(g.id));
  }, [groups, kind, showInactive, normalizedQuery]);
  const byParent = useMemo(() => {
    const map = new Map<string | null, CatalogGroup[]>();
    for (const g of visible) {
      const list = map.get(g.parentId) ?? [];
      list.push(g);
      map.set(g.parentId, list);
    }
    for (const [k, list] of map) map.set(k, sortGroups(list));
    return map;
  }, [visible]);

  // Ítems del nodo más los de todos sus descendientes.
  const totals = useMemo(() => {
    const memo = new Map<string, number>();
    const total = (id: string): number => {
      if (memo.has(id)) return memo.get(id) as number;
      const self = groups.find((g) => g.id === id)?.itemCount ?? 0;
      const sum = (groups.filter((g) => g.parentId === id) ?? []).reduce((acc, c) => acc + total(c.id), self);
      memo.set(id, sum);
      return sum;
    };
    groups.forEach((g) => total(g.id));
    return memo;
  }, [groups]);

  const grandTotal = useMemo(
    () => groups.filter((g) => !g.parentId).reduce((acc, g) => acc + (totals.get(g.id) ?? 0), 0),
    [groups, totals]
  );

  const renderNode = (g: CatalogGroup, depth: number): React.ReactNode => {
    const kids = byParent.get(g.id) ?? [];
    const isOpen = normalizedQuery ? true : expanded.has(g.id);
    const selected = selectedId === g.id;
    const custom = renderLabel?.(g);
    return (
      <View key={g.id}>
        <View style={[styles.row, selected && styles.rowSelected, !g.isActive && { opacity: 0.55 }]} testID={`${testIDPrefix}-row-${g.id}`}>
          {selected && <View style={styles.selectedBar} />}
          {Array.from({ length: depth }).map((_, i) => (
            <View key={i} style={[styles.guide, { width: INDENT }]}>
              <View style={styles.guideLine} />
            </View>
          ))}
          {kids.length > 0 ? (
            <TouchableOpacity
              style={styles.chevron}
              onPress={() => toggle(g.id)}
              accessibilityRole="button"
              accessibilityLabel={`${isOpen ? 'Contraer' : 'Expandir'} ${g.name}`}
              accessibilityState={{ expanded: isOpen }}
              testID={`${testIDPrefix}-toggle-${g.id}`}
            >
              <Ionicons name={isOpen ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.textSecondary} />
            </TouchableOpacity>
          ) : (
            <View style={styles.chevron}><View style={styles.leafDot} /></View>
          )}
          {custom ?? (
            <TouchableOpacity
              style={styles.label}
              onPress={() => (onSelect ? onSelect(g.id) : kids.length > 0 && toggle(g.id))}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              testID={`${testIDPrefix}-select-${g.id}`}
            >
              <Ionicons
                name={kids.length === 0 ? 'pricetag-outline' : isOpen ? 'folder-open-outline' : 'folder-outline'}
                size={18}
                color={selected ? Hub.clayText : Colors.textSecondary}
              />
              <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={1}>{g.name}</Text>
              {!g.isActive && <Text style={styles.inactive}>Desactivado</Text>}
            </TouchableOpacity>
          )}
          {!custom && (
            <View style={[styles.count, selected && styles.countSelected]} testID={`${testIDPrefix}-count-${g.id}`}>
              <Text style={[styles.countText, selected && styles.countTextSelected]}>{totals.get(g.id) ?? 0}</Text>
            </View>
          )}
          {renderActions?.(g)}
        </View>
        {renderBelow?.(g)}
        {isOpen && kids.map((k) => renderNode(k, depth + 1))}
      </View>
    );
  };

  const roots = byParent.get(null) ?? [];
  if (normalizedQuery && roots.length === 0) {
    return (
      <Text style={styles.noMatch} testID={`${testIDPrefix}-no-match`}>
        Ningún grupo coincide con &quot;{query.trim()}&quot;.
      </Text>
    );
  }
  return (
    <View testID={testIDPrefix}>
      {allLabel !== undefined && (
        <TouchableOpacity
          style={[styles.row, selectedId === '' && styles.rowSelected]}
          onPress={() => onSelect?.('')}
          accessibilityRole="button"
          accessibilityState={{ selected: selectedId === '' }}
          testID={`${testIDPrefix}-all`}
        >
          {selectedId === '' && <View style={styles.selectedBar} />}
          <View style={styles.chevron}><Ionicons name="apps-outline" size={18} color={selectedId === '' ? Hub.clayText : Colors.textSecondary} /></View>
          <Text style={[styles.name, { flex: 1 }, selectedId === '' && styles.nameSelected]}>{allLabel}</Text>
          <View style={[styles.count, selectedId === '' && styles.countSelected]}>
            <Text style={[styles.countText, selectedId === '' && styles.countTextSelected]}>{grandTotal}</Text>
          </View>
        </TouchableOpacity>
      )}
      {roots.map((g) => renderNode(g, 0))}
    </View>
  );
}

const styles = StyleSheet.create({
  noMatch: { ...Typography.body, color: Colors.textSecondary, padding: Spacing.lg },
  controls: { flexDirection: 'row' },
  ctrlBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingRight: Spacing.sm, borderRadius: Radii.md, position: 'relative' },
  rowSelected: { backgroundColor: Hub.clayTint },
  selectedBar: { position: 'absolute', left: 0, top: 6, bottom: 6, width: 3, borderRadius: 2, backgroundColor: Hub.clay },
  guide: { alignSelf: 'stretch', alignItems: 'center' },
  guideLine: { flex: 1, width: 1, backgroundColor: Colors.border },
  chevron: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  leafDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.borderMedium },
  label: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 44 },
  name: { ...Typography.bodyBold, color: Colors.text, flexShrink: 1 },
  nameSelected: { color: Hub.clayText },
  inactive: { ...Typography.caption, color: Colors.textMuted },
  count: { minWidth: 28, paddingHorizontal: 8, height: 22, borderRadius: Radii.full, backgroundColor: Colors.surfaceSubtle, alignItems: 'center', justifyContent: 'center', marginLeft: Spacing.sm },
  countSelected: { backgroundColor: Colors.surface },
  countText: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, fontVariant: ['tabular-nums'] },
  countTextSelected: { color: Hub.clayText },
});
