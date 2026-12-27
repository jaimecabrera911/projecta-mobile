// Gasto libre de una sección, sin partida. El comprobante es obligatorio (RN-003).
import { PaymentMethodSelect } from '@/features/treasury/components/PaymentMethodSelect';
import { AttachmentsField } from './AttachmentsField';
import { uploadAttachments, type Attachment } from '../attachments';
import { SupplierSelect } from '@/features/suppliers/components/SupplierSelect';
import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SelectChip } from '@/components/ui/SelectChip';
import { toLocalDate } from '@/lib/date';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { generateUuidV4 } from '@/lib/uuid';
import { useAuthStore } from '@/stores/auth-store';
import { useCostingStore, type ExpenseCategory } from '@/stores/costing-store';
import { sectionStyles as styles } from './section-styles';

const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'material', label: 'Material' },
  { value: 'labor', label: 'Mano de obra' },
  { value: 'equipment', label: 'Equipo' },
  { value: 'subcontract', label: 'Subcontrato' },
];

export function QuickExpenseForm({ projectId, chapterId, sectionName }: { projectId: string; chapterId: string; sectionName: string }) {
  const userName = useAuthStore((s) => s.user?.name) || 'Usuario';
  const create = useCostingStore((s) => s.createExpenseRemote);
  const [concept, setConcept] = useState('');
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('material');
  const [files, setFiles] = useState<Attachment[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Un mismo intento conserva su id: reintentar no duplica el gasto.
  const requestId = useRef('');
  const value = Number(amount.replace(/\D/g, ''));
  const complete = Boolean(concept.trim() && vendor.trim() && value > 0 && files.length);

  const save = async () => {
    if (!complete || saving) return;
    setSaving(true);
    requestId.current ||= generateUuidV4();
    try {
      const [receiptUrl, ...attachmentUrls] = await uploadAttachments(projectId, files);
      const saved = await create(projectId, {
        chapterId,
        concept: concept.trim(),
        vendor: vendor.trim(),
        category,
        registeredBy: userName,
        amount: value,
        quantity: 1,
        unit: 'un',
        unitPrice: value,
        taxPercentage: 0,
        receiptUrl,
        ...(attachmentUrls.length ? { attachmentUrls } : {}),
        ...(supplierId ? { supplierId } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        date: toLocalDate(),
        clientRequestId: requestId.current,
      });
      requestId.current = '';
      setConcept('');
      setVendor('');
      setAmount('');
      setFiles([]);
      setSupplierId(null);
      setPaymentMethod('');
      notify(saved.approval_status === 'pending' ? 'Gasto guardado: supera el presupuesto y queda por aprobar.' : 'Gasto guardado.', 'success');
    } catch (err) {
      notify(`No se guardó el gasto. ${errorMessage(err)}`, 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.form} testID={`costing-quick-expense-${chapterId}`}>
      <View style={styles.formHead}>
        <Text style={styles.expenseTitle}>Crear gasto libre en {sectionName}</Text>
        <Text style={styles.note}>Suma directo al gastado de la sección sin vincularse a una partida</Text>
      </View>
      <View style={styles.formRow}>
        <Input testID={`costing-quick-concept-${chapterId}`} label="Concepto / Descripción" value={concept} onChangeText={setConcept} placeholder="Ej. Señalización provisional" containerStyle={styles.fieldWide} />
        <View style={styles.field}>
          <SupplierSelect
            testID={`costing-quick-vendor-${chapterId}`}
            supplierId={supplierId}
            vendor={vendor}
            onChange={(id, name) => {
              setSupplierId(id);
              setVendor(name);
            }}
          />
        </View>
        <Input testID={`costing-quick-amount-${chapterId}`} label="Monto ($)" value={amount} onChangeText={setAmount} placeholder="45.000" keyboardType="number-pad" containerStyle={styles.field} />
      </View>
      <SelectChip testID={`costing-quick-category-${chapterId}`} options={CATEGORIES} selectedValue={category} onSelect={(v) => setCategory(v as ExpenseCategory)} scrollable />
      <PaymentMethodSelect value={paymentMethod} onChange={setPaymentMethod} testID={`costing-quick-method-${chapterId}`} />
      <AttachmentsField testID={`costing-quick-attachments-${chapterId}`} items={files} onChange={setFiles} />
      <View style={styles.formActions}>
        <Button testID={`costing-quick-save-${chapterId}`} label="Guardar" variant="success" size="md" loading={saving} disabled={!complete || saving} onPress={() => void save()} style={styles.save} />
      </View>
    </View>
  );
}
