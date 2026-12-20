import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text as NativeText, useWindowDimensions } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import { canAccessAdminPanel, isPlatformSuperAdminContext, useAuthStore } from '@/stores/auth-store';
import { Colors, Radii, Spacing } from '@/theme/tokens';

const navigationItems = [
  { name: 'index', label: 'CRM', icon: 'people-outline', activeIcon: 'people', href: '/(tabs)' },
  { name: 'clients', label: 'Clientes', icon: 'person-outline', activeIcon: 'person', href: '/clients' },
  { name: 'projects', label: 'Proyectos', icon: 'folder-outline', activeIcon: 'folder', href: '/projects' },
  { name: 'designs', label: 'Diseño', icon: 'shapes-outline', activeIcon: 'shapes', href: '/(tabs)/designs' },
  { name: 'budgets', label: 'Presupuestos', icon: 'calculator-outline', activeIcon: 'calculator', href: '/(tabs)/budgets' },
  { name: 'payments', label: 'Cobros', icon: 'cash-outline', activeIcon: 'cash', href: '/payments' },
  { name: 'schedule', label: 'Cronograma', icon: 'calendar-outline', activeIcon: 'calendar', href: '/(tabs)/schedule' },
  { name: 'daily-logs', label: 'Bitácora', icon: 'camera-outline', activeIcon: 'camera', href: '/(tabs)/daily-logs' },
  { name: 'timeclock', label: 'Horas', icon: 'time-outline', activeIcon: 'time', href: '/(tabs)/timeclock' },
  { name: 'costing', label: 'Costos', icon: 'business-outline', activeIcon: 'business', href: '/(tabs)/costing' },
  { name: 'platform', label: 'Admin', icon: 'shield-checkmark-outline', activeIcon: 'shield-checkmark', href: '/(tabs)/platform' },
] as const;

