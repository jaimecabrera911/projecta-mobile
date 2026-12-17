// src/components/budgets/BudgetCard.tsx
// Tarjeta de Presupuesto con alta fidelidad visual y diseño adaptativo que no se desborda en móviles (HU-05, HU-06).
// Soporta Zeego ContextMenu, roles de seguridad (RN-001) y 5 acciones rápidas de solo iconos (>=48dp touchable).

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ContextMenu from 'zeego/context-menu';
import { isBudgetLocked, useBudgetStore, type Budget } from '@/stores/budget-store';
import { useAuthStore } from '@/stores/auth-store';
import { ActionTooltip } from '@/components/ui';
import { formatMoney } from '@/lib/budget-math';

export interface BudgetCardProps {
  budget: Budget;
  onPress: (budget: Budget) => void;
  onLongPress?: (budget: Budget) => void;
  onEdit: (budget: Budget) => void;
  onViewProposal: (budget: Budget) => void;
  onSaveAsTemplate?: (budget: Budget) => void;
  onDelete?: (budget: Budget) => void;
  onOpenMenu?: (budget: Budget) => void;
  testID?: string;
}

export function BudgetCard({
  budget,
  onPress,
  onLongPress,
  onEdit,
  onViewProposal,
  onSaveAsTemplate,
  onDelete,
  onOpenMenu,
  testID = `budget-card-${budget.id}`,
}: BudgetCardProps) {
  const { getBudgetTotals } = useBudgetStore();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canViewMargins = hasPermission('budgets.margins.view');
  const canEditBudgets = hasPermission('budgets.manage');
  const { width } = useWindowDimensions();
  const isNarrow = width < 420;

  const totals = getBudgetTotals(budget.id);
  const chaptersCount = budget.chapters.length;
  const itemCount = budget.chapters.reduce((acc, ch) => acc + ch.items.length, 0);

  // Esquema tributario
  const schemeLabel =
    budget.tax_scheme === 'aiu'
      ? 'AIU'
      : budget.tax_scheme === 'exempt'
      ? 'EXENTO'
      : 'IVA';

  const isSchemeAiu = budget.tax_scheme === 'aiu';

  // Estado del presupuesto
  const statusLabel =
    budget.status === 'approved'
      ? 'APROBADO'
      : budget.status === 'sent'
      ? 'ENVIADO'
      : budget.status === 'frozen'
      ? 'CONGELADO'
      : 'BORRADOR';

  const isApproved = budget.status === 'approved';

  const cardInner = (
    <View style={styles.cardContainer} testID={testID}>
      {/* 1. Fila Superior: Título, Subtítulo y Badges */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.budgetTitle} numberOfLines={2}>
            {budget.title}
          </Text>

          <View style={styles.subtitleRow}>
            <Ionicons name="person-outline" size={13} color="#64748B" />
            <Text style={styles.clientSubtitle} numberOfLines={1}>
              {budget.client_name}
            </Text>
            <Text style={styles.bulletSeparator}>·</Text>
            <View style={styles.versionPill}>
              <Text style={styles.versionPillText}>v{budget.version}.0</Text>
            </View>
            <Text style={styles.bulletSeparator}>·</Text>
            <Ionicons name="layers-outline" size={13} color="#64748B" />
            <Text style={styles.scopeText}>
              {chaptersCount} {chaptersCount === 1 ? 'Sección' : 'Secciones'} · {itemCount} {itemCount === 1 ? 'Ítem' : 'Ítems'}
            </Text>
          </View>
        </View>

        {/* Badges en la esquina superior derecha */}
        <View style={styles.badgesCluster}>
          <View
            style={[
              styles.badgePill,
              isSchemeAiu ? styles.badgeAiu : styles.badgeDefaultScheme,
            ]}
          >
            <Text
              style={[
                styles.badgePillText,
                isSchemeAiu ? styles.badgeAiuText : styles.badgeDefaultSchemeText,
              ]}
            >
              {schemeLabel}
            </Text>
          </View>

          <View
            style={[
              styles.badgePill,
              isApproved ? styles.badgeApproved : styles.badgeDraft,
            ]}
          >
            <Text
              style={[
                styles.badgePillText,
                isApproved ? styles.badgeApprovedText : styles.badgeDraftText,
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. Sección de Métricas Financieras (3 Columnas que NUNCA se desbordan en móviles) */}
      {canViewMargins && totals ? (
        <View style={[styles.metricsWrapper, isNarrow && styles.metricsWrapperNarrow]}>
          {/* Columna 1: Costo Directo */}
          <View style={styles.metricColumn}>
            <Text style={[styles.metricLabel, isNarrow && styles.metricLabelNarrow]}>COSTO DIRECTO</Text>
            <Text
              style={[styles.metricCostValue, isNarrow && styles.metricValueNarrow]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {formatMoney(totals.directCost)}
            </Text>
          </View>

          {/* Columna 2: Precio Total */}
          <View style={styles.metricColumn}>
            <Text style={[styles.metricLabel, isNarrow && styles.metricLabelNarrow]}>PRECIO TOTAL</Text>
            <Text
              style={[styles.metricPriceValue, isNarrow && styles.metricValueNarrow]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {formatMoney(totals.grandTotal)}
            </Text>
          </View>

          {/* Columna 3: Margen Bruto */}
          <View style={[styles.metricColumn, styles.metricColumnMargin]}>
            <Text style={[styles.metricLabel, isNarrow && styles.metricLabelNarrow]}>MARGEN BRUTO</Text>
            <View style={styles.marginRow}>
              <Ionicons name="trending-up" size={isNarrow ? 11 : 13} color="#047857" style={styles.trendIcon} />
              <Text
                style={[styles.metricMarginValue, isNarrow && styles.metricValueNarrow]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {totals.marginPercentage}%
              </Text>
            </View>
            <Text
              style={[styles.metricMarginAmount, isNarrow && styles.metricMarginAmountNarrow]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              ({formatMoney(totals.profit)})
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.maskedBox}>
          <Ionicons name="eye-off-outline" size={14} color="#1D4ED8" />
          <Text style={styles.maskedText}>Valores unitarios y márgenes enmascarados (RN-001)</Text>
        </View>
      )}

      {/* 3. Footer: 'Toca para abrir >' a la izquierda y 5 Botones de Acción a la derecha */}
      <View style={styles.cardFooter}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onPress(budget)}
          style={styles.hintContainer}
        >
          <Text style={styles.hintText}>Toca para abrir</Text>
          <Ionicons name="chevron-forward" size={12} color="#94A3B8" />
        </TouchableOpacity>

        {/* Barra de 5 Botones de Acción Táctiles (Solo Iconos) */}
        <View style={styles.actionsToolbar}>
          {/* 1. Botón Editar Ítems */}
          <ActionTooltip label="Editar ítems">
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onEdit(budget)}
              style={[styles.actionBtn, styles.actionBtnDefault]}
              testID={`budget-edit-${budget.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Editar ítems de ${budget.title}`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="create-outline" size={15} color="#475569" />
            </TouchableOpacity>
          </ActionTooltip>

          {/* 2. Botón Propuesta Comercial y Firma */}
          <ActionTooltip label="Propuesta y firma">
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onViewProposal(budget)}
              style={[styles.actionBtn, styles.actionBtnDefault]}
              testID={`budget-proposal-${budget.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Ver propuesta y firma de ${budget.title}`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="document-text-outline" size={15} color="#475569" />
            </TouchableOpacity>
          </ActionTooltip>

          {/* 3. Botón Duplicar / Guardar como Plantilla */}
          {canEditBudgets && onSaveAsTemplate ? (
            <ActionTooltip label="Guardar como plantilla">
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onSaveAsTemplate(budget)}
                style={[styles.actionBtn, styles.actionBtnDefault]}
                testID={`budget-save-template-${budget.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Guardar ${budget.title} como plantilla`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="copy-outline" size={15} color="#475569" />
              </TouchableOpacity>
            </ActionTooltip>
          ) : null}

          {/* 4. Botón Eliminar Presupuesto */}
          {canEditBudgets && onDelete && !isBudgetLocked(budget) ? (
            <ActionTooltip label="Eliminar presupuesto" align="right">
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onDelete(budget)}
                style={[styles.actionBtn, styles.actionBtnDelete]}
                testID={`budget-delete-${budget.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Eliminar ${budget.title}`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={15} color="#EF4444" />
              </TouchableOpacity>
            </ActionTooltip>
          ) : null}

          {/* 5. Botón Más Opciones */}
          {onOpenMenu ? (
            <ActionTooltip label="Más opciones" align="right">
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onOpenMenu(budget)}
                style={[styles.actionBtn, styles.actionBtnDefault]}
                testID={`budget-options-${budget.id}`}
                accessibilityRole="button"
                accessibilityLabel="Más opciones del presupuesto"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="ellipsis-vertical" size={15} color="#475569" />
              </TouchableOpacity>
            </ActionTooltip>
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <ContextMenu.Root key={budget.id}>
      <ContextMenu.Trigger>
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => onPress(budget)}
          onLongPress={() => onLongPress?.(budget)}
          delayLongPress={350}
        >
          {cardInner}
        </TouchableOpacity>
      </ContextMenu.Trigger>

      <ContextMenu.Content>
        <ContextMenu.Item
          key="edit"
          onSelect={() => onEdit(budget)}
        >
          <ContextMenu.ItemTitle>Editar Ítems</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'pencil' }} />
        </ContextMenu.Item>
        <ContextMenu.Item
          key="proposal"
          onSelect={() => onViewProposal(budget)}
        >
          <ContextMenu.ItemTitle>Propuesta & Firma</ContextMenu.ItemTitle>
          <ContextMenu.ItemIcon ios={{ name: 'doc.text' }} />
        </ContextMenu.Item>
        {onSaveAsTemplate && canEditBudgets && (
          <ContextMenu.Item
            key="template"
            onSelect={() => onSaveAsTemplate(budget)}
          >
            <ContextMenu.ItemTitle>Guardar como Plantilla</ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'doc.on.doc' }} />
          </ContextMenu.Item>
        )}
        {onDelete && canEditBudgets && !isBudgetLocked(budget) && (
          <ContextMenu.Item
            key="delete"
            destructive
            onSelect={() => onDelete(budget)}
          >
            <ContextMenu.ItemTitle>Eliminar Presupuesto</ContextMenu.ItemTitle>
            <ContextMenu.ItemIcon ios={{ name: 'trash' }} />
          </ContextMenu.Item>
        )}
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 10px -2px rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.03)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    marginRight: 4,
  },
  budgetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A', // Slate 900
    letterSpacing: -0.2,
    lineHeight: 21,
    marginBottom: 4,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  clientSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  bulletSeparator: {
    fontSize: 12,
    color: '#94A3B8',
  },
  versionPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  versionPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },
  scopeText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '400',
  },
  badgesCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 9999,
  },
  badgePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  badgeAiu: {
    backgroundColor: '#FFF7ED',
  },
  badgeAiuText: {
    color: '#C2410C',
  },
  badgeDefaultScheme: {
    backgroundColor: '#EFF6FF',
  },
  badgeDefaultSchemeText: {
    color: '#1D4ED8',
  },
  badgeApproved: {
    backgroundColor: '#ECFDF5',
  },
  badgeApprovedText: {
    color: '#047857',
  },
  badgeDraft: {
    backgroundColor: '#FEF3C7',
  },
  badgeDraftText: {
    color: '#B45309',
  },
  metricsWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginTop: 10,
    marginBottom: 10,
    gap: 6,
  },
  metricsWrapperNarrow: {
    paddingHorizontal: 6,
    paddingVertical: 7,
    gap: 3,
  },
  metricColumn: {
    flex: 1,
    minWidth: 0,
  },
  metricColumnMargin: {
    flex: 1.15,
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metricLabelNarrow: {
    fontSize: 8,
  },
  metricCostValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  metricPriceValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9A3412',
    letterSpacing: -0.2,
  },
  metricValueNarrow: {
    fontSize: 11.5,
  },
  marginRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendIcon: {
    marginRight: 2,
  },
  metricMarginValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
    letterSpacing: -0.2,
  },
  metricMarginAmount: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#047857',
    marginTop: 1,
  },
  metricMarginAmountNarrow: {
    fontSize: 9.5,
  },
  maskedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginVertical: 10,
  },
  maskedText: {
    fontSize: 11.5,
    color: '#1D4ED8',
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 8,
    marginTop: 2,
    gap: 8,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  hintText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  actionsToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnDefault: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  actionBtnDelete: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
});
