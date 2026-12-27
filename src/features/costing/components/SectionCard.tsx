// Control de una sección: cifras, partidas del presupuesto con sus gastos y gastos generales.
import React, { useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { calcLine, formatMoney, round2 } from '@/lib/budget-math';
import type { BudgetItem } from '@/stores/budget-store';
import type { CostingChapter, ExpenseRecord } from '@/stores/costing-store';
import { Colors } from '@/theme/tokens';
import { QuickExpenseForm } from './QuickExpenseForm';
import { SectionExpenseRow, type ExpenseActions } from './SectionExpenseRow';
import { sectionStyles as styles } from './section-styles';

interface Props {
  index: number;
  projectId: string;
  chapter: CostingChapter;
  items: BudgetItem[];
  expenses: ExpenseRecord[];
  actions: ExpenseActions;
  onAssign: (expense: ExpenseRecord, budgetItemId: string) => void;
}

const STATUS = {
  danger: { label: 'SOBRECOSTO', variant: 'danger' },
  warning: { label: 'ALERTA 85%', variant: 'warning' },
  normal: { label: 'EN MARGEN', variant: 'success' },
} as const;

const GENERAL = 'general';
/** Solo los gastos aprobados cuentan como ejecutado, igual que en el servidor. */
const spentOf = (list: ExpenseRecord[]) =>
  round2(list.filter((e) => (e.approval_status ?? 'approved') === 'approved').reduce((n, e) => n + e.amount, 0));
const countLabel = (n: number) => (n === 1 ? '1 gasto imputado' : `${n} gastos imputados`);

function Stat({ label, value, over }: { label: string; value: string; over?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, over && styles.over]}>{value}</Text>
    </View>
  );
}

