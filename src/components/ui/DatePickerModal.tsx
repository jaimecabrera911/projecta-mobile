// src/components/ui/DatePickerModal.tsx
// Modal de selección de calendario mensual para ObraFlow con Ergonomía de Campo (Operate Mode >= 48dp).
// Multiplataforma nativa (iOS, Android y Web), sin dependencias nativas externas, con atajos de obra y alto contraste.

import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Button } from './Button';
import { TimeSelector } from './TimeSelector';

export interface DatePickerModalProps {
  visible: boolean;
  value: string; // Formato YYYY-MM-DD
  minDate?: string;
  /** `time` llega solo cuando el calendario se abre con selector de hora. */
  onChange: (date: string, time?: string) => void;
  onClose: () => void;
  title?: string;
  testID?: string;
  embedded?: boolean;
  /** "HH:mm" en 24 horas. Si se pasa, el calendario también pide la hora. */
  time?: string;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEK_DAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

/**
 * Formatea una fecha YYYY-MM-DD a formato amigable en español (ej. "Mié, 25 Nov 2026")
 */
export function formatReadableDate(dateString: string): string {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return dateString;
  const [y, m, d] = dateString.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${days[dateObj.getDay()]}, ${d} ${months[m - 1]} ${y}`;
}

interface CalendarDialogContentProps {
  value: string;
  minDate?: string;
  onChange: (date: string, time?: string) => void;
  onClose: () => void;
  title: string;
  testID: string;
  time?: string;
}

function CalendarDialogContent({
  value,
  minDate,
  onChange,
  onClose,
  title,
  testID,
  time,
}: CalendarDialogContentProps) {
  const [selectedTime, setSelectedTime] = useState(time);
  // Parsing inicial seguro sin desfase horario
  const initialParts = useMemo(() => {
    const initial = value && (!minDate || value >= minDate) ? value : minDate;
    if (initial && /^\d{4}-\d{2}-\d{2}$/.test(initial)) {
      const [y, m, d] = initial.split('-').map(Number);
      return { year: y, month: m - 1, day: d };
    }
    const today = new Date();
    return { year: today.getFullYear(), month: today.getMonth(), day: today.getDate() };
  }, [value, minDate]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [selectedDate, setSelectedDate] = useState(value && (!minDate || value >= minDate) ? value : '');

  const missingDate = selectedTime !== undefined && !selectedDate;

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  // Navegación de mes
  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Cálculo de los días del mes
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Lunes = 0 ... Domingo = 6

  // Semanas del calendario en bloques de 7 (Lunes a Domingo) para alinear con la cabecera
  const calendarWeeks = useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const weeks: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }, [daysInMonth, firstDayIndex]);

  const handleSelectDay = (day: number) => {
    const formatted = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!minDate || formatted >= minDate) setSelectedDate(formatted);
  };

  // Atajos rápidos
  const presetDate = (daysOffset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const handleQuickPreset = (daysOffset: number) => {
    const formatted = presetDate(daysOffset);
    if (minDate && formatted < minDate) return;
    const [year, month] = formatted.split('-').map(Number);
    setViewYear(year);
    setViewMonth(month - 1);
    setSelectedDate(formatted);
  };

  const handleConfirm = () => {
    if (minDate && (!selectedDate || selectedDate < minDate)) return;
    if (missingDate) return;
    onChange(selectedDate, selectedTime);
    onClose();
  };

  return (
    <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
      <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
      {/* Cabecera del Modal */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleWrap}>
              <View style={styles.iconCircle}>
                <Ionicons name="calendar" size={18} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.modalTitle}>{title}</Text>
                <Text style={styles.selectedDateBadge}>
                  {formatReadableDate(selectedDate)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeIconButton}
              accessibilityLabel="Cerrar calendario"
              testID="close-date-picker"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {selectedTime !== undefined ? (
            <View style={styles.presetsRow}>
              {([[0, 'Hoy'], [-1, 'Ayer']] as const).map(([offset, label]) => (
                <TouchableOpacity
                  key={label}
                  onPress={() => handleQuickPreset(offset)}
                  style={[styles.presetChip, styles.presetChipTall, selectedDate === presetDate(offset) && styles.presetChipActive]}
                  testID={`preset-${offset === 0 ? 'today' : 'yesterday'}`}
                >
                  <Text style={[styles.presetChipText, selectedDate === presetDate(offset) && styles.presetChipTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
          <View style={styles.presetsRow}>
            <TouchableOpacity
              onPress={() => handleQuickPreset(0)}
              disabled={Boolean(minDate && presetDate(0) < minDate)}
              accessibilityState={{ disabled: Boolean(minDate && presetDate(0) < minDate) }}
              style={[
                styles.presetChip,
                selectedDate === todayStr && styles.presetChipActive,
                Boolean(minDate && presetDate(0) < minDate) && styles.disabledDate,
              ]}
              testID="preset-today"
            >
              <Text style={[styles.presetChipText, selectedDate === todayStr && styles.presetChipTextActive]}>
                Hoy
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(1)}
              disabled={Boolean(minDate && presetDate(1) < minDate)}
              accessibilityState={{ disabled: Boolean(minDate && presetDate(1) < minDate) }}
              style={[styles.presetChip, Boolean(minDate && presetDate(1) < minDate) && styles.disabledDate]}
              testID="preset-tomorrow"
            >
              <Text style={styles.presetChipText}>Mañana</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(3)}
              disabled={Boolean(minDate && presetDate(3) < minDate)}
              accessibilityState={{ disabled: Boolean(minDate && presetDate(3) < minDate) }}
              style={[styles.presetChip, Boolean(minDate && presetDate(3) < minDate) && styles.disabledDate]}
              testID="preset-3days"
            >
              <Text style={styles.presetChipText}>En 3 días</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleQuickPreset(7)}
              disabled={Boolean(minDate && presetDate(7) < minDate)}
              accessibilityState={{ disabled: Boolean(minDate && presetDate(7) < minDate) }}
              style={[styles.presetChip, Boolean(minDate && presetDate(7) < minDate) && styles.disabledDate]}
              testID="preset-week"
            >
              <Text style={styles.presetChipText}>+1 Semana</Text>
            </TouchableOpacity>
          </View>

          )}

          {/* Navegador de Mes y Año (Operate Mode >= 48dp) */}
          <View style={styles.monthNavigator}>
            <TouchableOpacity
              onPress={handlePrevMonth}
              style={styles.navMonthBtn}
              accessibilityLabel="Mes anterior"
              testID="prev-month-btn"
            >
              <Ionicons name="chevron-back" size={20} color={Colors.secondary} />
            </TouchableOpacity>

            <Text style={styles.monthTitle}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </Text>

            <TouchableOpacity
              onPress={handleNextMonth}
              style={styles.navMonthBtn}
              accessibilityLabel="Mes siguiente"
              testID="next-month-btn"
            >
              <Ionicons name="chevron-forward" size={20} color={Colors.secondary} />
            </TouchableOpacity>
          </View>

          {/* Cabecera de Días de la Semana */}
          <View style={styles.weekDaysRow}>
            {WEEK_DAYS.map((wd) => (
              <Text key={wd} style={styles.weekDayText}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Cuadrícula de Días */}
          <View style={styles.daysGrid}>
            {calendarWeeks.map((week, weekIdx) => (
              <View key={`week-${weekIdx}`} style={styles.weekRow}>
                {week.map((day, idx) => {
                  if (day === null) {
                    return <View key={`empty-${weekIdx}-${idx}`} style={styles.dayCellEmpty} />;
                  }

                  const cellDateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = cellDateStr === selectedDate;
                  const isToday = cellDateStr === todayStr;
                  const isDisabled = Boolean(minDate && cellDateStr < minDate);

                  return (
                    <TouchableOpacity
                      key={`day-${day}`}
                      onPress={() => handleSelectDay(day)}
                      disabled={isDisabled}
                      style={[
                        styles.dayCell,
                        isSelected && styles.dayCellSelected,
                        isToday && !isSelected && styles.dayCellToday,
                        isDisabled && styles.disabledDate,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: isDisabled, selected: isSelected }}
                      accessibilityLabel={`Día ${day} de ${MONTH_NAMES[viewMonth]}`}
                      testID={`calendar-day-${day}`}
                    >
                      <Text
                        style={[
                          styles.dayCellText,
                          isSelected && styles.dayCellTextSelected,
                          isToday && !isSelected && styles.dayCellTextToday,
                        ]}
                      >
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {selectedTime !== undefined && (
            <TimeSelector value={selectedTime} onChange={setSelectedTime} testID={`${testID}-time`} />
          )}

          {/* Botones de Acción Inferiores */}
          <View style={styles.actionButtonsRow}>
            <Button
              label="Cancelar"
              variant="outline"
              size="md"
              onPress={onClose}
              style={styles.cancelBtn}
              testID="cancel-date-btn"
            />
            <Button
              label={selectedTime !== undefined ? 'Confirmar' : 'Confirmar Fecha'}
              variant="primary"
              size="md"
              icon={<Ionicons name="checkmark" size={18} color={Colors.textInverse} />}
              onPress={handleConfirm}
              disabled={missingDate || Boolean(minDate && (!selectedDate || selectedDate < minDate))}
              style={styles.confirmBtn}
              testID="confirm-date-btn"
            />
          </View>
      </ScrollView>
        </Pressable>
  );
}

export function DatePickerModal({
  visible,
  value,
  minDate,
  onChange,
  onClose,
  title = 'Programar Fecha de Visita',
  testID = 'date-picker-modal',
  embedded = false,
  time,
}: DatePickerModalProps) {
  if (!visible) return null;

  const content = (
    <Pressable style={[styles.overlay, embedded && styles.overlayEmbedded]} onPress={onClose}>
      <CalendarDialogContent
        value={value}
        minDate={minDate}
        onChange={onChange}
        onClose={onClose}
        title={title}
        testID={testID}
        time={time}
      />
    </Pressable>
  );

  if (embedded) {
    return <View style={styles.embeddedRoot} testID={testID}>{content}</View>;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      testID={testID}
    >
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  overlayEmbedded: {
    alignItems: 'stretch',
    backgroundColor: 'transparent',
    justifyContent: 'flex-start',
    padding: 0,
  },
  embeddedRoot: {
    marginTop: Spacing.sm,
  },
  modalCard: {
    alignSelf: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 380,
    maxHeight: '100%',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.modal,
  },
  modalContent: { gap: Spacing.sm },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    ...Typography.title,
    fontSize: 15,
    fontWeight: '800',
    color: Colors.secondary,
  },
  selectedDateBadge: {
    ...Typography.caption,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryHover,
    marginTop: 1,
  },
  closeIconButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 4,
  },
  presetChip: {
    flex: 1,
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 7,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
  },
  presetChipTall: { minHeight: 48 },
  presetChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.primaryHover,
  },
  monthNavigator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  navMonthBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.sm,
  },
  monthTitle: {
    ...Typography.bodyBold,
    fontSize: 14,
    color: Colors.secondary,
    fontWeight: '800',
  },
  weekDaysRow: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  daysGrid: {
    gap: 6,
    paddingHorizontal: 4,
    marginTop: 2,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dayCell: {
    flex: 1,
    height: 40,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  dayCellEmpty: {
    flex: 1,
    height: 40,
  },
  disabledDate: { opacity: 0.35 },
  dayCellSelected: {
    backgroundColor: Colors.primary,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  dayCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  dayCellTextSelected: {
    color: Colors.textInverse,
    fontWeight: '800',
  },
  dayCellTextToday: {
    color: Colors.primaryHover,
    fontWeight: '800',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelBtn: {
    flex: 1,
  },
  confirmBtn: {
    flex: 1.4,
  },
});
