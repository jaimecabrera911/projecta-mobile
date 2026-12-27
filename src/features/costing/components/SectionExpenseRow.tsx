// Gasto dentro de una partida o de los gastos generales de una sección.
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatMoney } from '@/lib/budget-math';
import type { ExpenseRecord } from '@/stores/costing-store';
import { Colors } from '@/theme/tokens';
import { sectionStyles as styles } from './section-styles';

export interface ExpenseActions {
  canManage: boolean;
  canViewMargins: boolean;
  categoryLabel: (category: ExpenseRecord['category']) => string;
  onOpen: (expense: ExpenseRecord) => void;
  onEdit: (expense: ExpenseRecord) => void;
  onDelete: (expense: ExpenseRecord) => void;
  onReview: (expense: ExpenseRecord, decision: 'approve' | 'reject') => void;
}

export function SectionExpenseRow({ expense, actions }: { expense: ExpenseRecord; actions: ExpenseActions }) {
  const review = expense.approval_status && expense.approval_status !== 'approved';
  return (
    <View style={styles.expense} testID={`costing-section-expense-${expense.id}`}>
      <TouchableOpacity
        style={styles.expenseMain}
        onPress={() => actions.onOpen(expense)}
        accessibilityLabel={`Ver detalle del gasto ${expense.concept}`}
        testID={`costing-chapter-expense-${expense.id}`}
      >
        <View style={styles.expenseIcon}>
          <Ionicons name="receipt-outline" size={18} color={Colors.textSecondary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.expenseTitle} numberOfLines={1}>{expense.vendor || expense.concept}</Text>
          <Text style={styles.note} numberOfLines={1}>
            {expense.date} · {actions.categoryLabel(expense.category)}
          </Text>
        </View>
      </TouchableOpacity>
      {review ? <Badge size="sm" variant="warning" label={expense.approval_status === 'pending' ? 'Por aprobar' : 'No aprobado'} /> : null}
      {actions.canViewMargins && <Text style={styles.expenseAmount}>{formatMoney(expense.amount)}</Text>}
      {actions.canManage && (
        <>
          {expense.approval_status === 'pending' && (
            <>
              <Button testID={`costing-expense-approve-section-${expense.id}`} label="Aprobar" variant="success" size="sm" onPress={() => actions.onReview(expense, 'approve')} />
              <Button testID={`costing-expense-reject-section-${expense.id}`} label="No aprobar" variant="ghost" size="sm" onPress={() => actions.onReview(expense, 'reject')} />
            </>
          )}
          <TouchableOpacity style={styles.iconButton} onPress={() => actions.onEdit(expense)} accessibilityLabel={`Editar gasto ${expense.concept}`} testID={`costing-expense-edit-${expense.id}`}>
            <Ionicons name="pencil" size={17} color={Colors.info} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => actions.onDelete(expense)} accessibilityLabel={`Eliminar gasto ${expense.concept}`} testID={`costing-expense-delete-${expense.id}`}>
            <Ionicons name="trash-outline" size={17} color={Colors.danger} />
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}
