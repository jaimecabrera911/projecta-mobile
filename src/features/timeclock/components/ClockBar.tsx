// Barra inferior fija (zona del pulgar): foto opcional + Marcar entrada / Marcar salida.
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Colors, Radii, Spacing } from '@/theme/tokens';
import type { MarkPhase } from '../hooks/use-timeclock-screen';

interface Props {
  isOpen: boolean;
  canStart: boolean;
  phase: MarkPhase;
  hasPhoto: boolean;
  onTakePhoto: () => void;
  onClockIn: () => void;
  onRequestClockOut: () => void;
}

const PHASE_LABEL: Record<MarkPhase, string | null> = {
  idle: null,
  locating: 'Obteniendo ubicación...',
  sending: 'Enviando...',
};

export function ClockBar({ isOpen, canStart, phase, hasPhoto, onTakePhoto, onClockIn, onRequestClockOut }: Props) {
  const insets = useSafeAreaInsets();
  const busy = phase !== 'idle';
  return (
    <View style={[styles.bar, { paddingBottom: Spacing.md + insets.bottom }]} testID="timeclock-bar">
      <TouchableOpacity
        testID="timeclock-photo-btn"
        accessibilityRole="button"
        accessibilityLabel={hasPhoto ? 'Cambiar foto de evidencia' : 'Agregar foto de evidencia (opcional)'}
        onPress={onTakePhoto}
        disabled={busy}
        style={[styles.photoBtn, hasPhoto && styles.photoBtnOn]}
      >
        <Ionicons name={hasPhoto ? 'camera' : 'camera-outline'} size={26} color={hasPhoto ? Colors.successDark : Colors.text} />
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        {isOpen ? (
          <Button
            testID="timeclock-clock-out-btn"
            label={PHASE_LABEL[phase] ?? 'Marcar salida'}
            variant="danger"
            size="lg"
            loading={busy}
            disabled={busy}
            onPress={onRequestClockOut}
            icon={<Ionicons name="log-out-outline" size={22} color={Colors.textInverse} />}
          />
        ) : (
          <Button
            testID="timeclock-clock-in-btn"
            label={PHASE_LABEL[phase] ?? 'Marcar entrada'}
            variant="success"
            size="lg"
            loading={busy}
            disabled={!canStart || busy}
            onPress={onClockIn}
            icon={<Ionicons name="log-in-outline" size={22} color={Colors.textInverse} />}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  photoBtn: {
    width: 56,
    height: 56,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderMedium,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  photoBtnOn: { backgroundColor: Colors.successLight, borderColor: Colors.success },
});
