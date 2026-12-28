// src/app/clients/[id].tsx
// Ficha de detalle de Cliente: datos generales, contactos y tratos asociados (/crm/clients/{id}).
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Modal,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  crmApi,
  formatCents,
  type CreateContactRequest,
  type CrmClient,
  type CrmContact,
  type CrmDeal,
  type UpdateClientRequest,
} from '@/lib/crm-api';
import { useCrmStore, getCrmErrorMessage } from '@/stores/crm-store';
import { useAuthStore } from '@/stores/auth-store';
import { BACKEND_TO_LEAD_STAGE, LEAD_STAGES_CONFIG } from '@/stores/lead-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { Badge, Button, Card, Toast, XStack } from '@/components/ui';
import { ClientFormModal } from '@/features/clients/components/ClientFormModal';
import { AddContactModal } from '@/features/clients/components/AddContactModal';
import { safeBack } from '@/lib/navigation';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const canViewClients = hasPermission('crm.clients.view');
  const canManageClients = hasPermission('crm.clients.manage');
  const canViewDeals = hasPermission('crm.deals.view');

  const branches = useCrmStore((s) => s.branches);
  const updateClientInStore = useCrmStore((s) => s.updateClient);
  const addClientContact = useCrmStore((s) => s.addClientContact);
  const deleteClientContact = useCrmStore((s) => s.deleteClientContact);

  const [client, setClient] = useState<CrmClient | null>(null);
  const [deals, setDeals] = useState<CrmDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<CrmContact | null>(null);
  const [deletingContact, setDeletingContact] = useState(false);

  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'info' | 'warning' | 'danger'>('success');

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'danger' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
  };

  const loadClientDetail = useCallback(async () => {
    if (!id || !UUID_REGEX.test(id) || !canViewClients) {
      if (id && !UUID_REGEX.test(id)) {
        setErrorMsg('El identificador del cliente no es válido.');
      }
      setLoading(false);
      return;
    }
    setErrorMsg(null);
    try {
      const [clientDetail, dealsRes] = await Promise.all([
        crmApi.getClient(id),
        canViewDeals
          ? crmApi.listDeals({ clientId: id, limit: 50 }).catch(() => ({ data: [] as CrmDeal[] }))
          : Promise.resolve({ data: [] as CrmDeal[] }),
      ]);
      setClient(clientDetail);
      setDeals(dealsRes.data || []);
    } catch (err) {
      setErrorMsg(getCrmErrorMessage(err, 'No se pudo cargar la ficha del cliente.'));
    } finally {
      setLoading(false);
    }
  }, [id, canViewClients, canViewDeals]);

  useFocusEffect(
    useCallback(() => {
      void loadClientDetail();
    }, [loadClientDetail])
  );

  const handleUpdateClient = async (clientId: string, payload: UpdateClientRequest) => {
    const updated = await updateClientInStore(clientId, payload);
    setClient((prev) => (prev ? { ...prev, ...updated, contacts: updated.contacts ?? prev.contacts } : updated));
    showToast('Datos del cliente actualizados', 'success');
  };

  const handleAddContact = async (payload: CreateContactRequest) => {
    if (!client) return;
    await addClientContact(client.id, payload);
    await loadClientDetail();
    showToast('Contacto agregado al cliente', 'success');
  };

  const handleConfirmDeleteContact = async () => {
    if (!client || !contactToDelete || deletingContact) return;
    setDeletingContact(true);
    try {
      await deleteClientContact(client.id, contactToDelete.id);
      setContactToDelete(null);
      await loadClientDetail();
      showToast('Contacto eliminado', 'info');
    } catch (err) {
      showToast(getCrmErrorMessage(err, 'No se pudo eliminar el contacto.'), 'danger');
    } finally {
      setDeletingContact(false);
    }
  };

  const handleCall = (phone?: string | null) => {
    const clean = (phone || '').replace(/[^\d+]/g, '');
    if (!clean) {
      showToast('No hay teléfono disponible', 'warning');
      return;
    }
    Linking.openURL(`tel:${clean}`).catch(() => {
      showToast('No se pudo abrir la aplicación de teléfono', 'warning');
    });
  };

  const handleWhatsApp = (phone?: string | null, name?: string) => {
    const clean = (phone || '').replace(/[^\d]/g, '');
    if (!clean) {
      showToast('No hay WhatsApp disponible', 'warning');
      return;
    }
    const msg = encodeURIComponent(
      `Hola ${name || ''}, te contactamos de ObraFlow.`
    );
    Linking.openURL(`https://wa.me/${clean}?text=${msg}`).catch(() => {
      showToast('No se pudo abrir WhatsApp', 'warning');
    });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.centerText}>Cargando ficha del cliente...</Text>
      </View>
    );
  }

  if (errorMsg || !client) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="alert-circle-outline" size={40} color={Colors.danger} />
        <Text style={styles.errorTitle}>{errorMsg || 'Cliente no encontrado'}</Text>
        <Button label="Volver a Clientes" variant="outline" onPress={() => safeBack('/clients' as any)} />
      </View>
    );
  }

  const contacts = client.contacts || [];
  const mainPhone = client.phone || client.primaryContact?.phone || '';
  const mainEmail = client.email || client.primaryContact?.email || '';

  return (
    <View style={styles.container} testID="client-detail-screen">
      {/* Cabecera */}
      <XStack style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack('/clients' as any)}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Volver a clientes"
          testID="client-detail-back-btn"
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {client.name}
          </Text>
          <Text style={styles.headerSubtitle}>
            {client.branch?.name ? `${client.branch.name} · ` : ''}
            {client.status === 'archived' ? 'Archivado' : 'Activo'}
          </Text>
        </View>

        {canManageClients && (
          <TouchableOpacity
            onPress={() => setEditModalVisible(true)}
            style={styles.editHeaderBtn}
            accessibilityRole="button"
            accessibilityLabel="Editar cliente"
            testID="client-detail-edit-btn"
          >
            <Ionicons name="create-outline" size={19} color={Colors.primaryHover} />
            <Text style={styles.editHeaderText}>Editar</Text>
          </TouchableOpacity>
        )}
      </XStack>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Información general */}
        <Card elevated={false} style={styles.sectionCard}>
          <XStack style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Información Comercial</Text>
            {client.taxId ? (
              <Badge label={`NIT: ${client.taxId}`} variant="neutral" size="sm" />
            ) : null}
          </XStack>

          <View style={styles.infoRows}>
            <XStack style={styles.infoRow}>
              <Ionicons name="call-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoText}>{mainPhone || 'Sin teléfono registrado'}</Text>
            </XStack>
            <XStack style={styles.infoRow}>
              <Ionicons name="mail-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoText}>{mainEmail || 'Sin correo electrónico'}</Text>
            </XStack>
            <XStack style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color={Colors.textMuted} />
              <Text style={styles.infoText}>
                {[client.address, client.city].filter(Boolean).join(', ') || 'Sin dirección'}
              </Text>
            </XStack>
            {client.notes ? (
              <View style={styles.notesBox}>
                <Text style={styles.notesLabel}>Notas</Text>
                <Text style={styles.notesText}>{client.notes}</Text>
              </View>
            ) : null}
          </View>

          <XStack style={styles.quickContactActions}>
            <Button
              label="WhatsApp"
              variant="outline"
              size="md"
              disabled={!mainPhone}
              icon={<Ionicons name="logo-whatsapp" size={17} color={Colors.successMuted} />}
              onPress={() => handleWhatsApp(mainPhone, client.name)}
              style={styles.quickBtn}
              testID="client-detail-whatsapp-btn"
            />
            <Button
              label="Llamar"
              variant="outline"
              size="md"
              disabled={!mainPhone}
              icon={<Ionicons name="call-outline" size={17} color={Colors.secondary} />}
              onPress={() => handleCall(mainPhone)}
              style={styles.quickBtn}
              testID="client-detail-call-btn"
            />
          </XStack>
        </Card>

        {/* Contactos */}
        <Card elevated={false} style={styles.sectionCard}>
          <XStack style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Contactos ({contacts.length})</Text>
            {canManageClients && (
              <TouchableOpacity
                onPress={() => setContactModalVisible(true)}
                style={styles.inlineAddBtn}
                accessibilityRole="button"
                accessibilityLabel="Agregar contacto"
                testID="client-detail-add-contact-btn"
              >
                <Ionicons name="add" size={16} color={Colors.primaryHover} />
                <Text style={styles.inlineAddText}>Agregar</Text>
              </TouchableOpacity>
            )}
          </XStack>

          {contacts.length === 0 ? (
            <Text style={styles.emptySectionText}>
              No hay contactos adicionales registrados para este cliente.
            </Text>
          ) : (
            <View style={styles.listStack}>
              {contacts.map((ct) => (
                <View key={ct.id} style={styles.contactItem} testID={`client-contact-${ct.id}`}>
                  <View style={styles.contactInfo}>
                    <XStack style={styles.contactNameRow}>
                      <Text style={styles.contactName}>{ct.name}</Text>
                      {ct.isPrimary && <Badge label="Principal" variant="primary" size="sm" />}
                    </XStack>
                    {ct.jobTitle ? (
                      <Text style={styles.contactMeta}>{ct.jobTitle}</Text>
                    ) : null}
                    {ct.phone ? <Text style={styles.contactMeta}>{ct.phone}</Text> : null}
                    {ct.email ? <Text style={styles.contactMeta}>{ct.email}</Text> : null}
                    {ct.address ? <Text style={styles.contactMeta}>{ct.address}</Text> : null}
                  </View>

                  {canManageClients && (
                    <TouchableOpacity
                      onPress={() => setContactToDelete(ct)}
                      style={styles.deleteContactBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar contacto ${ct.name}`}
                      testID={`client-contact-delete-${ct.id}`}
                    >
                      <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Tratos y Oportunidades */}
        {canViewDeals && (
          <Card elevated={false} style={styles.sectionCard}>
            <XStack style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Tratos y Obras ({deals.length})</Text>
            </XStack>

            {deals.length === 0 ? (
              <Text style={styles.emptySectionText}>
                Este cliente todavía no tiene tratos asociados en el CRM.
              </Text>
            ) : (
              <View style={styles.listStack}>
                {deals.map((deal) => {
                  const uiStage = BACKEND_TO_LEAD_STAGE[deal.stage] || 'new';
                  const stageMeta = LEAD_STAGES_CONFIG[uiStage];
                  return (
                    <View key={deal.id} style={styles.dealItem} testID={`client-deal-${deal.id}`}>
                      <XStack style={styles.dealTopRow}>
                        <Text style={styles.dealTitle} numberOfLines={2}>
                          {deal.title}
                        </Text>
                        <View style={[styles.stagePill, { backgroundColor: stageMeta.bg }]}>
                          <Text style={[styles.stagePillText, { color: stageMeta.color }]}>
                            {stageMeta.label}
                          </Text>
                        </View>
                      </XStack>

                      <XStack style={styles.dealMetaRow}>
                        <Text style={styles.dealValue}>
                          {deal.estimatedValue > 0
                            ? formatCents(deal.estimatedValue, deal.currency)
                            : 'Por cotizar'}
                        </Text>
                        {deal.visitDate ? (
                          <Text style={styles.dealMetaText}>Visita: {deal.visitDate}</Text>
                        ) : null}
                        {(deal.visitPhotosCount ?? 0) > 0 ? (
                          <Text style={styles.dealMetaText}>
                            {deal.visitPhotosCount} fotos
                          </Text>
                        ) : null}
                      </XStack>

                      <XStack style={styles.dealActions}>
                        <TouchableOpacity
                          onPress={() => router.push(`/leads/${deal.id}/visit` as any)}
                          style={styles.dealActionBtn}
                          accessibilityRole="button"
                          accessibilityLabel={`Abrir levantamiento técnico de ${deal.title}`}
                          testID={`client-deal-visit-${deal.id}`}
                        >
                          <Ionicons name="camera-outline" size={16} color={Colors.primaryHover} />
                          <Text style={styles.dealActionText}>Levantamiento</Text>
                        </TouchableOpacity>
                      </XStack>
                    </View>
                  );
                })}
              </View>
            )}
          </Card>
        )}
      </ScrollView>

      {/* Modales */}
      <ClientFormModal
        visible={editModalVisible}
        client={client}
        branches={branches}
        onClose={() => setEditModalVisible(false)}
        onCreate={async () => undefined}
        onUpdate={handleUpdateClient}
      />

      <AddContactModal
        visible={contactModalVisible}
        onClose={() => setContactModalVisible(false)}
        onSubmit={handleAddContact}
      />

      {/* Confirmación de eliminación de contacto */}
      <Modal
        visible={Boolean(contactToDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setContactToDelete(null)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmCard} testID="delete-contact-confirm-modal">
            <Text style={styles.confirmTitle}>Eliminar contacto</Text>
            <Text style={styles.confirmBody}>
              ¿Seguro que deseas eliminar a {contactToDelete?.name} de la ficha de {client.name}?
            </Text>
            <XStack style={styles.confirmActions}>
              <Button
                label="Cancelar"
                variant="outline"
                size="md"
                onPress={() => setContactToDelete(null)}
                disabled={deletingContact}
                style={styles.confirmBtn}
              />
              <Button
                label={deletingContact ? 'Eliminando...' : 'Eliminar'}
                variant="danger"
                size="md"
                loading={deletingContact}
                disabled={deletingContact}
                onPress={handleConfirmDeleteContact}
                style={styles.confirmBtn}
                testID="delete-contact-confirm-btn"
              />
            </XStack>
          </View>
        </View>
      </Modal>

      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        onDismiss={() => setToastVisible(false)}
        testID="client-detail-toast"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  centerText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  errorTitle: {
    ...Typography.title,
    color: Colors.text,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md + 4,
    paddingBottom: Spacing.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.headline,
    fontSize: 18,
    color: Colors.text,
  },
  headerSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  editHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
  },
  editHeaderText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 40,
  },
  sectionCard: {
    padding: Spacing.md,
    gap: Spacing.sm + 4,
  },
  sectionHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  infoRows: {
    gap: Spacing.sm,
  },
  infoRow: {
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  notesBox: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 3,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  notesText: {
    fontSize: 13.5,
    color: Colors.text,
    lineHeight: 19,
  },
  quickContactActions: {
    gap: Spacing.sm,
    paddingTop: 4,
  },
  quickBtn: {
    flex: 1,
  },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
  },
  inlineAddText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  emptySectionText: {
    fontSize: 13.5,
    color: Colors.textMuted,
  },
  listStack: {
    gap: Spacing.sm,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  contactInfo: {
    flex: 1,
    gap: 2,
  },
  contactNameRow: {
    alignItems: 'center',
    gap: 6,
  },
  contactName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.text,
  },
  contactMeta: {
    fontSize: 12.5,
    color: Colors.textSecondary,
  },
  deleteContactBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealItem: {
    backgroundColor: Colors.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm + 4,
    gap: Spacing.xs + 4,
  },
  dealTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  dealTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.text,
  },
  stagePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  stagePillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  dealMetaRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  dealValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.successDark,
  },
  dealMetaText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  dealActions: {
    paddingTop: 4,
  },
  dealActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
  },
  dealActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryHover,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: Colors.backdrop,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  confirmCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  confirmTitle: {
    ...Typography.title,
    color: Colors.text,
  },
  confirmBody: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  confirmActions: {
    gap: Spacing.sm,
  },
  confirmBtn: {
    flex: 1,
  },
});