function NavigationItems({ onSelect, collapsed = false }: { onSelect?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { view } = useGlobalSearchParams<{ view?: string }>();
  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const [catalogOpen, setCatalogOpen] = useState(
    pathname === '/catalog' ||
      pathname === '/designs/catalog' ||
      pathname === '/suppliers' ||
      pathname === '/procurement' ||
      (pathname === '/budgets' && view === 'catalog')
  );
  const isPlatformContext = isPlatformSuperAdminContext(user, activeTenant);
  const canViewClients = hasPermission('crm.clients.view');
  const canViewDeals = hasPermission('crm.deals.view') || hasPermission('crm.activities.view');
  const canViewDesigns = hasPermission('designs.view');
  const canViewBudgets = hasPermission('budgets.view');
  const canViewPayments = hasPermission('payments.view');
  const canViewProjects = hasPermission('projects.view');
  const canViewSchedule = canViewProjects && hasPermission('schedule.view');
  const canViewDailyLogs = canViewProjects && hasPermission('dailylogs.view');
  const canViewCosting = canViewProjects && hasPermission('costing.view');
  const canViewCatalog = hasPermission('catalog.view');
  const canViewAnyCatalog = !isPlatformContext && (canViewCatalog || canViewDesigns || canViewProjects);
  const items = navigationItems.filter((item) => {
    if (isPlatformContext) return item.name === 'platform';
    if (item.name === 'index') return canViewDeals;
    if (item.name === 'clients') return canViewClients;
    if (item.name === 'projects') return canViewProjects;
    if (item.name === 'designs') return canViewDesigns;
    if (item.name === 'budgets') return canViewBudgets;
    if (item.name === 'payments') return canViewPayments;
    if (item.name === 'schedule') return canViewSchedule;
    if (item.name === 'daily-logs') return canViewDailyLogs;
    if (item.name === 'timeclock') return hasPermission('timeclock.clock') || hasPermission('timeclock.approve');
    if (item.name === 'costing') return canViewCosting;
    if (item.name === 'platform') return canAccessAdminPanel(user, activeTenant);
    return true;
  });

  const renderItem = (item: (typeof items)[number]) => {
    const selected = item.name === 'index'
      ? pathname === '/' || pathname.startsWith('/leads/')
      : (pathname === `/${item.name}` || pathname.startsWith(`/${item.name}/`) ||
          (item.name === 'budgets' && pathname.startsWith('/proposals/')) ||
          (item.name === 'costing' && (pathname.startsWith('/expenses/') || pathname.startsWith('/change-orders/')))) &&
        !(item.name === 'budgets' && pathname === '/budgets' && view === 'catalog') &&
        !(item.name === 'designs' && pathname === '/designs/catalog');
    return (
          <Pressable
            key={item.name}
            testID={`sidebar-${item.name}`}
            accessibilityRole="button"
            accessibilityLabel={`Ir a ${item.label}`}
            accessibilityState={{ selected }}
            onPress={() => {
              onSelect?.();
              if (item.name === 'budgets') {
                router.navigate({ pathname: '/(tabs)/budgets', params: { view: 'budgets' } });
              } else {
                router.navigate(item.href);
              }
            }}
            style={[styles.item, collapsed && styles.collapsedItem, selected && styles.selectedItem]}
          >
            <Ionicons name={selected ? item.activeIcon : item.icon} size={22} color={selected ? Colors.primaryHover : Colors.textSecondary} />
            {!collapsed && <Text style={[styles.itemLabel, selected && styles.selectedLabel]}>{item.label}</Text>}
          </Pressable>
    );
  };

  return (
    <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
      {items.filter((item) => ['index', 'clients', 'projects', 'designs'].includes(item.name)).map(renderItem)}
      {canViewAnyCatalog && (
        <Pressable
          testID="sidebar-catalog-toggle"
          accessibilityRole="button"
          accessibilityLabel="Catálogos"
          accessibilityState={{ expanded: catalogOpen }}
          onPress={() => setCatalogOpen((value) => !value)}
          style={[styles.item, collapsed && styles.collapsedItem]}
        >
          <Ionicons name="library-outline" size={22} color={Colors.textSecondary} />
          {!collapsed && <Text style={styles.itemLabel}>Catálogos</Text>}
          {!collapsed && <Ionicons name={catalogOpen ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />}
        </Pressable>
      )}
      {canViewAnyCatalog && catalogOpen && (
        <>
          {canViewCatalog && (
            <Pressable
              testID="sidebar-catalog-unificado"
              accessibilityRole="button"
              accessibilityLabel="Catálogo de insumos y acabados"
              accessibilityState={{ selected: pathname === '/catalog' }}
              onPress={() => {
                onSelect?.();
                router.navigate('/catalog' as any);
              }}
              style={[styles.item, !collapsed && styles.submenuItem, collapsed && styles.collapsedItem, pathname === '/catalog' && styles.selectedItem]}
            >
              <Ionicons name="library-outline" size={22} color={pathname === '/catalog' ? Colors.primaryHover : Colors.textSecondary} />
              {!collapsed && <Text style={[styles.itemLabel, pathname === '/catalog' && styles.selectedLabel]}>Insumos y acabados</Text>}
            </Pressable>
          )}
          {canViewProjects && (
            <Pressable
              testID="sidebar-catalog-proveedores"
              accessibilityRole="button"
              accessibilityLabel="Directorio de proveedores"
              accessibilityState={{ selected: pathname === '/suppliers' }}
              onPress={() => {
                onSelect?.();
                router.navigate('/suppliers' as any);
              }}
              style={[styles.item, !collapsed && styles.submenuItem, collapsed && styles.collapsedItem, pathname === '/suppliers' && styles.selectedItem]}
            >
              <Ionicons name="storefront-outline" size={22} color={pathname === '/suppliers' ? Colors.primaryHover : Colors.textSecondary} />
              {!collapsed && <Text style={[styles.itemLabel, pathname === '/suppliers' && styles.selectedLabel]}>Proveedores</Text>}
            </Pressable>
          )}
          {canViewProjects && (
            <Pressable
              testID="sidebar-catalog-comparador"
              accessibilityRole="button"
              accessibilityLabel="Comparador de compras y presupuesto"
              accessibilityState={{ selected: pathname === '/procurement' }}
              onPress={() => {
                onSelect?.();
                router.navigate('/procurement' as any);
              }}
              style={[styles.item, !collapsed && styles.submenuItem, collapsed && styles.collapsedItem, pathname === '/procurement' && styles.selectedItem]}
            >
              <Ionicons name="cart-outline" size={22} color={pathname === '/procurement' ? Colors.primaryHover : Colors.textSecondary} />
              {!collapsed && <Text style={[styles.itemLabel, pathname === '/procurement' && styles.selectedLabel]}>Compras y Cotizar</Text>}
            </Pressable>
          )}
        </>
      )}
      {items.filter((item) => !['index', 'clients', 'projects', 'designs'].includes(item.name)).map(renderItem)}
    </ScrollView>
  );
}

export function NavigationSidebar({ compact = false }: { compact?: boolean }) {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  if (!compact && width >= 768) {
    return (
      <YStack style={[styles.sidebar, collapsed && styles.collapsedSidebar]} testID="navigation-sidebar">
        <XStack style={[styles.sidebarHeader, collapsed && styles.collapsedHeader]}>
          {!collapsed && <Text style={styles.heading}>NAVEGACIÓN</Text>}
          <Pressable
            testID="sidebar-toggle-btn"
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Expandir navegación' : 'Comprimir navegación'}
            accessibilityState={{ expanded: !collapsed }}
            onPress={() => setCollapsed((value) => !value)}
            style={styles.iconButton}
          >
            <Ionicons name={collapsed ? 'chevron-forward' : 'chevron-back'} size={22} color={Colors.textSecondary} />
          </Pressable>
        </XStack>
        <NavigationItems collapsed={collapsed} />
      </YStack>
    );
  }

  if (!compact) return null;

  return (
    <>
      <Pressable
        testID="sidebar-open-btn"
        accessibilityRole="button"
        accessibilityLabel="Abrir navegación"
        onPress={() => setOpen(true)}
        style={styles.iconButton}
      >
        <Ionicons name="menu" size={26} color={Colors.secondary} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <XStack style={styles.overlay}>
          <YStack style={[styles.drawer, collapsed && styles.collapsedDrawer]} testID="navigation-drawer">
            <XStack style={[styles.drawerHeader, collapsed && styles.collapsedDrawerHeader]}>
              {!collapsed && <NativeText style={styles.drawerTitle}>ObraFlow</NativeText>}
              <Pressable
                testID="sidebar-toggle-btn"
                accessibilityRole="button"
                accessibilityLabel={collapsed ? 'Expandir navegación' : 'Comprimir navegación'}
                accessibilityState={{ expanded: !collapsed }}
                onPress={() => setCollapsed((value) => !value)}
                style={styles.iconButton}
              >
                <Ionicons name={collapsed ? 'chevron-forward' : 'chevron-back'} size={22} color={Colors.textSecondary} />
              </Pressable>
              <Pressable
                testID="sidebar-close-btn"
                accessibilityRole="button"
                accessibilityLabel="Cerrar navegación"
                onPress={() => setOpen(false)}
                style={styles.iconButton}
              >
                <Ionicons name="close" size={24} color={Colors.secondary} />
              </Pressable>
            </XStack>
            <NavigationItems collapsed={collapsed} onSelect={() => setOpen(false)} />
          </YStack>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar navegación" testID="sidebar-backdrop" />
        </XStack>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: { padding: Spacing.md, gap: Spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 52, paddingHorizontal: Spacing.md, borderRadius: Radii.md },
  collapsedItem: { justifyContent: 'center', paddingHorizontal: 0 },
  submenuItem: { paddingLeft: Spacing.xxl },
  selectedItem: { backgroundColor: Colors.primaryLight },
  itemLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  selectedLabel: { fontWeight: '700', color: Colors.primaryHover },
  sidebar: { width: 248, flexShrink: 0, backgroundColor: Colors.surface, borderRightWidth: 1, borderRightColor: Colors.border },
  collapsedSidebar: { width: 80 },
  sidebarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: Spacing.xl, paddingRight: Spacing.md, paddingTop: Spacing.md },
  collapsedHeader: { justifyContent: 'center', paddingHorizontal: 0 },
  heading: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.md },
  overlay: { flex: 1, backgroundColor: Colors.backdrop },
  drawer: { width: '80%', maxWidth: 320, paddingTop: Spacing.xl, backgroundColor: Colors.surface },
  collapsedDrawer: { width: 80 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  collapsedDrawerHeader: { flexDirection: 'column', paddingHorizontal: 0 },
  drawerTitle: { fontSize: 18, fontWeight: '800', color: Colors.secondary },
  backdrop: { flex: 1 },
});
