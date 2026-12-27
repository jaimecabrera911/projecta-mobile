// Campana del encabezado: avisos de firmas, comentarios del cliente y pendientes de aprobación.
import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useProjectStore } from '@/stores/project-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { notificationsApi, type AppNotification } from './api';

const REFRESH_MS = 60_000;

export function NotificationsBell() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(() => {
    notificationsApi
      .list()
      .then((res) => {
        setItems(res.items ?? []);
        setUnread(res.unread ?? 0);
      })
      .catch(() => undefined); // sin red se conserva lo último visto
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const openItem = (item: AppNotification) => {
    setOpen(false);
    void notificationsApi.read(item.id).then(refresh, () => undefined);
    if (item.entityType === 'budget') {
      router.push(`/budgets/${item.entityId}`);
    } else if (item.entityType === 'expense' || item.type === 'expense_pending' || item.type.startsWith('change_order')) {
      useProjectStore.getState().setActiveProjectId(item.projectId ?? item.entityId);
      router.push('/costing');
    } else {
      router.push(`/projects/${item.entityId}`);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={styles.bell}
        onPress={() => {
          setOpen(true);
          refresh();
        }}
        accessibilityRole="button"
        accessibilityLabel={unread ? `Avisos, ${unread} sin leer` : 'Avisos'}
        testID="header-notifications"
      >
        <Ionicons name="notifications-outline" size={22} color={Colors.secondary} />
        {unread > 0 && (
          <View style={styles.dot}>
            <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        )}
      </TouchableOpacity>
      {open && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar avisos" />
          <View style={styles.panel} testID="notifications-panel">
            <View style={styles.head}>
              <Text style={styles.title}>Avisos</Text>
              {unread > 0 && (
                <TouchableOpacity
                  style={styles.link}
                  onPress={() => void notificationsApi.readAll().then(refresh, () => undefined)}
                  testID="notifications-read-all"
                >
                  <Text style={styles.linkText}>Marcar como leídos</Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView>
              {items.length === 0 && <Text style={styles.body}>No tienes avisos.</Text>}
              {items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.item, !item.readAt && styles.itemUnread]}
                  onPress={() => openItem(item)}
                  testID={`notification-${item.id}`}
                >
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.body}>{item.body}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 6,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.dangerDark,
  },
  dotText: { ...Typography.caption, color: Colors.surface },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: Colors.backdrop },
  panel: {
    width: '92%',
    maxWidth: 480,
    maxHeight: '75%',
    alignSelf: 'center',
    marginTop: 72,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...Typography.title, color: Colors.secondary },
  link: { minHeight: 48, justifyContent: 'center' },
  linkText: { ...Typography.bodyBold, color: Colors.info },
  item: { minHeight: 48, padding: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  itemUnread: { backgroundColor: Colors.surfaceSubtle },
  itemTitle: { ...Typography.bodyBold, color: Colors.text },
  body: { ...Typography.body, color: Colors.textSecondary },
});
