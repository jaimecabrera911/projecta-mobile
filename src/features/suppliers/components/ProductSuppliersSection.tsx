// src/features/suppliers/components/ProductSuppliersSection.tsx
// Muestra los proveedores que ofrecen un mismo insumo o acabado, ordenados por preferido / menor precio.
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supplierApi, type SupplierOffering } from '@/lib/supplier-api';
import { useAuthStore } from '@/stores/auth-store';
import { OfferingFormModal } from './OfferingFormModal';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

interface ProductSuppliersSectionProps {
  itemType: 'catalog' | 'finish';
  itemId: string;
}

export function ProductSuppliersSection({
  itemType,
  itemId,
}: ProductSuppliersSectionProps) {
  const canManage = useAuthStore((s) => s.hasPermission('projects.create'));
  const [offerings, setOfferings] = useState<SupplierOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    const request =
      itemType === 'catalog' ? supplierApi.listByCatalogItem(itemId) : supplierApi.listByFinishItem(itemId);
    request
      .then((res) => alive && setOfferings(res.data || []))
      .catch(() => alive && setOfferings([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [itemId, itemType, version]);

  const openWhatsApp = (phone?: string) => {
    if (!phone) return;
    const digits = phone.replace(/[^\d]/g, '');
    if (!digits) return;
    const full = digits.length === 10 ? `57${digits}` : digits;
    void Linking.openURL(`https://wa.me/${full}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Proveedores que lo ofrecen ({offerings.length})</Text>
        {canManage && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setModalOpen(true)}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={18} color={Colors.primary} />
            <Text style={styles.addBtnText}>Vincular</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <Text style={styles.empty}>Cargando proveedores...</Text>
      ) : offerings.length === 0 ? (
        <Text style={styles.empty}>
          Aún no hay proveedores vinculados a este producto.
        </Text>
      ) : (
        <View style={styles.list}>
          {offerings.map((o) => (
            <View key={o.id} style={styles.card}>
              <View style={styles.cardMain}>
                <View style={styles.nameRow}>
                  {o.isPreferred && (
                    <Ionicons name="star" size={15} color={Colors.primary} />
                  )}
                  <Text style={styles.supName}>{o.supplierName || 'Proveedor'}</Text>
                </View>
                <Text style={styles.meta}>
                  {[
                    o.supplierSku ? `Ref: ${o.supplierSku}` : null,
                    o.leadTimeDays !== undefined ? `${o.leadTimeDays} días entrega` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Sin condiciones adicionales'}
                </Text>
              </View>

              <View style={styles.cardRight}>
                {o.unitPrice !== undefined && (
                  <Text style={styles.price}>
                    ${o.unitPrice.toLocaleString('es-CO')}
                  </Text>
                )}
                {o.supplierPhone && (
                  <TouchableOpacity
                    style={styles.waBtn}
                    onPress={() => openWhatsApp(o.supplierPhone)}
                    accessibilityLabel={`Contactar por WhatsApp a ${o.supplierName}`}
                  >
                    <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      <OfferingFormModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={load}
        fixedCatalogItemId={itemType === 'catalog' ? itemId : undefined}
        fixedFinishItemId={itemType === 'finish' ? itemId : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.title,
    color: Colors.text,
  },
  addBtn: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radii.sm,
    backgroundColor: Colors.primaryLight,
  },
  addBtnText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.primary,
  },
  empty: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  list: {
    gap: Spacing.xs,
  },
  card: {
    minHeight: 48,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMain: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  supName: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.text,
  },
  meta: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  price: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.secondary,
  },
  waBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCFCE7',
  },
});
