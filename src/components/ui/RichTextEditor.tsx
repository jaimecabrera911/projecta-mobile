// Editor de texto enriquecido (react-native-enriched-html): HTML de entrada y salida, igual en iOS, Android y web.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  EnrichedTextInput,
  type EnrichedTextInputInstance,
  type OnChangeHtmlEvent,
  type OnChangeStateEvent,
} from 'react-native-enriched-html';
import { Colors, Radii, Spacing } from '@/theme/tokens';

export interface RichTextEditorProps {
  initialHtml: string;
  readOnly?: boolean;
  onChange?: (html: string) => void;
  testID?: string;
  /** Alto total del editor en px (barra incluida). */
  height?: number;
  placeholder?: string;
}

export interface RichTextEditorRef {
  getHTML: () => Promise<string>;
}

type FormatKey = 'bold' | 'italic' | 'underline' | 'unorderedList' | 'orderedList';

const TOOLS: { key: FormatKey; icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; label: string; run: (i: EnrichedTextInputInstance) => void }[] = [
  { key: 'bold', icon: 'format-bold', label: 'Negrita', run: (i) => i.toggleBold() },
  { key: 'italic', icon: 'format-italic', label: 'Cursiva', run: (i) => i.toggleItalic() },
  { key: 'underline', icon: 'format-underline', label: 'Subrayado', run: (i) => i.toggleUnderline() },
  { key: 'unorderedList', icon: 'format-list-bulleted', label: 'Lista con viñetas', run: (i) => i.toggleUnorderedList() },
  { key: 'orderedList', icon: 'format-list-numbered', label: 'Lista numerada', run: (i) => i.toggleOrderedList() },
];

// El HTML inicial se fija al montar: el padre debe usar `key` para remontar con otro contenido.
export const RichTextEditor = forwardRef<RichTextEditorRef, RichTextEditorProps>(function RichTextEditor(
  { initialHtml, readOnly = false, onChange, testID = 'rich-text-editor', height = 220, placeholder = 'Escribe aquí...' },
  ref,
) {
  const input = useRef<EnrichedTextInputInstance>(null);
  const [format, setFormat] = useState<OnChangeStateEvent | null>(null);
  // La librería destruye y recrea el editor si cambia `defaultValue`, y luego falla al leer el anterior:
  // se congela al montar y los eventos se entregan con funciones estables.
  const [defaultValue] = useState(initialHtml);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const handleHtml = useCallback((e: { nativeEvent: OnChangeHtmlEvent }) => onChangeRef.current?.(e.nativeEvent.value), []);
  const handleState = useCallback((e: { nativeEvent: OnChangeStateEvent }) => setFormat(e.nativeEvent), []);

  useImperativeHandle(ref, () => ({ getHTML: async () => (await input.current?.getHTML()) ?? defaultValue }));

  return (
    <View style={[styles.box, { height }]} testID={testID}>
      {!readOnly && (
        <View style={styles.toolbar} testID={`${testID}-toolbar`}>
          {TOOLS.map((t) => {
            const active = Boolean(format?.[t.key]?.isActive);
            return (
              <TouchableOpacity
                key={t.key}
                testID={`${testID}-${t.key}`}
                accessibilityRole="button"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: active }}
                onPress={() => input.current && t.run(input.current)}
                style={[styles.tool, active && styles.toolActive]}
              >
                <MaterialCommunityIcons name={t.icon} size={22} color={active ? Colors.primaryHover : Colors.text} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <EnrichedTextInput
        ref={input}
        testID={`${testID}-input`}
        defaultValue={defaultValue}
        editable={!readOnly}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        onChangeHtml={handleHtml}
        onChangeState={handleState}
        style={styles.input}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radii.lg, overflow: 'hidden', backgroundColor: Colors.surface },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surfaceSubtle, paddingHorizontal: Spacing.xs },
  tool: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: Radii.md },
  toolActive: { backgroundColor: Colors.primaryLight },
  input: { flex: 1, padding: Spacing.md, fontSize: 15, color: Colors.text },
});
