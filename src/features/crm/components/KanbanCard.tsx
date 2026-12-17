// src/components/leads/KanbanCard.tsx
// Tarjeta de prospecto CRM alineada visualmente al Kanban del Cronograma, conservando el menú de 3 puntos.
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ContextMenu from 'zeego/context-menu';
import { Badge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/budget-math';
import { type Lead } from '@/stores/lead-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface KanbanCardProps {
  lead: Lead;
  isKanbanCard?: boolean;
  isDragging?: boolean;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string, clientName: string, projectType: string, address: string) => void;
  onVisit: (leadId: string) => void;
  hasDesign?: boolean;
  onOpenDesign?: (lead: Lead) => void;
  assigneeName?: string | null;
  onAssign?: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onCreateBudget?: (lead: Lead) => void;
  onDelete?: (lead: Lead) => void;
  onOpenMenu?: (lead: Lead) => void;
  onDragStart?: (leadId: string) => void;
  onDragEnd?: () => void;
}

function getClientInitials(fullName: string): string {
  if (!fullName) return 'LD';
  const clean = fullName.replace(/^(dr|dra|ing|arq|lic|sr|sra)\.?\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fullName.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRelativeTimeLabel(dateStr?: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const diffHours = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Reciente';
  if (diffHours < 24) return 'Hoy';
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function KanbanCard({
  lead,
  isDragging = false,
  onCall,
  onWhatsApp,
  onVisit,
  hasDesign = false,
  onOpenDesign,
  assigneeName,
  onAssign,
  onEdit,
  onCreateBudget,
  onDelete,
  onOpenMenu,
  onDragStart,
  onDragEnd,
}: KanbanCardProps) {
  const photosCount = Math.max((lead.visit_photos || []).length, lead.visit_photos_count || 0);
  const initials = getClientInitials(lead.name);
  const timeLabel = getRelativeTimeLabel(lead.created_at) || 'Hoy';
  const dateLabel = lead.visit_date || (lead.created_at ? lead.created_at.split('T')[0] : 'Por agendar');

  const cardInner = (
    <View
      style={[styles.card, isDragging && styles.cardDragging]}
      testID={`lead-card-${lead.id}`}
    >
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Badge label={lead.project_type} variant="primary" size="sm" />
          <View style={styles.topRight}>
            <Text style={styles.timeText}>{timeLabel}</Text>
            <TouchableOpacity
              onPress={() => (onOpenMenu ? onOpenMenu(lead) : onEdit(lead))}
              style={styles.moreBtn}
              accessibilityRole="button"
              accessibilityLabel={`Opciones de ${lead.name}`}
              testID={`lead-options-btn-${lead.id}`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="ellipsis-vertical" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onEdit(lead)}
          onLongPress={() => onOpenMenu?.(lead)}
          delayLongPress={350}
          accessibilityRole="button"
          accessibilityLabel={`Prospecto ${lead.name}`}
          style={styles.contentTouch}
        >
          <Text style={styles.title} numberOfLines={2}>
            {lead.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {lead.address} · {dateLabel}
          </Text>
          <Text style={styles.budget}>
            {lead.estimated_budget ? formatMoney(lead.estimated_budget) : 'Por cotizar'}
          </Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <View style={styles.assignee}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.assigneeName} numberOfLines={1}>
              {lead.phone || 'Sin teléfono'}
            </Text>
          </View>
          <Text style={styles.photosText}>
            {photosCount > 0 ? `${photosCount} fotos` : hasDesign ? 'Con diseño' : ''}
          </Text>
        </View>

        {onAssign && (
          <TouchableOpacity
            onPress={() => onAssign(lead)}
            style={styles.sellerBtn}
            accessibilityRole="button"
            accessibilityLabel={
              assigneeName ? `Vendedor ${assigneeName}, cambiar` : 'Asignar vendedor'
            }
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            testID={`lead-assignee-btn-${lead.id}`}
          >
            <Ionicons
              name={assigneeName ? 'person' : 'person-add-outline'}
              size={14}
              color={assigneeName ? Colors.infoHover : Colors.textSecondary}
            />
            <Text
              style={[styles.sellerText, !assigneeName && styles.sellerTextEmpty]}
              numberOfLines={1}
            >
              {assigneeName ?? 'Asignar vendedor'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const webDraggable =
    Platform.OS === 'web'
      ? React.createElement(
          'div',
          {
            draggable: true,
            onDragStart: (e: any) => {
              e.dataTransfer?.setData('text/plain', lead.id);
              if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
              onDragStart?.(lead.id);
            },
            onDragEnd,
            style: { cursor: 'grab', userSelect: 'none', WebkitUserDrag: 'element' },
          },
          cardInner
        )
      : cardInner;

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger>{webDraggable}</ContextMenu.Trigger>
      <ContextMenu.Content>
        <ContextMenu.Item key="whatsapp" onSelect={() => onWhatsApp(lead.phone, lead.name, lead.project_type, lead.address)}>
          <ContextMenu.ItemTitle>Enviar WhatsApp</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        <ContextMenu.Item key="call" onSelect={() => onCall(lead.phone)}>
          <ContextMenu.ItemTitle>Llamar</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        <ContextMenu.Item key="visit" onSelect={() => onVisit(lead.id)}>
          <ContextMenu.ItemTitle>Visita Técnica</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        {onOpenDesign && (
          <ContextMenu.Item key="design" onSelect={() => onOpenDesign(lead)}>
            <ContextMenu.ItemTitle>{hasDesign ? 'Abrir Diseño' : 'Crear Diseño'}</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
        {onCreateBudget && (
          <ContextMenu.Item key="budget" onSelect={() => onCreateBudget(lead)}>
            <ContextMenu.ItemTitle>Crear Presupuesto</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
        {onAssign && (
          <ContextMenu.Item key="assign" onSelect={() => onAssign(lead)}>
            <ContextMenu.ItemTitle>Asignar Vendedor</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
        <ContextMenu.Item key="edit" onSelect={() => onEdit(lead)}>
          <ContextMenu.ItemTitle>Editar Prospecto</ContextMenu.ItemTitle>
        </ContextMenu.Item>
        {onDelete && (
          <ContextMenu.Item key="delete" destructive onSelect={() => onDelete(lead)}>
            <ContextMenu.ItemTitle>Descartar</ContextMenu.ItemTitle>
          </ContextMenu.Item>
        )}
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}

const styles = StyleSheet.create({
  sellerBtn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.full,
    backgroundColor: Colors.infoLight,
  },
  sellerText: { ...Typography.caption, color: Colors.infoHover, fontWeight: '700', flexShrink: 1 },
  sellerTextEmpty: { color: Colors.textSecondary, fontWeight: '600' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  cardDragging: {
    opacity: 0.72,
    borderColor: Colors.primary,
  },
  body: {
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  moreBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentTouch: {
    gap: 2,
  },
  title: {
    ...Typography.bodyBold,
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  meta: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  budget: {
    ...Typography.caption,
    color: Colors.successDark,
    fontWeight: '700',
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  assignee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flexShrink: 1,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
    backgroundColor: Colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  assigneeName: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  photosText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
});
