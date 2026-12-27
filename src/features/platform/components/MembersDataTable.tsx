// Usuarios de la empresa en tabla, con agrupación por rol, área o estado.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { SelectChip } from '@/components/ui/SelectChip';
import { TableRowActionsMenu } from '@/components/ui/TableRowActionsMenu';
import { MEMBER_AREA_LABELS } from '@/features/users/member-areas';
import type { TenantMember } from '@/lib/platform-api';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

type GroupBy = 'none' | 'role' | 'area' | 'status';

const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: 'none', label: 'Sin agrupar' },
  { value: 'role', label: 'Rol' },
  { value: 'area', label: 'Área' },
  { value: 'status', label: 'Estado' },
];

const areaLabel = (m: TenantMember) => (m.area ? MEMBER_AREA_LABELS[m.area] : 'Sin área');
const statusLabel = (m: TenantMember) => (m.activo === false ? 'Inactivo' : 'Activo');
const groupKey = (m: TenantMember, by: GroupBy) => (by === 'role' ? m.role.name : by === 'area' ? areaLabel(m) : statusLabel(m));

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0] ?? 'US').slice(0, 2)).toUpperCase();
};

interface Props {
  members: TenantMember[];
  currentUserId?: string;
  canView: boolean;
  canEdit: boolean;
  canChangeRole: boolean;
  canRemove: boolean;
  onOpen: (member: TenantMember) => void;
  onToggleStatus: (member: TenantMember) => void;
  onChangeRole: (member: TenantMember) => void;
  onRemove: (member: TenantMember) => void;
}

