// src/components/leads/KanbanCard.tsx
// Tarjeta de prospecto comercial diseñada con alta fidelidad visual y ergonomía de obra (Operate Mode).
// Soporta Drag & Drop nativo en web, Zeego ContextMenu y 5 botones de acción rápida táctiles (>=48dp).

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Lead } from '@/stores/lead-store';
import { formatMoney } from '@/lib/budget-math';
import * as ContextMenu from 'zeego/context-menu';

export interface KanbanCardProps {
  lead: Lead;
  isKanbanCard?: boolean;
  isDragging?: boolean;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string, clientName: string, projectType: string, address: string) => void;
  onVisit: (leadId: string) => void;
  hasDesign?: boolean;
  onOpenDesign?: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onCreateBudget?: (lead: Lead) => void;
  onDelete?: (lead: Lead) => void;
  onOpenMenu?: (lead: Lead) => void;
  onDragStart?: (leadId: string) => void;
  onDragEnd?: () => void;
}

/**
 * Genera iniciales limpias a partir del nombre del cliente (ej. "Arq. Mariana Silva" -> "MS").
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
 * Formatea la antigüedad del prospecto de forma concisa ("Hace 2d", "Hoy", "Ayer").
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
  hasDesign = false,
  onOpenDesign,
  onEdit,
  onCreateBudget,
  onDelete,
  onOpenMenu,
  onDragStart,
  onDragEnd,
}: KanbanCardProps) {
  const photos = lead.visit_photos || [];
  const photosCount = Math.max(photos.length, lead.visit_photos_count || 0);
  const initials = getClientInitials(lead.name);
  const timeLabel = getRelativeTimeLabel(lead.created_at) || 'Hace 2d';

  const cardInner = (
    <View
      style={[
        styles.cardContainer,
        isKanbanCard && styles.kanbanContainer,
        isDragging && styles.cardContainerDragging,
      ]}
      testID={`lead-card-${lead.id}`}
    >
      {/* 1. Fila Superior: Pill de Tipo de Proyecto + Antigüedad y Menú de Opciones */}
      <View style={styles.topHeaderRow}>
        <View style={styles.projectTypePill}>
          <Text style={styles.projectTypePillText}>
            {lead.project_type.toUpperCase()}
          </Text>
        </View>

        <View style={styles.topHeaderRight}>
          <Text style={styles.timeLabelText}>{timeLabel}</Text>
          <TouchableOpacity
            onPress={() => (onOpenMenu ? onOpenMenu(lead) : onEdit(lead))}
            style={styles.moreOptionsBtn}
            accessibilityRole="button"
            accessibilityLabel="Opciones del prospecto"
            testID={`lead-options-btn-${lead.id}`}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="ellipsis-vertical" size={18} color="#475569" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Identidad del Cliente: Avatar Circular + Nombre y Ubicación */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onEdit(lead)}
        onLongPress={() => onOpenMenu?.(lead)}
        delayLongPress={350}
        accessibilityRole="button"
        accessibilityLabel={`Prospecto ${lead.name}`}
        style={styles.clientIdentityRow}
      >
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarInitials}>{initials}</Text>
        </View>

        <View style={styles.clientInfoBlock}>
          <Text style={styles.clientName} numberOfLines={1}>
            {lead.name}
          </Text>
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={15} color="#64748B" style={styles.locationPinIcon} />
            <Text style={styles.addressText} numberOfLines={1}>
              {lead.address}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* 3. Fila de Píldoras Financiera y Fecha */}
      <View style={styles.metaPillsRow}>
        <View style={styles.budgetPill}>
          <Ionicons name="pricetag" size={15} color="#047857" />
          <Text style={styles.budgetPillText}>
            {lead.estimated_budget ? formatMoney(lead.estimated_budget) : 'Por cotizar'}
          </Text>
        </View>

        <View style={styles.pillDivider} />

        <View style={styles.datePill}>
          <Ionicons name="calendar-outline" size={16} color="#B45309" />
          <Text style={styles.datePillText}>
            {lead.visit_date || (lead.created_at ? lead.created_at.split('T')[0] : 'Por agendar')}
          </Text>
        </View>
      </View>

      {/* 4. Notas y Alcance de la Obra */}
      {lead.notes ? (
        <Text style={styles.notesExcerpt} numberOfLines={2}>
          {lead.notes}
        </Text>
      ) : null}

      {/* 5. Barra de Acciones: Botones Táctiles en Fila */}
      <View style={styles.actionToolbar}>
        {/* Botón 1: WhatsApp */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onWhatsApp(lead.phone, lead.name, lead.project_type, lead.address)}
          style={[styles.tileBtn, styles.tileBtnWhatsApp]}
          accessibilityRole="button"
          accessibilityLabel={`Enviar WhatsApp a ${lead.name}`}
          testID={`lead-whatsapp-btn-${lead.id}`}
        >
          <Ionicons name="logo-whatsapp" size={20} color="#059669" />
        </TouchableOpacity>

        {/* Botón 2: Llamada */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onCall(lead.phone)}
          style={[styles.tileBtn, styles.tileBtnDefault]}
          accessibilityRole="button"
          accessibilityLabel={`Llamar a ${lead.name}`}
          testID={`lead-call-btn-${lead.id}`}
        >
          <Ionicons name="call-outline" size={19} color="#475569" />
        </TouchableOpacity>

        {/* Botón 3: Cámara / Levantamiento Técnico con Contador */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onVisit(lead.id)}
          style={[styles.tileBtn, styles.tileBtnDefault]}
          accessibilityRole="button"
          accessibilityLabel={`Visita técnica de ${lead.name}`}
          testID={`lead-visit-btn-${lead.id}`}
        >
          <Ionicons name="camera-outline" size={20} color="#334155" />
          {photosCount > 0 && (
            <View style={styles.cameraBadge}>
              <Text style={styles.cameraBadgeText}>{photosCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Botón 4: Nuevo / Ver Proyecto de Diseño */}
        {onOpenDesign ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => onOpenDesign(lead)}
            style={[
              styles.tileBtn,
              hasDesign ? styles.tileBtnDesignActive : styles.tileBtnDesign,
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              hasDesign
                ? `Ver proyecto de diseño de ${lead.name}`
                : `Nuevo proyecto de diseño para ${lead.name}`
            }
            testID={`lead-design-btn-${lead.id}`}
          >
            <Ionicons
              name="shapes-outline"
              size={19}
              color={hasDesign ? '#1D4ED8' : '#EA580C'}
            />
            {hasDesign && <View style={styles.designActiveDot} />}
          </TouchableOpacity>
        ) : null}

        {/* Botón 5: Editar */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onEdit(lead)}
          style={[styles.tileBtn, styles.tileBtnDefault]}
          accessibilityRole="button"
          accessibilityLabel={`Editar datos de ${lead.name}`}
          testID={`lead-edit-btn-${lead.id}`}
        >
          <Ionicons name="create-outline" size={19} color="#475569" />
        </TouchableOpacity>

        {/* Botón 6: Eliminar */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onDelete?.(lead)}
          style={[styles.tileBtn, styles.tileBtnDefault, styles.tileBtnDelete]}
          accessibilityRole="button"
          accessibilityLabel={`Eliminar prospecto ${lead.name}`}
          testID={`lead-delete-btn-${lead.id}`}
        >
          <Ionicons name="trash-outline" size={19} color="#EF4444" />
        </TouchableOpacity>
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
        {onOpenDesign && (
          <ContextMenu.Item
            key="design"
            onSelect={() => onOpenDesign(lead)}
          >
            <ContextMenu.ItemTitle>
              {hasDesign ? 'Ver Proyecto de Diseño' : 'Nuevo Proyecto de Diseño'}
            </ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'ruler' }} />
          </ContextMenu.Item>
        )}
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
          marginBottom: 12,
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
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.06), 0 2px 6px -1px rgba(15, 23, 42, 0.03)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
      },
    }),
  },
  kanbanContainer: {
    width: '100%',
  },
  cardContainerDragging: {
    opacity: 0.35,
    borderColor: '#F97316',
    borderStyle: 'dashed',
    borderWidth: 1.5,
    transform: [{ scale: 0.98 }],
  },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  projectTypePill: {
    backgroundColor: '#DCFCE7', // Suave verde menta
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  projectTypePillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#047857',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeLabelText: {
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '500',
  },
  moreOptionsBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFEDD5', // Durazno cálido
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '700',
    color: '#EA580C', // Naranja vibrante
  },
  clientInfoBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  clientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A', // Slate 900
    letterSpacing: -0.2,
    lineHeight: 22,
    marginBottom: 2,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationPinIcon: {
    marginRight: 4,
  },
  addressText: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
  },
  metaPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  budgetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  budgetPillText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#047857',
  },
  pillDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 2,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  datePillText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#9A3412',
  },
  notesExcerpt: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#334155',
    marginBottom: 12,
  },
  actionToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tileBtn: {
    flex: 1,
    minWidth: 36,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  tileBtnWhatsApp: {
    backgroundColor: '#ECFDF5',
    borderColor: '#D1FAE5',
  },
  tileBtnDefault: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  tileBtnDesign: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  tileBtnDesignActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  tileBtnDelete: {
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  designActiveDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  cameraBadge: {
    position: 'absolute',
    top: -5,
    right: -4,
    backgroundColor: '#EA580C',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cameraBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
    lineHeight: 12,
  },
});
