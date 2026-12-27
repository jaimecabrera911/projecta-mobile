// Módulo de Cobros: resumen de cuentas por cobrar de obras.
import { BankAccountsSection } from '@/features/treasury/components/BankAccountsSection';
import { PaymentMethodsList } from '@/features/treasury/components/PaymentMethodsList';
import { TreasuryModal } from '@/features/treasury/components/TreasuryModal';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import {
  BanksCatalogModal,
  PaymentsOverviewCard,
  usePaymentsOverview,
} from '@/features/payments';
import { formatMoney } from '@/lib/budget-math';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';

type PaymentsFilter = 'all' | 'overdue' | 'pending';

const FILTER_OPTIONS: { value: PaymentsFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'overdue', label: 'Con vencidos' },
  { value: 'pending', label: 'Con saldo' },
];

export default function PaymentsOverviewScreen() {
  const router = useRouter();
  const canView = useAuthStore((s) => s.hasPermission('payments.view'));
  const canManage = useAuthStore((s) => s.hasPermission('payments.manage'));
  const { items, loading, error, reload } = usePaymentsOverview();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PaymentsFilter>('all');
  const [banksVisible, setBanksVisible] = useState(false);
  const [treasury, setTreasury] = useState<'accounts' | 'methods' | null>(null);
  const canTreasury = useAuthStore((s) => s.hasPermission('treasury.manage'));

  const totals = useMemo(
    () =>
      items.reduce(
        (acc, item) => ({
          contract: acc.contract + item.contractTotal,
          paid: acc.paid + item.totalPaid,
          pending: acc.pending + item.pendingBalance,
          overdue: acc.overdue + item.overdueAmount,
        }),
        { contract: 0, paid: 0, pending: 0, overdue: 0 },
      ),
    [items],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es-CO');
    return items.filter((item) => {
      if (filter === 'overdue' && item.overdueAmount <= 0) return false;
      if (filter === 'pending' && item.pendingBalance <= 0) return false;
      if (!query) return true;
      return (
        item.project.name.toLocaleLowerCase('es-CO').includes(query) ||
        item.project.clientName.toLocaleLowerCase('es-CO').includes(query) ||
        item.project.code.toLocaleLowerCase('es-CO').includes(query)
      );
    });
  }, [items, search, filter]);

  if (!canView) {
    return (
      <View style={styles.deniedContainer} testID="payments-access-denied">
        <Ionicons name="lock-closed-outline" size={40} color={Colors.textMuted} />
        <Text style={styles.deniedTitle}>Sin acceso a Cobros</Text>
        <Text style={styles.deniedText}>
          Tu rol no tiene el permiso payments.view.
        </Text>
        <Button label="Volver" variant="outline" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="payments-screen">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Cobros</Text>
            <Text style={styles.subtitle}>
              Cuentas por cobrar de tus obras: hitos, abonos y vencimientos.
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setBanksVisible(true)}
              style={styles.refreshBtn}
              testID="payments-banks-btn"
              accessibilityLabel="Abrir catálogo de bancos"
            >
              <Ionicons name="business-outline" size={20} color={Colors.primaryHover} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTreasury('accounts')}
              style={styles.refreshBtn}
              testID="payments-accounts-btn"
              accessibilityLabel="Cuentas bancarias de la empresa"
            >
              <Ionicons name="card-outline" size={20} color={Colors.primaryHover} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTreasury('methods')}
              style={styles.refreshBtn}
              testID="payments-methods-btn"
              accessibilityLabel="Medios de pago"
            >
              <Ionicons name="wallet-outline" size={20} color={Colors.primaryHover} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void reload()}
              style={styles.refreshBtn}
              disabled={loading}
              testID="payments-refresh-btn"
              accessibilityLabel="Actualizar cobros"
            >
              <Ionicons name="refresh" size={20} color={Colors.primaryHover} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>TOTAL CONTRATADO</Text>
            <Text style={styles.kpiValue}>{formatMoney(totals.contract)}</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>COBRADO</Text>
            <Text style={[styles.kpiValue, { color: Colors.successDark }]}>
              {formatMoney(totals.paid)}
            </Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>PENDIENTE</Text>
            <Text style={styles.kpiValue}>{formatMoney(totals.pending)}</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>VENCIDO</Text>
            <Text style={[styles.kpiValue, totals.overdue > 0 && { color: Colors.dangerDark }]}>
              {formatMoney(totals.overdue)}
            </Text>
          </Card>
        </View>

        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por obra, cliente o código..."
          testID="payments-search-input"
        />

        <SelectChip
          options={FILTER_OPTIONS}
          selectedValue={filter}
          onSelect={setFilter}
          scrollable={false}
          testID="payments-filter"
        />

        {error ? (
          <View style={styles.errorBanner} testID="payments-error-banner">
            <Ionicons name="alert-circle-outline" size={16} color={Colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => void reload()}>
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && items.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.loadingText}>Cargando cobros...</Text>
          </View>
        ) : null}

        {!loading && !error && filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="cash-outline" size={36} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {items.length === 0 ? 'No hay obras para cobrar' : 'Sin resultados'}
            </Text>
            <Text style={styles.emptyText}>
              {items.length === 0
                ? 'Crea o convierte una obra a proyecto para empezar a registrar abonos.'
                : 'Ajusta la búsqueda o el filtro seleccionado.'}
            </Text>
          </View>
        ) : null}

        {filtered.map((item) => (
          <PaymentsOverviewCard
            key={item.project.id}
            item={item}
            onPress={() => router.push(`/payments/${item.project.id}` as any)}
          />
        ))}
      </ScrollView>

      <TreasuryModal title="Cuentas de la empresa" visible={treasury === 'accounts'} onClose={() => setTreasury(null)} testID="treasury-accounts-modal">
        <BankAccountsSection canManage={canTreasury} testID="company-accounts" />
      </TreasuryModal>
      <TreasuryModal title="Medios de pago" visible={treasury === 'methods'} onClose={() => setTreasury(null)} testID="treasury-methods-modal">
        <PaymentMethodsList canManage={canTreasury} />
      </TreasuryModal>
      <BanksCatalogModal
        visible={banksVisible}
        canManage={canManage}
        onClose={() => setBanksVisible(false)}
        testID="payments-banks-catalog-modal"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.headline,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  refreshBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  kpiCard: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 140,
    padding: Spacing.md,
    ...Shadows.card,
  },
  kpiLabel: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  kpiValue: {
    ...Typography.title,
    fontSize: 16,
    color: Colors.secondary,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dangerLight,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    flex: 1,
  },
  retryText: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.dangerDark,
    textDecorationLine: 'underline',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  emptyBox: {
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
  },
  emptyTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  deniedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  deniedTitle: {
    ...Typography.title,
    color: Colors.secondary,
  },
  deniedText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
});
