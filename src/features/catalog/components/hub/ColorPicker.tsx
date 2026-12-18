// Selector de color sin transparencia: cuadro de saturación/brillo, barra de tono, hex editable y paleta.
// Solo usa Views y react-native-svg, así que funciona igual en iOS, Android y web.
import React, { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { hexToHsv, hsvToHex, normalizeHex, readableOn, type Hsv } from '@/lib/color';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';

/** Paleta pensada para acabados: maderas, piedras, neutros y algunos tonos de acento. */
export const SWATCH_PRESETS: { hex: string; name: string }[] = [
  { hex: '#A67B5B', name: 'Roble' },
  { hex: '#7B5233', name: 'Nogal' },
  { hex: '#D2B48C', name: 'Pino' },
  { hex: '#EFE6D8', name: 'Arena' },
  { hex: '#FFFFFF', name: 'Blanco' },
  { hex: '#CBD5E1', name: 'Gris claro' },
  { hex: '#64748B', name: 'Gris' },
  { hex: '#1E293B', name: 'Grafito' },
  { hex: '#2F4858', name: 'Azul petróleo' },
  { hex: '#2A9D8F', name: 'Verde azulado' },
  { hex: '#E9C46A', name: 'Mostaza' },
  { hex: '#E76F51', name: 'Terracota' },
];

const AREA_HEIGHT = 168;
const BAR_HEIGHT = 20;
const THUMB = 22;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Arrastre con un dedo o el mouse: entrega la posición relativa al contenedor (los hijos no reciben toques). */
function dragProps(onMove: (x: number, y: number) => void) {
  const at = (e: GestureResponderEvent) => onMove(e.nativeEvent.locationX, e.nativeEvent.locationY);
  return {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    // Dentro de un ScrollView, el arrastre no debe ceder el gesto al scroll.
    onResponderTerminationRequest: () => false,
    onResponderGrant: at,
    onResponderMove: at,
  };
}

interface Props {
  /** "#RRGGBB" o vacío. */
  value: string;
  onChange: (hex: string) => void;
  testID?: string;
}

export function ColorPicker({ value, onChange, testID = 'color-picker' }: Props) {
  const uid = useId().replace(/:/g, '');
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value || '#A67B5B'));
  const [draft, setDraft] = useState(value || '');
  const [areaW, setAreaW] = useState(0);
  const [barW, setBarW] = useState(0);

  const currentHex = hsvToHex(hsv);

  // Si el valor cambia desde fuera (paleta, "Quitar color"), el selector lo sigue. Se ajusta durante el
  // render, sin efectos. El tono se conserva en grises y el texto que se está escribiendo no se pisa.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    const n = value ? normalizeHex(value) : null;
    if (n && n !== currentHex) {
      const next = hexToHsv(n);
      setHsv(next.s === 0 || next.v === 0 ? { ...next, h: hsv.h } : next);
    }
    if ((normalizeHex(draft) ?? '') !== (value || '')) setDraft(value || '');
  }

  const update = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const areaHandlers = dragProps((x, y) => {
    if (!areaW) return;
    update({ ...hsv, s: clamp(x / areaW, 0, 1), v: 1 - clamp(y / AREA_HEIGHT, 0, 1) });
  });
  const hueHandlers = dragProps((x) => {
    if (!barW) return;
    update({ ...hsv, h: clamp(x / barW, 0, 1) * 360 });
  });

  const onDraft = (text: string) => {
    setDraft(text);
    const n = normalizeHex(text);
    if (n) {
      setHsv(hexToHsv(n));
      onChange(n);
    }
  };
  const draftInvalid = draft.trim() !== '' && normalizeHex(draft) === null;

  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const solid = value ? currentHex : '#00000000';

  return (
    <View style={styles.root} testID={testID}>
      {/* Saturación (izquierda a derecha) y brillo (arriba a abajo) */}
      <View
        style={[styles.area, { height: AREA_HEIGHT }]}
        onLayout={(e: LayoutChangeEvent) => setAreaW(e.nativeEvent.layout.width)}
        accessibilityRole="adjustable"
        accessibilityLabel="Saturación y brillo"
        {...areaHandlers}
        testID={`${testID}-area`}
      >
        <Svg width="100%" height="100%" pointerEvents="none">
          <Defs>
            <LinearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id={`${uid}v`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000000" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={hueColor} />
          <Rect width="100%" height="100%" fill={`url(#${uid}s)`} />
          <Rect width="100%" height="100%" fill={`url(#${uid}v)`} />
        </Svg>
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: hsv.s * areaW - THUMB / 2, top: (1 - hsv.v) * AREA_HEIGHT - THUMB / 2 }]}
        />
      </View>

      {/* Tono */}
      <View
        style={[styles.bar, { height: BAR_HEIGHT }]}
        onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}
        accessibilityRole="adjustable"
        accessibilityLabel="Tono"
        accessibilityValue={{ min: 0, max: 360, now: Math.round(hsv.h) }}
        {...hueHandlers}
        testID={`${testID}-hue`}
      >
        <Svg width="100%" height="100%" pointerEvents="none">
          <Defs>
            <LinearGradient id={`${uid}h`} x1="0" y1="0" x2="1" y2="0">
              {[0, 60, 120, 180, 240, 300, 360].map((deg) => (
                <Stop key={deg} offset={deg / 360} stopColor={hsvToHex({ h: deg % 360, s: 1, v: 1 })} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${uid}h)`} />
        </Svg>
        <View pointerEvents="none" style={[styles.thumb, styles.barThumb, { left: (hsv.h / 360) * barW - THUMB / 2, backgroundColor: hueColor }]} />
      </View>

      {/* Vista previa y código hex */}
      <View style={styles.hexRow}>
        <View style={[styles.preview, value ? { backgroundColor: solid } : styles.previewEmpty]} testID={`${testID}-preview`} accessibilityLabel={value ? `Color ${value}` : 'Sin color'} />
        <TextInput
          style={[styles.hexInput, draftInvalid && styles.hexInvalid]}
          value={draft}
          onChangeText={onDraft}
          onBlur={() => setDraft(value || '')}
          placeholder="#A67B5B"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          accessibilityLabel="Código de color hexadecimal"
          testID={`${testID}-hex`}
        />
      </View>
      {draftInvalid && <Text style={styles.error} testID={`${testID}-error`}>Usa un código de 6 dígitos, como #A67B5B.</Text>}

      {/* Paleta */}
      <View style={styles.presets} accessibilityRole="radiogroup">
        {SWATCH_PRESETS.map((p) => {
          const selected = value.toUpperCase() === p.hex;
          return (
            <TouchableOpacity
              key={p.hex}
              style={styles.presetHit}
              onPress={() => onDraft(p.hex)}
              accessibilityRole="radio"
              accessibilityLabel={`${p.name} ${p.hex}`}
              accessibilityState={{ selected }}
              testID={`${testID}-preset-${p.hex.slice(1)}`}
            >
              <View style={[styles.preset, { backgroundColor: p.hex }, selected && styles.presetSelected]}>
                {selected && <Text style={[styles.check, { color: readableOn(p.hex) }]}>{'\u2713'}</Text>}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.md },
  area: { borderRadius: Radii.md, overflow: 'hidden', cursor: 'crosshair' as never },
  bar: { borderRadius: Radii.full, justifyContent: 'center', cursor: 'pointer' as never },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 3, borderColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 3 },
  barThumb: { top: (BAR_HEIGHT - THUMB) / 2 },
  hexRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  preview: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: Colors.borderMedium },
  previewEmpty: { backgroundColor: Colors.surfaceSubtle, borderStyle: 'dashed' },
  hexInput: { flex: 1, minHeight: 48, paddingHorizontal: Spacing.lg, borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.borderMedium, backgroundColor: Colors.surface, color: Colors.text, fontFamily: 'monospace', ...Typography.body },
  hexInvalid: { borderColor: Colors.danger },
  error: { ...Typography.caption, color: Colors.dangerDark },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  presetHit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  preset: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(15,23,42,0.18)', alignItems: 'center', justifyContent: 'center' },
  presetSelected: { borderWidth: 2, borderColor: '#0F172A' },
  check: { fontSize: 14, fontWeight: '800' },
});
