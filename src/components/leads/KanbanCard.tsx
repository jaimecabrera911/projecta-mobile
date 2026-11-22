// src/components/leads/KanbanCard.tsx
// Tarjeta de prospecto con Drag & Drop nativo 100% fluido, Zeego ContextMenu y edición rápida (HU-02 & HU-03).
// Ergonomía de campo móvil: sin botones redundantes de texto, editable en un toque y con menú de opciones en pulsación prolongada.
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';
import {
  type Lead,
  LEAD_ORIGIN_CONFIG,
} from '@/stores/lead-store';
import { formatMoney } from '@/lib/budget-math';
import * as ContextMenu from 'zeego/context-menu';

export interface KanbanCardProps {
  lead: Lead;
  isKanbanCard?: boolean;
  isDragging?: boolean;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string, clientName: string, projectType: string, address: string) => void;
  onVisit: (leadId: string) => void;
  onEdit: (lead: Lead) => void;
  onCreateBudget?: (lead: Lead) => void;
  onDelete?: (lead: Lead) => void;
  onOpenMenu?: (lead: Lead) => void;
  onDragStart?: (leadId: string) => void;
  onDragEnd?: () => void;
}

/**
 * Genera iniciales limpias a partir del nombre del cliente.
 */
function getClientInitials(fullName: string): string {
  if (!fullName) return 'LD';
  const clean = fullName.replace(/^(dr|dra|ing|arq|lic|sr|sra)\.?\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fullName.slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Formatea la antigüedad del prospecto de forma concisa.
 */
function getRelativeTimeLabel(dateStr?: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;

  const now = new Date();
  const diffHours = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60));

  if (diffHours < 1) return 'Reciente';
  if (diffHours < 24) return 'Hoy';
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function KanbanCard({
  lead,
  isKanbanCard = false,
  isDragging = false,
  onCall,
  onWhatsApp,
  onVisit,
  onEdit,
  onCreateBudget,
  onDelete,
  onOpenMenu,
  onDragStart,
  onDragEnd,
}: KanbanCardProps) {
  const originConfig = LEAD_ORIGIN_CONFIG[lead.origin || 'manual'];
  const photos = lead.visit_photos || [];
  const photosCount = photos.length;
  const initials = getClientInitials(lead.name);
  const timeLabel = getRelativeTimeLabel(lead.created_at);

  const cardInner = (
    <View
      style={[
        styles.cardContainer,
        isKanbanCard && styles.kanbanContainer,
        isDragging && styles.cardContainerDragging,
      ]}
      testID={`lead-card-${lead.id}`}
    >
      {/* 1. Fila Superior: Tipo de Proyecto + Origen + Tiempo + Handle de Arrastre */}
      <View style={styles.topMetaRow}>
        <View style={styles.badgesCluster}>
          {/* Badge Tipo de Proyecto */}
          <View style={styles.projectTypeTag}>
            <Text style={styles.projectTypeTagText}>{lead.project_type}</Text>
          </View>

          {/* Badge Origen del Lead */}
          <View style={[styles.originTag, { backgroundColor: originConfig.bg }]}>
            <Ionicons name={originConfig.icon} size={11} color={originConfig.color} />
            <Text style={[styles.originTagText, { color: originConfig.color }]}>
              {originConfig.label}
            </Text>
          </View>
        </View>

        {/* Lado derecho: Antigüedad + Grip Visual de Arrastre */}
        <View style={styles.topRightAffordance}>
          {timeLabel ? (
            <Text style={styles.timeLabelText}>{timeLabel}</Text>
          ) : null}
          <View style={styles.dragGripIcon} accessibilityLabel="Arrastrable">
            <Ionicons name="reorder-two-outline" size={16} color={Colors.textMuted} />
          </View>
        </View>
      </View>

      {/* 2. Cuerpo de la Tarjeta (Al tocar abre edición rápida, al mantener presionado abre opciones) */}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() => onEdit(lead)}
        onLongPress={() => onOpenMenu?.(lead)}
        delayLongPress={350}
        style={styles.cardBody}
        accessibilityRole="button"
        accessibilityLabel={`Prospecto ${lead.name}. Toca para editar o mantén presionado para opciones.`}
      >
        {/* Identidad del Cliente: Avatar + Nombre */}
        <View style={styles.clientIdentityRow}>
          <View style={styles.clientAvatar}>
            <Text style={styles.clientAvatarText}>{initials}</Text>
          </View>
          <View style={styles.clientInfoBlock}>
            <View style={styles.clientNameTouchable}>
              <Text style={styles.clientName} numberOfLines={1}>
                {lead.name}
              </Text>
              <Ionicons name="pencil" size={11} color={Colors.textLight} style={styles.inlineEditIcon} />
            </View>

            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={12} color={Colors.textMuted} style={styles.addressIcon} />
              <Text style={styles.addressText} numberOfLines={1}>
                {lead.address}
              </Text>
            </View>
          </View>
        </View>

        {/* Bloque Financiero: Presupuesto Estimado */}
        <View style={styles.financialSection}>
          {lead.estimated_budget ? (
            <View style={styles.budgetPill}>
              <Ionicons name="cash-outline" size={13} color={Colors.successDark} />
              <Text style={styles.budgetPillValue}>
                {formatMoney(lead.estimated_budget)}
              </Text>
            </View>
          ) : (
            <View style={styles.budgetPendingPill}>
              <Text style={styles.budgetPendingText}>Por cotizar</Text>
            </View>
          )}

          {lead.visit_date ? (
            <View style={styles.visitScheduledBadge}>
              <Ionicons name="calendar-outline" size={11} color={Colors.warningDark} />
              <Text style={styles.visitScheduledText} numberOfLines={1}>
                {lead.visit_date}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Soporte Fotográfico (si existe) */}
        {photosCount > 0 && (
          <View style={styles.galleryPreviewStrip}>
            {photos[0]?.url ? (
              <Image source={{ uri: photos[0].url }} style={styles.galleryThumbnail} />
            ) : null}
            <Ionicons name="camera" size={12} color={Colors.info} />
            <Text style={styles.galleryMetaText}>
              {photosCount} {photosCount === 1 ? 'foto adjunta' : 'fotos adjuntas'}
            </Text>
            <Ionicons name="chevron-forward" size={11} color={Colors.info} />
          </View>
        )}

        {/* Notas / Alcance breve */}
        {lead.notes ? (
          <Text style={styles.notesExcerpt} numberOfLines={2}>
            {lead.notes}
          </Text>
        ) : null}
      </TouchableOpacity>

      {/* 3. Barra de Acciones Limpia (Solo Iconos, Con Editar, Eliminar y Menú) */}
      <View style={styles.actionToolbar}>
        {/* Contacto Directo */}
        <View style={styles.contactIconGroup}>
          {/* WhatsApp */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onWhatsApp(lead.phone, lead.name, lead.project_type, lead.address)}
            style={[styles.actionIconBtn, styles.whatsappIconBtn]}
            accessibilityRole="button"
            accessibilityLabel={`Enviar WhatsApp a ${lead.name}`}
            testID={`lead-whatsapp-btn-${lead.id}`}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="logo-whatsapp" size={17} color="#059669" />
          </TouchableOpacity>

          {/* Llamar */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onCall(lead.phone)}
            style={[styles.actionIconBtn, styles.callIconBtn]}
            accessibilityRole="button"
            accessibilityLabel={`Llamar por teléfono a ${lead.name}`}
            testID={`lead-call-btn-${lead.id}`}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="call-outline" size={16} color="#0284C7" />
          </TouchableOpacity>

          {/* Visita Técnica / Fotos */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onVisit(lead.id)}
            style={[styles.actionIconBtn, styles.visitIconBtn]}
            accessibilityRole="button"
            accessibilityLabel={`Ver o registrar visita técnica para ${lead.name}`}
            testID={`lead-visit-btn-${lead.id}`}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="camera-outline" size={17} color={Colors.primary} />
            {photosCount > 0 && (
              <View style={styles.visitBadgeDot}>
                <Text style={styles.visitBadgeDotText}>{photosCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Crear Presupuesto (HU-06) */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onCreateBudget?.(lead)}
            style={[styles.actionIconBtn, styles.budgetIconBtn]}
            accessibilityRole="button"
            accessibilityLabel={`Crear presupuesto para ${lead.name}`}
            testID={`lead-budget-btn-${lead.id}`}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="calculator-outline" size={16} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Grupo Secundario: Editar, Eliminar y Menú de Opciones */}
        <View style={styles.secondaryIconGroup}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onEdit(lead)}
            style={[styles.actionIconBtn, styles.editIconBtn]}
            accessibilityRole="button"
            accessibilityLabel={`Editar datos del lead ${lead.name}`}
            testID={`lead-edit-btn-${lead.id}`}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons name="create-outline" size={16} color={Colors.secondary} />
          </TouchableOpacity>

          {onDelete && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onDelete(lead)}
              style={[styles.actionIconBtn, styles.deleteIconBtn]}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar prospecto ${lead.name}`}
              testID={`lead-delete-btn-${lead.id}`}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            </TouchableOpacity>
          )}

          {onOpenMenu && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onOpenMenu(lead)}
              style={[styles.actionIconBtn, styles.moreIconBtn]}
              accessibilityRole="button"
              accessibilityLabel="Más opciones del prospecto"
              testID={`lead-options-btn-${lead.id}`}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="ellipsis-vertical" size={16} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  const wrappedWithContextMenu = (
    <ContextMenu.Root key={lead.id}>
      <ContextMenu.Trigger>
        {cardInner}
      </ContextMenu.Trigger>
      <ContextMenu.Content>
        <ContextMenu.Item
          key="edit"
          onSelect={() => onEdit(lead)}
        >
          <ContextMenu.ItemTitle>Editar Prospecto</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'pencil' }} />
        </ContextMenu.Item>
        <ContextMenu.Item
          key="whatsapp"
          onSelect={() => onWhatsApp(lead.phone, lead.name, lead.project_type, lead.address)}
        >
          <ContextMenu.ItemTitle>Enviar WhatsApp</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'message' }} />
        </ContextMenu.Item>
        <ContextMenu.Item
          key="call"
          onSelect={() => onCall(lead.phone)}
        >
          <ContextMenu.ItemTitle>Llamar al Cliente</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'phone' }} />
        </ContextMenu.Item>
        <ContextMenu.Item
          key="visit"
          onSelect={() => onVisit(lead.id)}
        >
          <ContextMenu.ItemTitle>Visita Técnica y Fotos</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'camera' }} />
        </ContextMenu.Item>
        {onCreateBudget && (
          <ContextMenu.Item
            key="budget"
            onSelect={() => onCreateBudget(lead)}
          >
            <ContextMenu.ItemTitle>Crear Presupuesto</ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'function' }} />
          </ContextMenu.Item>
        )}
        {onDelete && (
          <ContextMenu.Item
            key="delete"
            destructive
            onSelect={() => onDelete(lead)}
          >
            <ContextMenu.ItemTitle>Eliminar Prospecto</ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'trash' }} />
          </ContextMenu.Item>
        )}
      </ContextMenu.Content>
    </ContextMenu.Root>
  );

  if (Platform.OS === 'web') {
    return React.createElement(
      'div',
      {
        draggable: true,
        onDragStart: (e: any) => {
          if (e?.dataTransfer) {
            e.dataTransfer.setData('text/plain', lead.id);
            e.dataTransfer.setData(
              'application/json',
              JSON.stringify({ leadId: lead.id, currentStage: lead.stage })
            );
            e.dataTransfer.effectAllowed = 'move';
          }
          onDragStart?.(lead.id);
        },
        onDragEnd: () => {
          onDragEnd?.();
        },
        'data-testid': `draggable-lead-${lead.id}`,
        style: {
          cursor: isDragging ? 'grabbing' : 'grab',
          userSelect: 'none',
          WebkitUserDrag: 'element',
          marginBottom: 10,
          transition: 'transform 0.12s ease, opacity 0.12s ease',
          opacity: isDragging ? 0.35 : 1,
          transform: isDragging ? 'scale(0.97)' : 'scale(1)',
        },
      },
      wrappedWithContextMenu
    );
  }

  return wrappedWithContextMenu;
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.sm + 3,
    marginBottom: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  kanbanContainer: {
    width: '100%',
  },
  cardContainerDragging: {
    opacity: 0.35,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    transform: [{ scale: 0.98 }],
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs + 2,
  },
  badgesCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
    flex: 1,
  },
  projectTypeTag: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: Radii.xs,
  },
  projectTypeTagText: {
    ...Typography.caption,
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.textInverse,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  originTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  originTagText: {
    ...Typography.caption,
    fontSize: 9.5,
    fontWeight: '700',
  },
  timeLabelText: {
    ...Typography.caption,
    fontSize: 10,
    color: Colors.textLight,
    fontWeight: '500',
  },
  topRightAffordance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dragGripIcon: {
    padding: 2,
    opacity: 0.65,
  },
  cardBody: {
    paddingVertical: 2,
  },
  clientIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 4,
    marginBottom: Spacing.xs,
  },
  clientAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: '#FED7AA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientAvatarText: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  clientInfoBlock: {
    flex: 1,
  },
  clientNameTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clientName: {
    ...Typography.title,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.2,
    lineHeight: 19,
  },
  inlineEditIcon: {
    opacity: 0.6,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  addressIcon: {
    marginRight: 3,
  },
  addressText: {
    ...Typography.body,
    fontSize: 11.5,
    color: Colors.textSecondary,
    flex: 1,
  },
  financialSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
    flexWrap: 'wrap',
  },
  budgetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: Radii.xs + 1,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  budgetPillValue: {
    ...Typography.bodyBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.successDark,
  },
  budgetPendingPill: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: Radii.xs,
  },
  budgetPendingText: {
    ...Typography.caption,
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  visitScheduledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  visitScheduledText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.warningDark,
  },
  galleryPreviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.infoLight,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: Radii.xs + 1,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    marginBottom: Spacing.xs,
  },
  galleryThumbnail: {
    width: 18,
    height: 18,
    borderRadius: 3,
  },
  galleryMetaText: {
    ...Typography.caption,
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.infoHover,
    flex: 1,
  },
  notesExcerpt: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
    marginBottom: Spacing.xs,
  },
  actionToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: Spacing.xs + 2,
    marginTop: 2,
  },
  contactIconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm + 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  whatsappIconBtn: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  callIconBtn: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  visitIconBtn: {
    backgroundColor: Colors.primaryLight,
    borderColor: '#FED7AA',
  },
  budgetIconBtn: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  editIconBtn: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  secondaryIconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  deleteIconBtn: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FECACA',
  },
  moreIconBtn: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  visitBadgeDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: Colors.primary,
    borderRadius: Radii.full,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  visitBadgeDotText: {
    ...Typography.caption,
    fontSize: 8,
    fontWeight: '800',
    color: Colors.textInverse,
    lineHeight: 10,
  },
});
