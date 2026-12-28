// src/features/daily-logs/components/DailyLogsDataTable.tsx
// Tabla paginada a ancho completo para entradas de Bitácora Diaria.
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthenticatedImage } from '@/components/ui/AuthenticatedImage';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import type { DailyLogEntry } from '@/stores/daily-log-store';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

export interface DailyLogsDataTableProps {
  logs: DailyLogEntry[];
  page: number;
  limit: number;
  canCreate: boolean;
  canDelete: boolean;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  onToggleVisibility: (log: DailyLogEntry) => void;
  onSelectLog: (log: DailyLogEntry) => void;
  onSelectPhoto: (url: string) => void;
  onEdit: (log: DailyLogEntry) => void;
  onDelete: (log: DailyLogEntry) => void;
}

export function DailyLogsDataTable({
  logs,
  page,
  limit,
  canCreate,
  canDelete,
  onPageChange,
  onLimitChange,
  onToggleVisibility,
  onSelectLog,
  onSelectPhoto,
  onEdit,
  onDelete,
}: DailyLogsDataTableProps) {
  const totalPages = Math.max(1, Math.ceil(logs.length / limit));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = logs.slice((safePage - 1) * limit, safePage * limit);

  return (
    <View style={styles.tableWrap} testID="daily-logs-datatable">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ width: '100%' }}
        contentContainerStyle={{ minWidth: '100%' }}
      >
        <View style={styles.table}>
          <View style={[styles.row, styles.header]}>
            <Text style={[styles.headerText, styles.colDate]}>Fecha / Autor</Text>
            <Text style={[styles.headerText, styles.colCrew]}>Personal</Text>
            <Text style={[styles.headerText, styles.colNotes]}>Notas y Avances</Text>
            <Text style={[styles.headerText, styles.colPhotos]}>Fotos</Text>
            <Text style={[styles.headerText, styles.colVisibility]}>Visibilidad</Text>
            {(canCreate || canDelete) && (
              <Text style={[styles.headerText, styles.colActions]}>Acciones</Text>
            )}
          </View>

          {pagedLogs.map((log, index) => (
            <TouchableOpacity
              key={log.id}
              activeOpacity={0.8}
              onPress={() => onSelectLog(log)}
              style={[styles.row, index % 2 === 1 && styles.rowAlt]}
              testID={`daily-log-card-${log.id}`}
            >
              <View style={styles.colDate}>
                <View style={styles.dateRow}>
                  <Ionicons
                    name={
                      log.weather === 'sunny'
                        ? 'sunny'
                        : log.weather === 'rainy'
                          ? 'rainy'
                          : 'cloud'
                    }
                    size={16}
                    color={log.weather === 'sunny' ? '#D97706' : '#2563EB'}
                  />
                  <Text style={styles.dateText}>{log.date}</Text>
                </View>
                <Text style={styles.subText} numberOfLines={1}>
                  {log.author_name} ({log.author_role})
                </Text>
              </View>

              <View style={styles.colCrew}>
                <Text style={styles.cellText}>
                  {log.officials_count} Of. · {log.helpers_count} Ay. (Total: {log.total_workers})
                </Text>
                {log.downtime_hours > 0 && (
                  <Text style={styles.downtimeText}>Paro {log.downtime_hours}h clima</Text>
                )}
              </View>

              <View style={styles.colNotes}>
                <Text style={styles.notesText} numberOfLines={2}>
                  {log.notes}
                </Text>
              </View>

              <View style={styles.colPhotos}>
                {log.photos.length > 0 ? (
                  <View style={styles.photoStack}>
                    {log.photos.slice(0, 2).map((photo) => (
                      <TouchableOpacity
                        key={photo.id}
                        onPress={(e) => {
                          e.stopPropagation();
                          onSelectPhoto(photo.url);
                        }}
                        style={styles.photoThumbBtn}
                        testID={`daily-log-photo-${photo.id}`}
                      >
                        <AuthenticatedImage
                          uri={photo.url}
                          requiresAuth
                          style={styles.photoThumb}
                          testID={`daily-log-photo-img-${photo.id}`}
                        />
                      </TouchableOpacity>
                    ))}
                    {log.photos.length > 2 && (
                      <Text style={styles.morePhotos}>+{log.photos.length - 2}</Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.subText}>—</Text>
                )}
              </View>

              <View style={styles.colVisibility}>
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(log);
                  }}
                  style={[
                    styles.visPill,
                    log.visible_to_client ? styles.visPublic : styles.visPrivate,
                  ]}
                  testID={`daily-log-visibility-${log.id}`}
                  accessibilityLabel={
                    log.visible_to_client
                      ? 'Ocultar al cliente esta entrada'
                      : 'Hacer visible al cliente esta entrada'
                  }
                >
                  <Ionicons
                    name={log.visible_to_client ? 'eye-outline' : 'eye-off-outline'}
                    size={14}
                    color={log.visible_to_client ? Colors.successDark : Colors.infoHover}
                  />
                  <Text
                    style={[
                      styles.visText,
                      { color: log.visible_to_client ? Colors.successDark : Colors.infoHover },
                    ]}
                  >
                    {log.visible_to_client ? 'Visible Cliente' : 'Uso Interno'}
                  </Text>
                </TouchableOpacity>
              </View>

              {(canCreate || canDelete) && (
                <View style={styles.colActions}>
                  {canCreate && !log.delivery_act_id && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        onEdit(log);
                      }}
                      style={styles.actionBtn}
                      testID={`daily-log-edit-${log.id}`}
                      accessibilityLabel="Editar entrada de bitácora"
                    >
                      <Ionicons name="pencil" size={16} color={Colors.secondary} />
                    </TouchableOpacity>
                  )}
                  {canDelete && !log.delivery_act_id && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        onDelete(log);
                      }}
                      style={[styles.actionBtn, styles.actionBtnDanger]}
                      testID={`daily-log-delete-${log.id}`}
                      accessibilityLabel="Eliminar entrada de bitácora"
                    >
                      <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <DataTablePaginationFooter
        page={safePage}
        limit={limit}
        total={logs.length}
        totalPages={totalPages}
        itemLabelSingular="bitácora"
        itemLabelPlural="bitácoras"
        testIDPrefix="daily-logs"
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tableWrap: {
    alignSelf: 'stretch',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  table: {
    width: '100%',
    minWidth: 920,
  },
  row: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 62,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    gap: Spacing.sm,
  },
  header: {
    backgroundColor: Colors.secondary,
    minHeight: 46,
  },
  rowAlt: {
    backgroundColor: Colors.surfaceSubtle,
  },
  headerText: {
    ...Typography.caption,
    color: Colors.textInverse,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  colDate: { width: 165, gap: 2 },
  colCrew: { width: 160, gap: 2 },
  colNotes: { flex: 1, minWidth: 240 },
  colPhotos: { width: 110 },
  colVisibility: { width: 135 },
  colActions: {
    width: 92,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    ...Typography.bodyBold,
    color: Colors.text,
    fontSize: 13,
  },
  cellText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  subText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  downtimeText: {
    ...Typography.caption,
    color: Colors.dangerDark,
    fontWeight: '700',
    fontSize: 11,
  },
  notesText: {
    ...Typography.body,
    color: Colors.text,
    fontSize: 13,
    lineHeight: 18,
  },
  photoStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  photoThumbBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  morePhotos: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  visPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  visPublic: {
    backgroundColor: Colors.successLight,
    borderColor: '#A7F3D0',
  },
  visPrivate: {
    backgroundColor: Colors.infoLight,
    borderColor: '#BFDBFE',
  },
  visText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnDanger: {
    backgroundColor: Colors.dangerLight,
    borderColor: '#FCA5A5',
  },
});
