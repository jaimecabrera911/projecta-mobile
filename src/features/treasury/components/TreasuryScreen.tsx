import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ListLayout } from '@/components/ui/ListLayout';
import { BanksCatalog } from '@/features/payments/components/BanksCatalog';
import { useAuthStore } from '@/stores/auth-store';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { TREASURY_SECTIONS } from '../sections';
import { BankAccountsSection } from './BankAccountsSection';
import { PaymentMethodsList } from './PaymentMethodsList';

export function TreasuryScreen({ section }: { section: string }) {
  const canViewPayments = useAuthStore((s) => s.hasPermission('payments.view'));
  const canManagePayments = useAuthStore((s) => s.hasPermission('payments.manage'));
  const canManageTreasury = useAuthStore((s) => s.hasPermission('treasury.manage'));
  const current = TREASURY_SECTIONS.find((s) => s.id === section) ?? TREASURY_SECTIONS[0];
  const allowed = canViewPayments || (current.id !== 'banks' && canManageTreasury);

  const header = (
    <View testID={`treasury-screen-${current.id}`}>
      <Text style={styles.title}>{current.title}</Text>
      <Text style={styles.detail}>{current.detail}</Text>
    </View>
  );

  if (!allowed) {
    return (
      <ListLayout fill header={header}>
        <Text style={styles.detail} testID="treasury-restricted">No tienes permiso para ver esta sección.</Text>
      </ListLayout>
    );
  }
  if (current.id === 'banks') return <BanksCatalog fill header={header} canManage={canManagePayments} testID="banks-catalog" />;
  if (current.id === 'accounts') return <BankAccountsSection fill header={header} canManage={canManageTreasury} testID="company-accounts" />;
  return <PaymentMethodsList fill header={header} canManage={canManageTreasury} />;
}

const styles = StyleSheet.create({
  title: { ...Typography.bodyBold, fontSize: 22, color: Colors.text },
  detail: { ...Typography.body, color: Colors.textSecondary, marginTop: Spacing.xs },
});
