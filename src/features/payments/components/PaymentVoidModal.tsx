// Modal para anular un abono con motivo (soft-delete con historial).
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatMoney } from '@/lib/budget-math';
import { formatAgreementDate } from '@/lib/payment-agreements';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import type { PaymentRecord } from '../types';

export interface PaymentVoidModalProps {
  visible: boolean;
  payment: PaymentRecord | null;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  testID?: string;
}

export function PaymentVoidModal({
  visible,
  payment,
  onClose,
  onConfirm,
  testID = 'payment-void-modal',
}: PaymentVoidModalProps) {
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setReason('');
      setErrorMsg('');
      setSaving(false);
    }
    wasVisible.current = visible;
  }, [visible]);

  if (!visible || !payment) return null;

  const handleConfirm = async () => {
    const clean = reason.trim();
    if (!clean) {
      setErrorMsg('Ingresa el motivo de la anulación.');
      return;
    }
    if (clean.length > 200) {
      setErrorMsg('El motivo no puede superar 200 caracteres.');
      return;
    }
    if (saving) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await onConfirm(clean);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo anular el abono.');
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
            <View style={styles.titleRow}>
              <Ionicons name="ban-outline" size={20} color={Colors.danger} />
              <Text style={styles.title}>Anular Abono</Text>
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

          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>
              {payment.method} · {formatAgreementDate(payment.date)}
            </Text>
            <Text style={styles.summaryAmount}>{formatMoney(payment.amount)}</Text>
          </View>

          <Text style={styles.hint}>
            El abono anulado dejará de sumar al cobrado y al saldo pendiente, pero quedará en el
            historial con su motivo.
          </Text>

          <Input
            label="Motivo de la anulación"
            required
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Ej: Registro duplicado"
            testID={`${testID}-reason`}
          />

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
              label="Anular Abono"
              variant="danger"
              size="md"
              loading={saving}
              icon={<Ionicons name="trash-outline" size={17} color={Colors.textInverse} />}
              onPress={handleConfirm}
              style={{ flex: 1.5 }}
              testID={`${testID}-submit`}
            />
          </View>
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
    maxWidth: 480,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    ...Shadows.modal,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  closeBtn: {
    padding: Spacing.xs,
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: 4,
  },
  summaryText: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  summaryAmount: {
    ...Typography.title,
    color: Colors.secondary,
  },
  hint: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
    marginBottom: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