export function SectionCard({ index, projectId, chapter, items, expenses, actions, onAssign }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [assignTo, setAssignTo] = useState<BudgetItem | null>(null);
  const itemIds = new Set(items.map((i) => i.id));
  const general = expenses.filter((e) => !e.budget_item_id || !itemIds.has(e.budget_item_id));
  const generalOpen = open[GENERAL] ?? false;
  const over = chapter.variance < 0;

  const createExpense = (item?: BudgetItem) =>
    router.push({
      pathname: '/expenses/new',
      params: {
        chapterId: chapter.chapter_id,
        ...(item
          ? {
              budgetItemId: item.id,
              concept: item.description,
              unit: item.unit,
              quantity: String(item.quantity),
              unitPrice: actions.canViewMargins ? String(item.unit_cost_internal ?? 0) : '',
            }
          : {}),
      },
    });

  return (
    <View style={styles.card} testID={`costing-section-${chapter.chapter_id}`}>
      <View style={styles.head}>
        <View style={styles.number}>
          <Text style={styles.numberText}>{String(index + 1).padStart(2, '0')}</Text>
        </View>
        <Text style={styles.name}>{chapter.name}</Text>
        {actions.canViewMargins && (
          <Badge
            label={STATUS[chapter.status].label}
            variant={STATUS[chapter.status].variant}
            icon={chapter.status === 'danger' ? <Ionicons name="trending-up" size={14} color={Colors.dangerDark} /> : undefined}
          />
        )}
        <Button testID={`costing-chapter-add-expense-${chapter.chapter_id}`} label="Gasto en sección" variant="outline" size="sm" icon={<Ionicons name="add" size={16} color={Colors.secondary} />} onPress={() => createExpense()} />
      </View>

      {actions.canViewMargins && (
        <View style={styles.stats}>
          <Stat label="PRESUPUESTO" value={formatMoney(chapter.current_budget)} />
          <Stat label="GASTADO" value={formatMoney(chapter.actual_spent)} over={over} />
          <Stat label="SALDO" value={formatMoney(chapter.variance)} over={over} />
        </View>
      )}

      {items.map((item) => {
        const own = expenses.filter((e) => e.budget_item_id === item.id);
        const target = calcLine(item).directSubtotal;
        const real = spentOf(own);
        const diff = round2(real - target);
        const pending = round2(own.filter((e) => e.approval_status === 'pending').reduce((n, e) => n + e.amount, 0));
        const expanded = open[item.id] ?? false;
        const pill =
          own.length === 0
            ? { label: 'Sin gastos aún', variant: 'success' as const }
            : pending > 0
              ? { label: `Por aprobar ${formatMoney(pending)}`, variant: 'warning' as const }
            : diff > 0
              ? { label: `Sobrecosto ${formatMoney(diff)}`, variant: 'danger' as const }
              : diff < 0
                ? { label: `Ahorro ${formatMoney(-diff)}`, variant: 'success' as const }
                : { label: 'En meta', variant: 'neutral' as const };
        return (
          <View key={item.id} testID={`costing-budget-item-${item.id}`}>
            <TouchableOpacity
              style={[styles.item, expanded && styles.itemOpen]}
              onPress={() => setOpen((o) => ({ ...o, [item.id]: !expanded }))}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              testID={`costing-budget-item-toggle-${item.id}`}
            >
              <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.text} />
              <View style={styles.itemTexts}>
                <Text style={styles.itemName}>{item.description}</Text>
                <Text style={styles.meta}>
                  {[item.code, `${item.quantity} ${item.unit}`, own.length === 0 ? '0 gastos' : countLabel(own.length)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              {actions.canViewMargins && (
                <View style={styles.figures}>
                  <Text style={styles.note}>Meta {formatMoney(target)}</Text>
                  <Text style={[styles.real, diff > 0 && styles.over]}>Real {formatMoney(real)}</Text>
                  <Badge size="sm" label={pill.label} variant={pill.variant} />
                </View>
              )}
            </TouchableOpacity>
            {expanded && (
              <View style={styles.body}>
                {own.length === 0 ? (
                  <View style={styles.empty}>
                    <Text style={[styles.note, styles.flex]}>Esta partida aún no tiene gastos. Imputa uno existente o créalo directamente aquí.</Text>
                    {actions.canManage && (
                      <Button testID={`costing-budget-item-assign-${item.id}`} label="Imputar gasto" variant="outline" size="sm" icon={<Ionicons name="link-outline" size={16} color={Colors.secondary} />} onPress={() => setAssignTo(item)} />
                    )}
                    <Button testID={`costing-budget-item-add-expense-${item.id}`} label="Crear gasto directo" variant="success" size="sm" icon={<Ionicons name="add" size={16} color={Colors.textInverse} />} onPress={() => createExpense(item)} />
                  </View>
                ) : (
                  <>
                    <View style={styles.bodyHead}>
                      <Text style={[styles.statLabel, styles.flex]}>GASTOS ASIGNADOS A ESTA PARTIDA</Text>
                      {actions.canManage && (
                        <Button testID={`costing-budget-item-assign-${item.id}`} label="Imputar existente" variant="outline" size="sm" icon={<Ionicons name="link-outline" size={16} color={Colors.secondary} />} onPress={() => setAssignTo(item)} />
                      )}
                      <Button testID={`costing-budget-item-add-expense-${item.id}`} label="Crear gasto aquí" variant="ghost" size="sm" icon={<Ionicons name="add" size={16} color={Colors.primaryHover} />} onPress={() => createExpense(item)} />
                    </View>
                    {own.map((e) => (
                      <SectionExpenseRow key={e.id} expense={e} actions={actions} />
                    ))}
                  </>
                )}
              </View>
            )}
          </View>
        );
      })}

      <TouchableOpacity
        style={[styles.item, generalOpen && styles.itemOpen]}
        onPress={() => setOpen((o) => ({ ...o, [GENERAL]: !generalOpen }))}
        accessibilityRole="button"
        accessibilityState={{ expanded: generalOpen }}
        testID={`costing-section-general-${chapter.chapter_id}`}
      >
        <Ionicons name={generalOpen ? 'chevron-down' : 'chevron-forward'} size={18} color={Colors.text} />
        <View style={styles.itemTexts}>
          <Text style={styles.itemName}>Gastos generales de la sección</Text>
          <Text style={styles.meta}>Sin partida asociada · Imprevistos o costos directos de sección</Text>
        </View>
        {actions.canViewMargins && general.length > 0 && <Text style={styles.real}>{formatMoney(spentOf(general))}</Text>}
        <Badge size="sm" label="Sin asociación" />
      </TouchableOpacity>
      {generalOpen && (
        <View style={styles.body}>
          {general.map((e) => (
            <SectionExpenseRow key={e.id} expense={e} actions={actions} />
          ))}
          <QuickExpenseForm projectId={projectId} chapterId={chapter.chapter_id} sectionName={chapter.name} />
        </View>
      )}

      {assignTo && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setAssignTo(null)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet} testID="costing-assign-expense">
              <Text style={styles.itemName}>Imputar un gasto a {assignTo.description}</Text>
              <ScrollView style={styles.list}>
                {general.length === 0 && <Text style={styles.note}>No hay gastos sin partida en esta sección.</Text>}
                {general.map((e) => (
                  <TouchableOpacity
                    key={e.id}
                    style={styles.option}
                    onPress={() => {
                      setAssignTo(null);
                      onAssign(e, assignTo.id);
                    }}
                    testID={`costing-assign-option-${e.id}`}
                  >
                    <View style={styles.flex}>
                      <Text style={styles.expenseTitle}>{e.concept}</Text>
                      <Text style={styles.note}>{e.vendor} · {e.date}</Text>
                    </View>
                    {actions.canViewMargins && <Text style={styles.expenseAmount}>{formatMoney(e.amount)}</Text>}
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Button testID="costing-assign-cancel" label="Cancelar" variant="ghost" onPress={() => setAssignTo(null)} />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