export function MembersDataTable(props: Props) {
  const { members } = props;
  const [groupBy, setGroupBy] = useState<GroupBy>('none');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const totalPages = Math.max(1, Math.ceil(members.length / limit));
  const safePage = Math.min(page, totalPages);

  const groups =
    groupBy === 'none'
      ? []
      : [...new Set(members.map((m) => groupKey(m, groupBy)))]
          .sort((a, b) => a.localeCompare(b, 'es'))
          .map((key) => ({ key, items: members.filter((m) => groupKey(m, groupBy) === key) }));

  const row = (member: TenantMember) => {
    const isOwner = member.role.name.toLowerCase() === 'owner';
    const isMe = member.userId === props.currentUserId;
    const inactive = member.activo === false;
    const document = [member.tipoDocumento, member.numeroDocumento].filter(Boolean).join(' ');
    const actions = [
      ...(props.canView
        ? [{ key: 'open', label: props.canEdit ? 'Ver o editar' : 'Ver', icon: props.canEdit ? ('create-outline' as const) : ('eye-outline' as const), onPress: () => props.onOpen(member) }]
        : []),
      ...(!isOwner && !isMe && props.canChangeRole
        ? [{ key: 'role', label: 'Cambiar rol', icon: 'shield-outline' as const, onPress: () => props.onChangeRole(member) }]
        : []),
      ...(!isOwner && !isMe && props.canEdit
        ? [{ key: 'status', label: inactive ? 'Reactivar' : 'Desactivar', icon: inactive ? ('play-circle-outline' as const) : ('pause-circle-outline' as const), onPress: () => props.onToggleStatus(member) }]
        : []),
      ...(!isOwner && props.canRemove
        ? [{ key: 'remove', label: 'Eliminar', icon: 'trash-outline' as const, destructive: true, onPress: () => props.onRemove(member) }]
        : []),
    ];
    return (
      <View key={member.userId} style={styles.row} testID={`member-row-${member.userId}`}>
        <TouchableOpacity
          style={[styles.cell, styles.colUser, styles.userCell]}
          disabled={!props.canView}
          onPress={() => props.onOpen(member)}
          accessibilityLabel={`Abrir usuario ${member.name}`}
          testID={`member-row-open-${member.userId}`}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(member.name)}</Text>
          </View>
          <View style={styles.userText}>
            <Text style={styles.name} numberOfLines={1}>
              {member.name}
              {isMe ? ' (tú)' : ''}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>{member.email || 'Sin correo'}</Text>
          </View>
        </TouchableOpacity>
        <View style={[styles.cell, styles.colDoc]}>
          <Text style={styles.text} numberOfLines={1}>{document || '—'}</Text>
          {member.telefono ? <Text style={styles.sub}>{member.telefono}</Text> : null}
        </View>
        <View style={[styles.cell, styles.colRole]}>
          <Badge label={member.role.name} variant={isOwner ? 'primary' : 'secondary'} size="sm" />
        </View>
        <View style={[styles.cell, styles.colArea]}>
          <Text style={styles.text}>{areaLabel(member)}</Text>
        </View>
        <View style={[styles.cell, styles.colStatus]}>
          <Badge label={statusLabel(member)} variant={inactive ? 'danger' : 'success'} size="sm" />
        </View>
        <View style={[styles.cell, styles.colDate]}>
          <Text style={styles.sub}>
            {new Date(member.joinedAt).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' })}
          </Text>
        </View>
        <View style={[styles.cell, styles.colActions]}>
          {actions.length > 0 && (
            <TableRowActionsMenu actions={actions} accessibilityLabel={`Acciones para ${member.name}`} testID={`member-row-actions-${member.userId}`} />
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.wrap} testID="members-datatable">
      <View style={styles.toolbar}>
        <Text style={styles.sub}>Agrupar por</Text>
        <SelectChip
          testID="members-group-by"
          options={GROUP_OPTIONS}
          selectedValue={groupBy}
          onSelect={(value) => {
            setGroupBy(value as GroupBy);
            setCollapsed({});
          }}
        />
      </View>
      <ScrollView horizontal contentContainerStyle={styles.scroll}>
        <View style={styles.table}>
          <View style={styles.headerRow}>
            {(
              [
                ['Usuario', styles.colUser],
                ['Documento / Celular', styles.colDoc],
                ['Rol', styles.colRole],
                ['Área', styles.colArea],
                ['Estado', styles.colStatus],
                ['Desde', styles.colDate],
                ['Acciones', styles.colActions],
              ] as const
            ).map(([label, column]) => (
              <View key={label} style={[styles.cell, column]}>
                <Text style={styles.header}>{label}</Text>
              </View>
            ))}
          </View>
          {groupBy === 'none'
            ? members.slice((safePage - 1) * limit, safePage * limit).map(row)
            : groups.map((group) => {
                const open = !collapsed[group.key];
                return (
                  <View key={group.key}>
                    <TouchableOpacity
                      style={styles.group}
                      onPress={() => setCollapsed((c) => ({ ...c, [group.key]: open }))}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: open }}
                      testID={`members-group-${group.key}`}
                    >
                      <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.text} />
                      <Text style={[styles.name, { textTransform: 'capitalize' }]}>{group.key}</Text>
                      <Text style={styles.sub}>{group.items.length}</Text>
                    </TouchableOpacity>
                    {open && group.items.map(row)}
                  </View>
                );
              })}
        </View>
      </ScrollView>
      {groupBy === 'none' && (
        <DataTablePaginationFooter
          page={safePage}
          limit={limit}
          total={members.length}
          totalPages={totalPages}
          itemLabelSingular="usuario"
          itemLabelPlural="usuarios"
          testIDPrefix="members"
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: Colors.surface, borderRadius: Radii.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm },
  scroll: { flexGrow: 1 },
  table: { width: '100%', minWidth: 900 },
  headerRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: Spacing.sm, backgroundColor: Colors.surfaceSubtle },
  header: { ...Typography.caption, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase' },
  group: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  cell: { paddingHorizontal: Spacing.xs, justifyContent: 'center', alignItems: 'flex-start' },
  colUser: { flex: 2.2 },
  colDoc: { flex: 1.3 },
  colRole: { flex: 1.1 },
  colArea: { flex: 0.9 },
  colStatus: { flex: 0.7 },
  colDate: { flex: 0.9 },
  colActions: { flex: 0.6, minWidth: 70 },
  userCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48 },
  userText: { flex: 1, minWidth: 0 },
  avatar: { width: 36, height: 36, borderRadius: Radii.full, backgroundColor: Colors.secondary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...Typography.caption, fontWeight: '800', color: Colors.textInverse },
  name: { ...Typography.bodyBold, color: Colors.text },
  text: { ...Typography.caption, color: Colors.text },
  sub: { ...Typography.caption, color: Colors.textSecondary },
});
