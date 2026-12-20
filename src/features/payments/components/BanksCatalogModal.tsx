// Modal de gestión del catálogo de bancos del tenant.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { createBank, deleteBank, listBanks, updateBank } from '../api';
import type { Bank } from '../types';

export interface BanksCatalogModalProps {
  visible: boolean;
  canManage: boolean;
  onClose: () => void;
  testID?: string;
}

export function BanksCatalogModal({
  visible,
  canManage,
  onClose,
  testID = 'banks-catalog-modal',
}: BanksCatalogModalProps) {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const wasVisible = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBanks(await listBanks());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los bancos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setNewName('');
      setEditingId(null);
      setDeletingId(null);
      setError(null);
      void load();
    }
    wasVisible.current = visible;
  }, [visible, load]);

  if (!visible) return null;

  const runAction = async (action: () => Promise<void>, fallbackMessage: string) => {
    setSaving(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = () => {
    const clean = newName.trim();
    if (clean.length < 2) {
      setError('Escribe al menos 2 caracteres para el nombre del banco.');
      return;
    }
    void runAction(async () => {
      await createBank(clean);
      setNewName('');
      await load();
    }, 'No se pudo crear el banco.');
  };

  const handleSaveEdit = (bank: Bank) => {
    const clean = editName.trim();
    if (clean.length < 2) {
      setError('Escribe al menos 2 caracteres para el nombre del banco.');
      return;
    }
    void runAction(async () => {
      await updateBank(bank.id, { name: clean, isActive: bank.isActive });
      setEditingId(null);
      setEditName('');
      await load();
    }, 'No se pudo actualizar el banco.');
  };

  const handleToggleActive = (bank: Bank) => {
    void runAction(async () => {
      await updateBank(bank.id, { name: bank.name, isActive: !bank.isActive });
      await load();
    }, 'No se pudo cambiar el estado del banco.');
  };

  const handleDelete = (bank: Bank) => {
    void runAction(async () => {
      await deleteBank(bank.id);
      setDeletingId(null);
      await load();
    }, 'No se pudo eliminar el banco.');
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
                <Ionicons name="business-outline" size={20} color={Colors.primary} />
                <Text style={styles.title}>Catálogo de Bancos</Text>
              </View>
              <Text style={styles.subtitle}>
                Bancos disponibles para registrar abonos de transferencia, consignación, tarjeta o
                cheque.
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Cerrar catálogo de bancos"
              testID={`${testID}-close-btn`}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {canManage ? (
              <View style={styles.addBox}>
                <Input
                  label="Nuevo banco"
                  value={newName}
                  onChangeText={(text) => {
                    setNewName(text);
                    if (error) setError(null);
                  }}
                  placeholder="Ej. Banco de Bogotá"
                  testID={`${testID}-new-input`}
                />
                <Button
                  label={saving ? 'Guardando...' : 'Agregar banco'}
                  variant="primary"
                  size="md"
                  loading={saving}
                  icon={<Ionicons name="add" size={18} color={Colors.textInverse} />}
                  onPress={handleCreate}
                  testID={`${testID}-new-submit`}
                />
              </View>
            ) : null}

            {error ? (
              <Text style={styles.errorText} testID={`${testID}-error`}>
                {error}
              </Text>
            ) : null}

            {loading && banks.length === 0 ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>Cargando bancos...</Text>
              </View>
            ) : null}

            {banks.map((bank) => {
              const isEditing = editingId === bank.id;
              const isDeleting = deletingId === bank.id;
              return (
                <View
                  key={bank.id}
                  style={styles.bankRow}
                  testID={`${testID}-row-${bank.id}`}
                >
                  {isEditing ? (
                    <View style={styles.editBox}>
                      <Input
                        value={editName}
                        onChangeText={setEditName}
                        placeholder="Nombre del banco"
                        testID={`${testID}-edit-input-${bank.id}`}
                      />
                      <View style={styles.editActions}>
                        <Button
                          label="Cancelar"
                          variant="outline"
                          size="md"
                          onPress={() => {
                            setEditingId(null);
                            setEditName('');
                          }}
                          style={{ flex: 1 }}
                        />
                        <Button
                          label="Guardar"
                          variant="primary"
                          size="md"
                          loading={saving}
                          onPress={() => handleSaveEdit(bank)}
                          style={{ flex: 1 }}
                          testID={`${testID}-edit-save-${bank.id}`}
                        />
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.bankInfo}>
                        <View style={styles.bankNameRow}>
                          <Text style={styles.bankName}>{bank.name}</Text>
                          {!bank.isActive ? (
                            <Badge label="Inactivo" variant="neutral" size="sm" />
                          ) : null}
                        </View>
                        {isDeleting ? (
                          <Text style={styles.deleteHint}>
                            ¿Eliminar este banco? No debe tener abonos asociados.
                          </Text>
                        ) : null}
                      </View>

                      {canManage ? (
                        <View style={styles.actions}>
                          {isDeleting ? (
                            <>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => setDeletingId(null)}
                                accessibilityLabel="Cancelar eliminación"
                                testID={`${testID}-delete-cancel-${bank.id}`}
                              >
                                <Ionicons name="close" size={18} color={Colors.textSecondary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => handleDelete(bank)}
                                disabled={saving}
                                accessibilityLabel={`Confirmar eliminar ${bank.name}`}
                                testID={`${testID}-delete-confirm-${bank.id}`}
                              >
                                <Ionicons name="trash" size={18} color={Colors.danger} />
                              </TouchableOpacity>
                            </>
                          ) : (
                            <>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => {
                                  setEditingId(bank.id);
                                  setEditName(bank.name);
                                  setDeletingId(null);
                                }}
                                accessibilityLabel={`Editar ${bank.name}`}
                                testID={`${testID}-edit-${bank.id}`}
                              >
                                <Ionicons name="create-outline" size={18} color={Colors.secondary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => handleToggleActive(bank)}
                                disabled={saving}
                                accessibilityLabel={
                                  bank.isActive ? `Desactivar ${bank.name}` : `Activar ${bank.name}`
                                }
                                testID={`${testID}-toggle-${bank.id}`}
                              >
                                <Ionicons
                                  name={bank.isActive ? 'pause-circle-outline' : 'play-circle-outline'}
                                  size={18}
                                  color={bank.isActive ? Colors.warningDark : Colors.successDark}
                                />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => setDeletingId(bank.id)}
                                accessibilityLabel={`Eliminar ${bank.name}`}
                                testID={`${testID}-delete-${bank.id}`}
                              >
                                <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      ) : null}
                    </>
                  )}
                </View>
              );
            })}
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
    maxWidth: 560,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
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
  addBox: {
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
    marginBottom: Spacing.sm,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.xs,
    minHeight: 56,
  },
  bankInfo: {
    flex: 1,
    gap: 2,
  },
  bankNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  bankName: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.text,
  },
  deleteHint: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.dangerDark,
  },
  editBox: {
    flex: 1,
  },
  editActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
  },
});
