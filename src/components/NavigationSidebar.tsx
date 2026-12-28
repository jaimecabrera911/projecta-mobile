import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text as NativeText, useWindowDimensions } from 'react-native';
import { Text, XStack, YStack } from 'tamagui';
import { TREASURY_SECTIONS } from '@/features/treasury/sections';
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

type IconName = keyof typeof Ionicons.glyphMap;

interface Entry {
  testID: string;
  label: string;
  accessibilityLabel: string;
  icon: IconName;
  activeIcon: IconName;
  selected: boolean;
  go: () => void;
}

interface Group {
  id: string;
  label: string;
  icon: IconName;
  entries: Entry[];
}

function NavigationItems({ onSelect, collapsed = false }: { onSelect?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { view } = useGlobalSearchParams<{ view?: string }>();
  const user = useAuthStore((s) => s.user);
  const activeTenant = useAuthStore((s) => s.activeTenant);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  // Lo que la persona abre o cierra; sin elegir, se abren Obra y el grupo de la pantalla actual.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isPlatformContext = isPlatformSuperAdminContext(user, activeTenant);
  const canViewPayments = hasPermission('payments.view');
  const canViewProjects = hasPermission('projects.view');
  const canViewCatalog = hasPermission('catalog.view');
  const canViewAnyCatalog = canViewCatalog || hasPermission('designs.view');
  const allowed: Record<(typeof navigationItems)[number]['name'], boolean> = {
    index: hasPermission('crm.deals.view') || hasPermission('crm.activities.view'),
    clients: hasPermission('crm.clients.view'),
    projects: canViewProjects,
    designs: hasPermission('designs.view'),
    budgets: hasPermission('budgets.view'),
    payments: canViewPayments,
    schedule: canViewProjects && hasPermission('schedule.view'),
    'daily-logs': canViewProjects && hasPermission('dailylogs.view'),
    timeclock: hasPermission('timeclock.clock') || hasPermission('timeclock.approve'),
    costing: canViewProjects && hasPermission('costing.view'),
    platform: canAccessAdminPanel(user, activeTenant),
  };

  const module = (name: (typeof navigationItems)[number]['name']): Entry[] => {
    const item = navigationItems.find((i) => i.name === name)!;
    if (!allowed[name] || (isPlatformContext && name !== 'platform')) return [];
    const selected = name === 'index'
      ? pathname === '/' || pathname.startsWith('/leads/')
      : (pathname === `/${name}` || pathname.startsWith(`/${name}/`) ||
          (name === 'budgets' && pathname.startsWith('/proposals/')) ||
          (name === 'costing' && (pathname.startsWith('/expenses/') || pathname.startsWith('/change-orders/')))) &&
        !(name === 'budgets' && pathname === '/budgets' && view === 'catalog') &&
        !(name === 'designs' && pathname === '/designs/catalog');
    return [{
      testID: `sidebar-${name}`,
      label: item.label,
      accessibilityLabel: `Ir a ${item.label}`,
      icon: item.icon,
      activeIcon: item.activeIcon,
      selected,
      go: () =>
        name === 'budgets'
          ? router.navigate({ pathname: '/(tabs)/budgets', params: { view: 'budgets' } })
          : router.navigate(item.href),
    }];
  };

  const link = (visible: boolean, testID: string, label: string, accessibilityLabel: string, icon: IconName, path: string): Entry[] =>
    visible && !isPlatformContext
      ? [{ testID, label, accessibilityLabel, icon, activeIcon: icon, selected: pathname === path, go: () => router.navigate(path as Href) }]
      : [];

  const canManageTreasury = hasPermission('treasury.manage');
  const groups: Group[] = [
    { id: 'commercial', label: 'Comercial', icon: 'briefcase-outline', entries: [...module('index'), ...module('clients')] },
    { id: 'planning', label: 'Diseño y presupuesto', icon: 'create-outline', entries: [...module('designs'), ...module('budgets')] },
    {
      id: 'site',
      label: 'Obra',
      icon: 'construct-outline',
      entries: [...module('projects'), ...module('schedule'), ...module('daily-logs'), ...module('timeclock'), ...module('costing')],
    },
    {
      id: 'catalog',
      label: 'Catálogos',
      icon: 'library-outline',
      entries: canViewAnyCatalog
        ? [
            ...link(canViewCatalog, 'sidebar-catalog-unificado', 'Insumos y acabados', 'Catálogo de insumos y acabados', 'library-outline', '/catalog'),
            ...link(canViewProjects, 'sidebar-catalog-proveedores', 'Proveedores', 'Directorio de proveedores', 'storefront-outline', '/suppliers'),
            ...link(canViewProjects, 'sidebar-catalog-comparador', 'Compras y Cotizar', 'Comparador de compras y presupuesto', 'cart-outline', '/procurement'),
          ]
        : [],
    },
    {
      id: 'treasury',
      label: 'Tesorería',
      icon: 'wallet-outline',
      entries: [
        ...module('payments'),
        ...TREASURY_SECTIONS.flatMap((section) =>
          link(
            canViewPayments || (section.id !== 'banks' && canManageTreasury),
            `sidebar-treasury-${section.id}`,
            section.label,
            section.title,
            section.icon,
            `/treasury/${section.id}`,
          ),
        ),
      ],
    },
    { id: 'admin', label: 'Admin', icon: 'shield-checkmark-outline', entries: module('platform') },
  ];

  const renderEntry = (entry: Entry, nested: boolean) => (
    <Pressable
      key={entry.testID}
      testID={entry.testID}
      accessibilityRole="button"
      accessibilityLabel={entry.accessibilityLabel}
      accessibilityState={{ selected: entry.selected }}
      onPress={() => {
        onSelect?.();
        entry.go();
      }}
      style={[styles.item, nested && !collapsed && styles.submenuItem, collapsed && styles.collapsedItem, entry.selected && styles.selectedItem]}
    >
      <Ionicons name={entry.selected ? entry.activeIcon : entry.icon} size={22} color={entry.selected ? Colors.primaryHover : Colors.textSecondary} />
      {!collapsed && <Text style={[styles.itemLabel, entry.selected && styles.selectedLabel]}>{entry.label}</Text>}
    </Pressable>
  );

  return (
    <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
      {groups.map((group) => {
        // Un grupo con un solo destino no aporta: se muestra suelto.
        if (group.entries.length < 2) return group.entries.map((entry) => renderEntry(entry, false));
        const open = toggled[group.id] ?? (group.id === 'site' || group.entries.some((entry) => entry.selected));
        return (
          <React.Fragment key={group.id}>
            <Pressable
              testID={`sidebar-${group.id}-toggle`}
              accessibilityRole="button"
              accessibilityLabel={group.label}
              accessibilityState={{ expanded: open }}
              onPress={() => setToggled((current) => ({ ...current, [group.id]: !open }))}
              style={[styles.item, collapsed && styles.collapsedItem]}
            >
              <Ionicons name={group.icon} size={22} color={Colors.textSecondary} />
              {!collapsed && <Text style={[styles.itemLabel, styles.groupLabel]}>{group.label}</Text>}
              {!collapsed && <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />}
            </Pressable>
            {open && group.entries.map((entry) => renderEntry(entry, true))}
          </React.Fragment>
        );
      })}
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
  groupLabel: { flex: 1 },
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
