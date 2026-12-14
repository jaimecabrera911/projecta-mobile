// src/components/clients/ClientsDataTable.tsx
// Tabla de datos responsiva con paginación para el Directorio de Clientes (/clients).
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import type { CrmClient } from '@/lib/crm-api';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import {
  Badge,
  DataTablePaginationFooter,
  TableRowActionsMenu,
  XStack,
  type TableRowAction,
} from '@/components/ui';

function getInitials(name: string): string {
  const clean = name.replace(/^(dr|dra|ing|arq|lic|sr|sra)\.?\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface ClientsDataTableProps {
  clients: CrmClient[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  canManage: boolean;
  onRowPress: (client: CrmClient) => void;
  onEdit: (client: CrmClient) => void;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string, clientName: string) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
}

export function ClientsDataTable({
  clients,
  page,
  limit,
  total,
  totalPages,
  canManage,
  onRowPress,
  onEdit,
  onCall,
  onWhatsApp,
  onPageChange,
  onLimitChange,
}: ClientsDataTableProps) {
  const { width: viewportWidth } = useWindowDimensions();
  const tableMinWidth = Math.max(920, viewportWidth - Spacing.md * 2);

  return (
    <View style={styles.wrapper} testID="clients-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        contentContainerStyle={styles.horizontalContent}
      >
        <View style={[styles.tableBox, { minWidth: tableMinWidth }]}>
          {/* Cabecera del DataTable */}
          <View style={styles.headerRow}>
            <View style={[styles.cell, styles.colClient]}>
              <Text style={styles.headerCellText}>Cliente</Text>
            </View>
            <View style={[styles.cell, styles.colBranch]}>
              <Text style={styles.headerCellText}>Sucursal</Text>
            </View>
            <View style={[styles.cell, styles.colContact]}>
              <Text style={styles.headerCellText}>Contacto Principal</Text>
            </View>
            <View style={[styles.cell, styles.colPhone]}>
              <Text style={styles.headerCellText}>Teléfono</Text>
            </View>
            <View style={[styles.cell, styles.colEmail]}>
              <Text style={styles.headerCellText}>Correo</Text>
            </View>
            <View style={[styles.cell, styles.colLocation]}>
              <Text style={styles.headerCellText}>Ubicación</Text>
            </View>
            <View style={[styles.cell, styles.colDeals]}>
              <Text style={[styles.headerCellText, styles.centerText]}>Tratos</Text>
            </View>
            <View style={[styles.cell, styles.colActions]}>
              <Text style={[styles.headerCellText, styles.rightText]}>Acciones</Text>
            </View>
          </View>

          {/* Filas */}
          {clients.map((client, idx) => {
            const phone = client.phone || client.primaryContact?.phone || '';
            const email = client.email || client.primaryContact?.email || '';
            const location = [client.city, client.address].filter(Boolean).join(' · ');
            const isArchived = client.status === 'archived';
            const isAlt = idx % 2 === 1;

            return (
              <View
                key={client.id}
                style={[styles.dataRow, isAlt && styles.dataRowAlt]}
                testID={`client-row-${client.id}`}
              >
                {/* Columna Cliente (clickeable a ficha) */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => onRowPress(client)}
                  style={[styles.cell, styles.colClient, styles.clientCellTouchable]}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ficha de ${client.name}`}
                  testID={`client-row-open-${client.id}`}
                >
                  <View style={[styles.avatar, isArchived && styles.avatarArchived]}>
                    <Text style={[styles.avatarText, isArchived && styles.avatarTextArchived]}>
                      {getInitials(client.name)}
                    </Text>
                  </View>
                  <View style={styles.clientNameBlock}>
                    <XStack style={styles.clientNameTop}>
                      <Text style={styles.clientNameText} numberOfLines={1}>
                        {client.name}
                      </Text>
                      {isArchived && <Badge label="Archivado" variant="neutral" size="sm" />}
                    </XStack>
                    <Text style={styles.clientSubText} numberOfLines={1}>
                      {client.taxId ? `NIT/ID: ${client.taxId}` : 'Sin NIT registrado'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Sucursal */}
                <View style={[styles.cell, styles.colBranch]}>
                  {client.branch?.name ? (
                    <View style={styles.branchPill}>
                      <Text style={styles.branchPillText} numberOfLines={1}>
                        {client.branch.name}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.mutedDash}>—</Text>
                  )}
                </View>

                {/* Contacto Principal */}
                <View style={[styles.cell, styles.colContact]}>
                  {client.primaryContact ? (
                    <View>
                      <Text style={styles.cellTextBold} numberOfLines={1}>
                        {client.primaryContact.name}
                      </Text>
                      {client.primaryContact.jobTitle ? (
                        <Text style={styles.cellSubText} numberOfLines={1}>
                          {client.primaryContact.jobTitle}
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    <Text style={styles.mutedDash}>—</Text>
                  )}
                </View>

                {/* Teléfono */}
                <View style={[styles.cell, styles.colPhone]}>
                  <Text style={phone ? styles.cellText : styles.mutedDash} numberOfLines={1}>
                    {phone || '—'}
                  </Text>
                </View>

                {/* Correo */}
                <View style={[styles.cell, styles.colEmail]}>
                  <Text style={email ? styles.cellText : styles.mutedDash} numberOfLines={1}>
                    {email || '—'}
                  </Text>
                </View>

                {/* Ubicación */}
                <View style={[styles.cell, styles.colLocation]}>
                  <Text style={location ? styles.cellText : styles.mutedDash} numberOfLines={1}>
                    {location || '—'}
                  </Text>
                </View>

                {/* Tratos */}
                <View style={[styles.cell, styles.colDeals, styles.centerAlign]}>
                  <View style={styles.dealsBadge}>
                    <Text style={styles.dealsBadgeText}>{client.dealsCount ?? 0}</Text>
                  </View>
                </View>

                {/* Acciones */}
                <View style={[styles.cell, styles.colActions, styles.actionsCell]}>
                  <TableRowActionsMenu
                    actions={(() => {
                      const rowActions: TableRowAction[] = [
                        {
                          key: 'detail',
                          label: 'Ver ficha',
                          icon: 'eye-outline',
                          iosIcon: 'eye',
                          tone: 'primary',
                          onPress: () => onRowPress(client),
                        },
                        {
                          key: 'whatsapp',
                          label: 'Enviar WhatsApp',
                          icon: 'logo-whatsapp',
                          iosIcon: 'message',
                          tone: 'success',
                          disabled: !phone,
                          onPress: () => onWhatsApp(phone, client.name),
                        },
                        {
                          key: 'call',
                          label: 'Llamar',
                          icon: 'call-outline',
                          iosIcon: 'phone',
                          disabled: !phone,
                          onPress: () => onCall(phone),
                        },
                      ];
                      if (canManage) {
                        rowActions.push({
                          key: 'edit',
                          label: 'Editar cliente',
                          icon: 'create-outline',
                          iosIcon: 'pencil',
                          onPress: () => onEdit(client),
                        });
                      }
                      return rowActions;
                    })()}
                    accessibilityLabel={`Acciones para ${client.name}`}
                    testID={`client-row-actions-${client.id}`}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Pie de Paginación */}
      <DataTablePaginationFooter
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        itemLabelSingular="cliente"
        itemLabelPlural="clientes"
        testIDPrefix="clients"
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 12px -2px rgba(15, 23, 42, 0.06)',
      },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  horizontalContent: {
    flexGrow: 1,
  },
  tableBox: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    minHeight: 44,
  },
  headerCellText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  centerText: {
    textAlign: 'center',
  },
  rightText: {
    textAlign: 'right',
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    minHeight: 64,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
    backgroundColor: Colors.surface,
  },
  dataRowAlt: {
    backgroundColor: '#FAFBFD',
  },
  cell: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    justifyContent: 'center',
  },
  colClient: {
    flex: 2.2,
    minWidth: 220,
  },
  colBranch: {
    flex: 1.1,
    minWidth: 115,
  },
  colContact: {
    flex: 1.5,
    minWidth: 155,
  },
  colPhone: {
    flex: 1.2,
    minWidth: 125,
  },
  colEmail: {
    flex: 1.6,
    minWidth: 165,
  },
  colLocation: {
    flex: 1.5,
    minWidth: 150,
  },
  colDeals: {
    flex: 0.7,
    minWidth: 72,
  },
  colActions: {
    flex: 0.7,
    minWidth: 88,
  },
  clientCellTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarArchived: {
    backgroundColor: Colors.surfaceSubtle,
    borderColor: Colors.border,
  },
  avatarText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  avatarTextArchived: {
    color: Colors.textMuted,
  },
  clientNameBlock: {
    flex: 1,
    gap: 2,
  },
  clientNameTop: {
    alignItems: 'center',
    gap: 6,
  },
  clientNameText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  clientSubText: {
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  branchPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.infoLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  branchPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.infoHover,
  },
  cellText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  cellTextBold: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  cellSubText: {
    fontSize: 11.5,
    color: Colors.textMuted,
  },
  mutedDash: {
    fontSize: 13,
    color: Colors.textLight,
  },
  centerAlign: {
    alignItems: 'center',
  },
  dealsBadge: {
    minWidth: 30,
    height: 26,
    paddingHorizontal: 8,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealsBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.secondary,
  },
  actionsCell: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
