// Modal para registrar o editar un abono (cobro recibido) de una obra.
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { accountTitle, bankAccountsApi, type BankAccount, type PaymentMethod } from '@/features/treasury/api';
import { PaymentMethodSelect } from '@/features/treasury/components/PaymentMethodSelect';
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getAgreementBaseDate, parseIsoDate } from '@/lib/payment-agreements';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { listBanks, createBank } from '../api';
import { BANK_METHODS, DEFAULT_PAYMENT_METHOD } from '../constants';
import type { Bank, CreatePaymentPayload, PaymentRecord } from '../types';
import { BankField } from './BankField';

export interface PaymentFormModalProps {
  visible: boolean;
  mode: 'create' | 'edit';
  initial?: PaymentRecord | null;
  onClose: () => void;
  onSubmit: (payload: CreatePaymentPayload) => Promise<void>;
  testID?: string;
}

export function PaymentFormModal({
  visible,
  mode,
  initial,
  onClose,
  onSubmit,
  testID = 'payment-form-modal',
}: PaymentFormModalProps) {
  const [amountText, setAmountText] = useState('');
  const [method, setMethod] = useState<string>(DEFAULT_PAYMENT_METHOD);
  const [dateText, setDateText] = useState('');
  const [reference, setReference] = useState('');
  const [bankId, setBankId] = useState('');
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankAccountId, setBankAccountId] = useState('');
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [banksError, setBanksError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const wasVisible = useRef(false);

  useEffect(() => {
    let alive = true;
    if (visible && !wasVisible.current) {
      setAmountText(initial ? String(initial.amount) : '');
      setMethod(initial?.method || DEFAULT_PAYMENT_METHOD);
      setDateText(initial?.date || getAgreementBaseDate());
      setReference(initial?.reference ?? '');
      setBankId(initial?.bankId ?? '');
      setBankAccountId(initial?.bankAccountId ?? '');
      setBanksError(null);
      bankAccountsApi()
        .list()
        .then((data) => {
          if (alive) setAccounts(data);
        })
        .catch(() => {});
      setErrorMsg('');
      setSaving(false);
      listBanks()
        .then((data) => {
          if (alive) setBanks(data);
        })
        .catch(() => {
          if (alive) setBanksError('No se pudieron cargar los bancos.');
        });
    }
    wasVisible.current = visible;
    return () => {
      alive = false;
    };
  }, [visible, initial]);

  if (!visible) return null;

  const todayIso = getAgreementBaseDate();
  const isEdit = mode === 'edit';
  // Los medios antiguos o aún sin cargar conservan la regla original.
  const isBankMethod = methods.find((m) => m.name === method)?.requiresBank ?? BANK_METHODS.includes(method);
  const accountOptions = accounts
    .filter((a) => (a.isActive || a.id === bankAccountId) && (!bankId || a.bankId === bankId))
    .map((a) => ({ value: a.id, label: accountTitle(a) }));

  const handleCreateBank = async (name: string): Promise<Bank> => {
    const created = await createBank(name);
    setBanks((prev) => [...prev, created]);
    return created;
  };

  const handleChangeAmount = (text: string) => {
    setAmountText(text.replace(/[^0-9]/g, ''));
    if (errorMsg) setErrorMsg('');
  };

  const handleSave = async () => {
    const amount = parseInt(amountText, 10);
    if (!amount || amount <= 0) {
      setErrorMsg('Ingresa un monto válido mayor a cero.');
      return;
    }
    if (!method.trim()) {
      setErrorMsg('Selecciona un método de pago.');
      return;
    }
    const date = dateText.trim();
    if (!parseIsoDate(date)) {
      setErrorMsg('Ingresa la fecha en formato AAAA-MM-DD.');
      return;
    }
    if (date > todayIso) {
      setErrorMsg('La fecha del abono no puede ser futura.');
      return;
    }
    if (reference.trim().length > 200) {
      setErrorMsg('La referencia no puede superar 200 caracteres.');
      return;
    }
    if (saving) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await onSubmit({
        amount,
        method: method.trim(),
        date,
        reference: reference.trim() || null,
        bankId: isBankMethod && bankId ? bankId : null,
        bankAccountId: isBankMethod && bankAccountId ? bankAccountId : null,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el abono.');
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.card} testID={`${testID}-card`}>
          <View style={styles.header}>
            <View style={{ flex: 1, marginRight: Spacing.sm }}>
              <View style={styles.titleRow}>
                <Ionicons name="cash-outline" size={20} color={Colors.primary} />
                <Text style={styles.title}>{isEdit ? 'Editar Abono' : 'Registrar Abono'}</Text>
              </View>
              <Text style={styles.subtitle}>
                {isEdit
                  ? 'Corrige los datos del cobro recibido.'
                  : 'Registra un pago recibido del cliente para esta obra.'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar modal"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Input
              label="Monto recibido"
              required
              keyboardType="numeric"
              value={amountText}
              onChangeText={handleChangeAmount}
              placeholder="Ej: 1500000"
              testID={`${testID}-amount`}
            />

            <PaymentMethodSelect
              value={method}
              onLoaded={setMethods}
              onChange={(value, picked) => {
                setMethod(value);
                if (!picked?.requiresBank) {
                  setBankId('');
                  setBankAccountId('');
                }
                if (errorMsg) setErrorMsg('');
              }}
              testID={`${testID}-method`}
            />

            {isBankMethod ? (
              <>
                <BankField
                  banks={banks}
                  value={bankId}
                  onChange={(id) => {
                    setBankId(id);
                    setBankAccountId('');
                  }}
                  onCreate={handleCreateBank}
                  testID={`${testID}-bank`}
                />
                {accountOptions.length > 0 ? (
                  <SearchableSelect
                    label="Cuenta que recibió (opcional)"
                    placeholder="Sin especificar"
                    options={accountOptions}
                    value={bankAccountId}
                    onChange={(id) => {
                      setBankAccountId(id);
                      const account = accounts.find((a) => a.id === id);
                      if (account) setBankId(account.bankId);
                    }}
                    testID={`${testID}-account`}
                  />
                ) : null}
                {banksError ? <Text style={styles.errorText}>{banksError}</Text> : null}
              </>
            ) : null}

            <Input
              label="Fecha del abono"
              required
              value={dateText}
              onChangeText={(text) => {
                setDateText(text);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="AAAA-MM-DD"
              helper={`Fecha máxima: hoy (${todayIso})`}
              testID={`${testID}-date`}
            />

            <Input
              label="Referencia o nota (opcional)"
              value={reference}
              onChangeText={(text) => {
                setReference(text);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Ej: Transferencia Bancolombia #1234"
              testID={`${testID}-reference`}
            />

            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={15} color={Colors.info} />
              <Text style={styles.noteText}>
                Si el abono supera el saldo pendiente, el excedente se mostrará como saldo a favor.
              </Text>
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <View style={styles.actionsRow}>
              <Button
                label="Cancelar"
                variant="outline"
                size="md"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <Button
                label={isEdit ? 'Guardar Cambios' : 'Guardar Abono'}
                variant="primary"
                size="md"
                loading={saving}
                icon={<Ionicons name="checkmark-done" size={17} color={Colors.textInverse} />}
                onPress={handleSave}
                style={{ flex: 1.5 }}
                testID={`${testID}-submit`}
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '92%',
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...Typography.title,
    color: Colors.secondary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: Spacing.xs,
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.infoLight,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 8,
    marginBottom: Spacing.md,
  },
  noteText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.infoHover,
    flex: 1,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
    marginBottom: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
