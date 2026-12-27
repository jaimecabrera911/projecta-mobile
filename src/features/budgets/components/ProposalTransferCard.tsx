// Tarjeta/acción para trasladar las secciones e ítems del presupuesto firmado a Costos del proyecto.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { notify } from '@/lib/notify';
import { useAuthStore } from '@/stores/auth-store';
import type { Budget } from '@/stores/budget-store';
import { useBudgetTransfer } from '../hooks/use-budget-transfer';

export interface ProposalTransferCardProps {
  budget: Budget;
  projectId?: string;
  loadingProject?: boolean;
  testID?: string;
}

export function ProposalTransferCard({
  budget,
  projectId,
  loadingProject = false,
  testID = 'proposal-transfer-card',
}: ProposalTransferCardProps) {
  const canManageCosting = useAuthStore((s) => s.hasPermission('costing.manage'));
  const {
    checking,
    pendingCount,
    transferred,
    transferring,
    result,
    error,
    transfer,
  } = useBudgetTransfer(budget, projectId);

  const totalSections = budget.chapters.length;
  const totalItems = budget.chapters.reduce((acc, ch) => acc + ch.items.length, 0);

  const handleTransfer = async () => {
    const transferredResult = await transfer();
    if (!transferredResult) return;
    notify(
      transferredResult.created > 0
        ? `Se trasladaron ${transferredResult.created} ${
            transferredResult.created === 1 ? 'sección' : 'secciones'
          } a Costos del proyecto`
        : 'Las secciones ya estaban trasladadas a Costos',
      'success'
    );
  };

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.headerRow}>
        <View style={styles.iconBox}>
          <Ionicons name="layers-outline" size={20} color={Colors.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>Secciones e ítems en Costos</Text>
          <Text style={styles.subtitle}>
            {totalSections} {totalSections === 1 ? 'sección' : 'secciones'} · {totalItems}{' '}
            {totalItems === 1 ? 'partida' : 'partidas'} del presupuesto firmado
          </Text>
        </View>
      </View>

      <Text style={styles.description}>
        Crea las secciones de Control por Secciones del proyecto con su presupuesto base
        (costo directo) y conserva el detalle de partidas del presupuesto.
      </Text>

      {totalSections === 0 ? (
        <Text style={styles.stateText} testID={`${testID}-empty`}>
          Este presupuesto no tiene secciones para trasladar.
        </Text>
      ) : !projectId ? (
        loadingProject ? (
          <View style={styles.stateRow}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.stateText}>Buscando el proyecto vinculado...</Text>
          </View>
        ) : (
          <Text style={styles.stateText} testID={`${testID}-no-project`}>
            No se encontró el proyecto vinculado a esta propuesta. Verifica que la obra
            esté creada y sincronizada.
          </Text>
        )
      ) : !canManageCosting ? (
        <Text style={styles.stateText} testID={`${testID}-no-permission`}>
          Tu rol no tiene permiso para crear secciones en Costos.
        </Text>
      ) : checking ? (
        <View style={styles.stateRow}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.stateText}>Revisando las secciones de Costos...</Text>
        </View>
      ) : transferred ? (
        <View style={styles.successRow} testID={`${testID}-transferred`}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.successDark} />
          <Text style={styles.successText}>
            Las {totalSections} {totalSections === 1 ? 'sección ya está' : 'secciones ya están'}{' '}
            en Costos del proyecto.
          </Text>
        </View>
      ) : (
        <>
          {typeof pendingCount === 'number' && pendingCount < totalSections ? (
            <Text style={styles.pendingText}>
              {totalSections - pendingCount} de {totalSections} secciones ya están en Costos.
            </Text>
          ) : null}
          <Button
            label={
              transferring
                ? 'Trasladando secciones...'
                : typeof pendingCount === 'number' && pendingCount < totalSections
                  ? `Trasladar ${pendingCount} secciones pendientes`
                  : 'Trasladar secciones e ítems al proyecto'
            }
            variant="primary"
            size="md"
            loading={transferring}
            disabled={transferring}
            onPress={() => void handleTransfer()}
            testID={`${testID}-btn`}
            style={styles.actionBtn}
          />
        </>
      )}

      {result && result.created > 0 && transferred ? (
        <Text style={styles.resultText} testID={`${testID}-result`}>
          Se trasladaron {result.created} {result.created === 1 ? 'sección' : 'secciones'}
          {result.skipped > 0 ? ` · ${result.skipped} ya existían` : ''}.
        </Text>
      ) : null}

      {error ? (
        <View style={styles.errorRow} testID={`${testID}-error`}>
          <Ionicons name="alert-circle" size={16} color={Colors.dangerDark} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    ...Typography.title,
    fontSize: 15,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  description: {
    ...Typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stateText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  successRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    backgroundColor: Colors.successLight,
  },
  successText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.successDeep,
    flex: 1,
  },
  pendingText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  actionBtn: {
    alignSelf: 'stretch',
  },
  resultText: {
    ...Typography.caption,
    color: Colors.successDark,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    backgroundColor: Colors.dangerLight,
  },
  errorText: {
    ...Typography.caption,
    color: '#991B1B',
    flex: 1,
  },
});
