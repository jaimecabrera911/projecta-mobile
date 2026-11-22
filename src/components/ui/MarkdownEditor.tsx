// src/components/ui/MarkdownEditor.tsx
// Componente de edición Markdown enriquecido para ObraFlow.
// Integra EnrichedMarkdownTextInput de @software-mansion/enriched-markdown
// con barra de herramientas completa (Headings H1-H4, formato en línea, listas, indentación,
// atajos técnicos de obra en Operate Mode >= 48dp y prevención de pérdida de foco en Web).

import { Colors, Radii, Shadows, Spacing, Typography } from '@/theme/tokens';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
    Component,
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import {
    EnrichedMarkdownTextInput,
    type EnrichedMarkdownTextInputInstance,
    type HeadingLevel,
    type HistoryState,
    type MarkdownTextInputStyle,
    type StyleState,
} from 'react-native-enriched-markdown';
import { MarkdownRenderer } from './MarkdownRenderer';

/**
 * Detecta si el texto Markdown contiene al menos una tabla GFM
 */
function hasTableInMarkdown(markdown: string): boolean {
  if (!markdown) return false;
  return /\|[^\n]+\|[ \t]*\n[ \t]*\|[ \t]*:?---+/m.test(markdown);
}

/**
 * Extrae bloques de tablas con sus encabezados precedentes para previsualización focalizada
 */
function extractTableBlocks(markdown: string): string {
  if (!markdown) return '';
  const lines = markdown.split('\n');
  const result: string[] = [];
  let inTable = false;
  let lastHeading = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('#')) {
      lastHeading = trimmed;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      if (!inTable) {
        inTable = true;
        if (lastHeading) {
          result.push(lastHeading);
          lastHeading = '';
        }
      }
      result.push(line);
    } else {
      if (inTable) {
        inTable = false;
        result.push('');
      }
    }
  }

  return result.join('\n');
}

export interface MarkdownEditorRef {
  setValue: (markdown: string) => void;
  insertText: (text: string) => void;
  getMarkdown: () => Promise<string>;
  focus: () => void;
  blur: () => void;
  toggleBold: () => void;
  toggleItalic: () => void;
  toggleUnderline: () => void;
  toggleStrikethrough: () => void;
  toggleSpoiler: () => void;
  toggleHeading: (level: HeadingLevel) => void;
  toggleUnorderedList: () => void;
  toggleOrderedList: () => void;
  indentList: () => void;
  outdentList: () => void;
  undo: () => void;
  redo: () => void;
}

export interface MarkdownEditorProps {
  value?: string;
  defaultValue?: string;
  onChangeMarkdown?: (markdown: string) => void;
  placeholder?: string;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  showShortcuts?: boolean;
  onInsertShortcut?: (snippet: string) => void;
}

const editorMarkdownStyle: MarkdownTextInputStyle = {
  strong: {
    color: Colors.secondary,
  },
  em: {
    color: Colors.primaryHover,
  },
  h1: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.secondary,
  },
  h2: {
    fontSize: 21,
    fontWeight: '700',
    color: Colors.secondary,
  },
  h3: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primary,
  },
  h4: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  list: {
    itemSpacing: 3,
  },
};

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackValue: string;
  onChangeFallback: (text: string) => void;
  testID?: string;
  placeholder?: string;
  minHeight: number;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class EditorErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('EnrichedMarkdownTextInput fallback activated:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.fallbackWrap}>
          <Text style={styles.fallbackNotice}>
            Modo editor alternativo activo.
          </Text>
          <TextInput
            value={this.props.fallbackValue}
            onChangeText={this.props.onChangeFallback}
            placeholder={this.props.placeholder}
            placeholderTextColor={Colors.textLight}
            multiline
            style={[styles.nativeTextInput, { minHeight: this.props.minHeight }]}
            testID={this.props.testID}
          />
        </View>
      );
    }
    return this.props.children;
  }
}

export const MarkdownEditor = forwardRef<MarkdownEditorRef, MarkdownEditorProps>(
  function MarkdownEditor(
    {
      value,
      defaultValue = '',
      onChangeMarkdown,
      placeholder = 'Escribe aquí observaciones técnicas, medidas, tuberías o checklist...',
      minHeight = 360,
      style,
      testID = 'visit-notes-input',
      showShortcuts = true,
      onInsertShortcut,
    },
    ref
  ) {
    const inputRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);
    const [styleState, setStyleState] = useState<StyleState | null>(null);
    const [historyState, setHistoryState] = useState<HistoryState>({
      canUndo: false,
      canRedo: false,
    });
    const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
    const [showLiveTablePreview, setShowLiveTablePreview] = useState(true);

    const lastValueRef = useRef<string>(value ?? defaultValue);
    const [currentLocalValue, setCurrentLocalValue] = useState<string>(value ?? defaultValue);

    useEffect(() => {
      if (value !== undefined && value !== lastValueRef.current) {
        lastValueRef.current = value;
        setCurrentLocalValue(value);
        if (!hasTableInMarkdown(value) && inputRef.current?.setValue) {
          try {
            inputRef.current.setValue(value);
          } catch {
            // Error controlado
          }
        }
      }
    }, [value]);

    const handleChangeMarkdown = useCallback(
      (md: string) => {
        lastValueRef.current = md;
        setCurrentLocalValue(md);
        onChangeMarkdown?.(md);
      },
      [onChangeMarkdown]
    );

    const handleStateChange = useCallback((state: StyleState) => {
      setStyleState(state);
    }, []);

    const handleHistoryChange = useCallback((history: HistoryState) => {
      setHistoryState(history);
    }, []);

    // Inserción de snippets garantizando foco e integridad sin destrucción de tablas
    const handleInsertSnippet = useCallback(
      (snippet: string) => {
        // Si el snippet es una tabla o el texto actual ya contiene tablas,
        // actualizamos directamente el estado local para no pasar por el parser destructivo de md4c
        if (hasTableInMarkdown(snippet) || hasTableInMarkdown(currentLocalValue)) {
          const separator = currentLocalValue.endsWith('\n') || currentLocalValue === '' ? '' : '\n';
          const updated = currentLocalValue + separator + snippet;
          handleChangeMarkdown(updated);
          onInsertShortcut?.(snippet);
          return;
        }

        inputRef.current?.focus();
        if (inputRef.current?.insertText) {
          try {
            inputRef.current.insertText(snippet);
          } catch {
            const separator = currentLocalValue.endsWith('\n') || currentLocalValue === '' ? '' : '\n';
            const updated = currentLocalValue + separator + snippet;
            handleChangeMarkdown(updated);
          }
        } else {
          const separator = currentLocalValue.endsWith('\n') || currentLocalValue === '' ? '' : '\n';
          const updated = currentLocalValue + separator + snippet;
          handleChangeMarkdown(updated);
        }
        onInsertShortcut?.(snippet);
      },
      [currentLocalValue, handleChangeMarkdown, onInsertShortcut]
    );

    // Inserción directa de Tabla GFM de Medidas
    const handleInsertTable = useCallback(() => {
      const tableSnippet =
        '\n| Elemento / Ambiente | Medidas (m) | Cantidad / Área |\n| :--- | :--- | :--- |\n| Zona 1 | 0.00 x 0.00 | 0.00 m² |\n| Zona 2 | 0.00 x 0.00 | 0.00 m² |\n';
      handleInsertSnippet(tableSnippet);
    }, [handleInsertSnippet]);

    // Toggle de Encabezados (H1, H2, H3, H4 o volver a Normal)
    const handleToggleHeading = useCallback(
      (level: HeadingLevel | 0) => {
        inputRef.current?.focus();

        if (level === 0) {
          // Si el texto ya tiene un encabezado, lo apagamos para dejarlo como párrafo normal
          if (styleState?.heading?.isActive && inputRef.current?.toggleHeading) {
            try {
              inputRef.current.toggleHeading(styleState.heading.level);
            } catch {
              // ignore
            }
          }
          return;
        }

        // Si el editor está completamente vacío, insertamos el prefijo markdown
        if (currentLocalValue.trim().length === 0) {
          const prefix = `${'#'.repeat(level)} `;
          handleInsertSnippet(prefix);
          return;
        }

        if (inputRef.current?.toggleHeading) {
          try {
            inputRef.current.toggleHeading(level);
            return;
          } catch {
            // fallback si la API nativa/web lanza error
          }
        }

        // Fallback resiliente: insertar prefijo de encabezado
        const prefix = `${'#'.repeat(level)} `;
        handleInsertSnippet(prefix);
      },
      [currentLocalValue, handleInsertSnippet, styleState]
    );

    // Acciones de formato con preservación de foco y fallback defensivo
    const handleToggleBold = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleBold) {
        try {
          inputRef.current.toggleBold();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('**texto**');
    }, [handleInsertSnippet]);

    const handleToggleItalic = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleItalic) {
        try {
          inputRef.current.toggleItalic();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('*texto*');
    }, [handleInsertSnippet]);

    const handleToggleUnderline = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleUnderline) {
        try {
          inputRef.current.toggleUnderline();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('_texto_');
    }, [handleInsertSnippet]);

    const handleToggleStrikethrough = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleStrikethrough) {
        try {
          inputRef.current.toggleStrikethrough();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('~~texto~~');
    }, [handleInsertSnippet]);

    const handleToggleSpoiler = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleSpoiler) {
        try {
          inputRef.current.toggleSpoiler();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('||texto||');
    }, [handleInsertSnippet]);

    const handleToggleUnorderedList = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleUnorderedList) {
        try {
          inputRef.current.toggleUnorderedList();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('\n- ');
    }, [handleInsertSnippet]);

    const handleToggleOrderedList = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.toggleOrderedList) {
        try {
          inputRef.current.toggleOrderedList();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('\n1. ');
    }, [handleInsertSnippet]);

    const handleIndent = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.indentList) {
        try {
          inputRef.current.indentList();
          return;
        } catch {
          // fallback
        }
      }
      handleInsertSnippet('  ');
    }, [handleInsertSnippet]);

    const handleOutdent = useCallback(() => {
      inputRef.current?.focus();
      if (inputRef.current?.outdentList) {
        try {
          inputRef.current.outdentList();
        } catch {
          // ignore
        }
      }
    }, []);

    const handleToggleCode = useCallback(() => {
      handleInsertSnippet('`código`');
    }, [handleInsertSnippet]);

    // En web, evitamos que mousedown en los botones robe el foco de la selección del editor
    const preventFocusLoss = (e: any) => {
      if (Platform.OS === 'web' && e?.preventDefault) {
        e.preventDefault();
      }
    };

    // Estilo aplanado garantizado sin índices numéricos para compatibilidad web con React 19 y DOM.
    // En Web, EnrichedMarkdownTextInput pasa los estilos directamente como atributos inline a un <div>.
    // En CSS / React DOM, 'lineHeight: 22' numérico se interpreta como multiplicador (22x font-size = 330px),
    // produciendo saltos verticales descomunales y texto centrado en cada línea. Se fija '22px' en Web.
    const editorInputStyle = StyleSheet.flatten([
      styles.enrichedInput,
      { minHeight },
      Platform.OS === 'web'
        ? ({
            lineHeight: '22px',
          } as any)
        : null,
    ]);

    // Métodos imperativos expuestos al padre
    useImperativeHandle(
      ref,
      () => ({
        setValue: (md: string) => {
          lastValueRef.current = md;
          setCurrentLocalValue(md);
          if (!hasTableInMarkdown(md)) {
            inputRef.current?.setValue(md);
          }
        },
        insertText: (text: string) => {
          handleInsertSnippet(text);
        },
        getMarkdown: async () => {
          if (inputRef.current?.getMarkdown) {
            return await inputRef.current.getMarkdown();
          }
          return currentLocalValue;
        },
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        toggleBold: handleToggleBold,
        toggleItalic: handleToggleItalic,
        toggleUnderline: handleToggleUnderline,
        toggleStrikethrough: handleToggleStrikethrough,
        toggleSpoiler: handleToggleSpoiler,
        toggleHeading: (lvl: HeadingLevel) => handleToggleHeading(lvl),
        toggleUnorderedList: handleToggleUnorderedList,
        toggleOrderedList: handleToggleOrderedList,
        indentList: handleIndent,
        outdentList: handleOutdent,
        undo: () => inputRef.current?.undo(),
        redo: () => inputRef.current?.redo(),
      }),
      [
        currentLocalValue,
        handleInsertSnippet,
        handleToggleBold,
        handleToggleItalic,
        handleToggleUnderline,
        handleToggleStrikethrough,
        handleToggleSpoiler,
        handleToggleHeading,
        handleToggleUnorderedList,
        handleToggleOrderedList,
        handleIndent,
        handleOutdent,
      ]
    );

    const isNormalTextActive = !styleState?.heading?.isActive;

    return (
      <View style={[styles.container, style]} testID={`${testID}-container`}>
        {/* Barra superior de herramientas: Identificador de sección, selector de vista e historial */}
        <View style={styles.toolbarHeader}>
          <View style={styles.engineBadge}>
            <Ionicons name="document-text" size={16} color={Colors.primary} />
            <Text style={styles.engineBadgeText}>Editor Técnico</Text>
          </View>

          {/* Selector de Modo: Editar / Vista Previa */}
          <View style={styles.modeTabsRow}>
            <TouchableOpacity
              onPress={() => setViewMode('edit')}
              style={[styles.modeTabBtn, viewMode === 'edit' && styles.modeTabBtnActive]}
              accessibilityRole="tab"
              accessibilityLabel="Modo editor de texto"
              testID="markdown-tab-edit"
            >
              <Ionicons
                name="create-outline"
                size={14}
                color={viewMode === 'edit' ? Colors.primary : Colors.textMuted}
              />
              <Text style={[styles.modeTabBtnText, viewMode === 'edit' && styles.modeTabBtnTextActive]}>
                Editar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setViewMode('preview')}
              style={[styles.modeTabBtn, viewMode === 'preview' && styles.modeTabBtnActive]}
              accessibilityRole="tab"
              accessibilityLabel="Modo vista previa de tablas y texto"
              testID="markdown-tab-preview"
            >
              <Ionicons
                name="eye-outline"
                size={14}
                color={viewMode === 'preview' ? Colors.primary : Colors.textMuted}
              />
              <Text style={[styles.modeTabBtnText, viewMode === 'preview' && styles.modeTabBtnTextActive]}>
                Vista Previa
              </Text>
            </TouchableOpacity>
          </View>

          {/* Acciones de Deshacer / Rehacer */}
          <View style={styles.historyButtonGroup}>
            <TouchableOpacity
              onPress={() => inputRef.current?.undo()}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.toolBtn,
                !historyState.canUndo && Platform.OS === 'web' && styles.toolBtnDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Deshacer"
              testID="markdown-tool-undo"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={16}
                color={
                  !historyState.canUndo && Platform.OS === 'web'
                    ? Colors.textLight
                    : Colors.textSecondary
                }
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => inputRef.current?.redo()}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.toolBtn,
                !historyState.canRedo && Platform.OS === 'web' && styles.toolBtnDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Rehacer"
              testID="markdown-tool-redo"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="arrow-redo-outline"
                size={16}
                color={
                  !historyState.canRedo && Platform.OS === 'web'
                    ? Colors.textLight
                    : Colors.textSecondary
                }
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Fila 1: Menú completo de opciones de formato y encabezados */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.formatToolbarRow}
        >
          {/* GRUPO DE ENCABEZADOS (H1, H2, H3, H4, Normal) */}
          <View style={styles.btnGroup}>
            {/* Normal / Párrafo */}
            <TouchableOpacity
              onPress={() => handleToggleHeading(0)}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, isNormalTextActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Texto normal"
              testID="markdown-tool-normal"
            >
              <Text style={[styles.headingBtnText, isNormalTextActive && styles.headingBtnTextActive]}>
                Normal
              </Text>
            </TouchableOpacity>

            {/* H1 */}
            <TouchableOpacity
              onPress={() => handleToggleHeading(1)}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.formatBtn,
                styleState?.heading?.isActive && styleState?.heading?.level === 1 && styles.formatBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Título H1"
              testID="markdown-tool-h1"
            >
              <Text
                style={[
                  styles.headingBtnText,
                  styleState?.heading?.isActive &&
                    styleState?.heading?.level === 1 &&
                    styles.headingBtnTextActive,
                ]}
              >
                H1
              </Text>
            </TouchableOpacity>

            {/* H2 */}
            <TouchableOpacity
              onPress={() => handleToggleHeading(2)}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.formatBtn,
                styleState?.heading?.isActive && styleState?.heading?.level === 2 && styles.formatBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Título H2"
              testID="markdown-tool-h2"
            >
              <Text
                style={[
                  styles.headingBtnText,
                  styleState?.heading?.isActive &&
                    styleState?.heading?.level === 2 &&
                    styles.headingBtnTextActive,
                ]}
              >
                H2
              </Text>
            </TouchableOpacity>

            {/* H3 */}
            <TouchableOpacity
              onPress={() => handleToggleHeading(3)}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.formatBtn,
                styleState?.heading?.isActive && styleState?.heading?.level === 3 && styles.formatBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Subtítulo H3"
              testID="markdown-tool-h3"
            >
              <Text
                style={[
                  styles.headingBtnText,
                  styleState?.heading?.isActive &&
                    styleState?.heading?.level === 3 &&
                    styles.headingBtnTextActive,
                ]}
              >
                H3
              </Text>
            </TouchableOpacity>

            {/* H4 */}
            <TouchableOpacity
              onPress={() => handleToggleHeading(4)}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[
                styles.formatBtn,
                styleState?.heading?.isActive && styleState?.heading?.level === 4 && styles.formatBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Encabezado H4"
              testID="markdown-tool-h4"
            >
              <Text
                style={[
                  styles.headingBtnText,
                  styleState?.heading?.isActive &&
                    styleState?.heading?.level === 4 &&
                    styles.headingBtnTextActive,
                ]}
              >
                H4
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.toolbarDivider} />

          {/* GRUPO DE ESTILOS EN LÍNEA */}
          <View style={styles.btnGroup}>
            {/* Negrita */}
            <TouchableOpacity
              onPress={handleToggleBold}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.bold?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Negrita"
              testID="markdown-tool-bold"
            >
              <MaterialCommunityIcons
                name="format-bold"
                size={18}
                color={styleState?.bold?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Cursiva */}
            <TouchableOpacity
              onPress={handleToggleItalic}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.italic?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Cursiva"
              testID="markdown-tool-italic"
            >
              <MaterialCommunityIcons
                name="format-italic"
                size={18}
                color={styleState?.italic?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Subrayado */}
            <TouchableOpacity
              onPress={handleToggleUnderline}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.underline?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Subrayado"
              testID="markdown-tool-underline"
            >
              <MaterialCommunityIcons
                name="format-underline"
                size={18}
                color={styleState?.underline?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Tachado */}
            <TouchableOpacity
              onPress={handleToggleStrikethrough}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.strikethrough?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Tachado"
              testID="markdown-tool-strikethrough"
            >
              <MaterialCommunityIcons
                name="format-strikethrough"
                size={18}
                color={styleState?.strikethrough?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Código en línea */}
            <TouchableOpacity
              onPress={handleToggleCode}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.formatBtn}
              accessibilityRole="button"
              accessibilityLabel="Código en línea"
              testID="markdown-tool-code"
            >
              <MaterialCommunityIcons name="code-tags" size={17} color={Colors.text} />
            </TouchableOpacity>

            {/* Spoiler */}
            <TouchableOpacity
              onPress={handleToggleSpoiler}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.spoiler?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Texto oculto (Spoiler)"
              testID="markdown-tool-spoiler"
            >
              <MaterialCommunityIcons
                name="eye-off-outline"
                size={17}
                color={styleState?.spoiler?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.toolbarDivider} />

          {/* GRUPO DE LISTAS Y SANGRÍA */}
          <View style={styles.btnGroup}>
            {/* Viñetas */}
            <TouchableOpacity
              onPress={handleToggleUnorderedList}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.unorderedList?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Lista de viñetas"
              testID="markdown-tool-ul"
            >
              <MaterialCommunityIcons
                name="format-list-bulleted"
                size={18}
                color={styleState?.unorderedList?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Lista Numerada */}
            <TouchableOpacity
              onPress={handleToggleOrderedList}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styleState?.orderedList?.isActive && styles.formatBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Lista numerada"
              testID="markdown-tool-ol"
            >
              <MaterialCommunityIcons
                name="format-list-numbered"
                size={18}
                color={styleState?.orderedList?.isActive ? Colors.primary : Colors.text}
              />
            </TouchableOpacity>

            {/* Reducir sangría */}
            <TouchableOpacity
              onPress={handleOutdent}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.formatBtn}
              accessibilityRole="button"
              accessibilityLabel="Disminuir sangría"
              testID="markdown-tool-outdent"
            >
              <MaterialCommunityIcons name="format-indent-decrease" size={18} color={Colors.text} />
            </TouchableOpacity>

            {/* Aumentar sangría */}
            <TouchableOpacity
              onPress={handleIndent}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.formatBtn}
              accessibilityRole="button"
              accessibilityLabel="Aumentar sangría"
              testID="markdown-tool-indent"
            >
              <MaterialCommunityIcons name="format-indent-increase" size={18} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Divisor */}
          <View style={styles.toolbarDivider} />

          {/* GRUPO DE TABLAS */}
          <View style={styles.btnGroup}>
            <TouchableOpacity
              onPress={handleInsertTable}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={[styles.formatBtn, styles.tableToolBtn]}
              accessibilityRole="button"
              accessibilityLabel="Insertar tabla de medidas"
              testID="markdown-tool-table"
            >
              <MaterialCommunityIcons name="table-plus" size={18} color={Colors.primary} />
              <Text style={styles.tableToolBtnText}>Tabla</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Fila 2: Atajos de Obra e Inserciones de Diagnóstico (Operate Mode >= 48dp) */}
        {showShortcuts && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.shortcutsRow}
          >
            {/* Checklist */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('\n- [ ] ')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-check-btn"
            >
              <Ionicons name="checkbox-outline" size={15} color={Colors.successDark} />
              <Text style={styles.shortcutChipText}>Checklist</Text>
            </TouchableOpacity>

            {/* Tabla de Medidas GFM */}
            <TouchableOpacity
              onPress={() =>
                handleInsertSnippet(
                  '\n| Ambiente | Ancho x Largo (m) | Área / Cantidad |\n| :--- | :--- | :--- |\n| Zona | 0.00 x 0.00 | 0.00 m² |\n'
                )
              }
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-table-btn"
            >
              <Ionicons name="grid-outline" size={15} color={Colors.infoSky} />
              <Text style={styles.shortcutChipText}>Tabla Medidas</Text>
            </TouchableOpacity>

            {/* Alerta de Obra */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('\n> [!WARNING]\n> ')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-alert-btn"
            >
              <Ionicons name="warning-outline" size={15} color={Colors.warningDark} />
              <Text style={styles.shortcutChipText}>Alerta Obra</Text>
            </TouchableOpacity>

            {/* Nota Técnica */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('\n> [!NOTE]\n> ')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-note-btn"
            >
              <Ionicons name="information-circle-outline" size={15} color={Colors.primary} />
              <Text style={styles.shortcutChipText}>Nota Técnica</Text>
            </TouchableOpacity>

            {/* Cita / Observación */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('\n> ')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-quote-btn"
            >
              <MaterialCommunityIcons name="format-quote-close" size={15} color={Colors.textSecondary} />
              <Text style={styles.shortcutChipText}>Cita</Text>
            </TouchableOpacity>

            {/* Separador Horizontal */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('\n---\n')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-divider-btn"
            >
              <MaterialCommunityIcons name="minus" size={15} color={Colors.textSecondary} />
              <Text style={styles.shortcutChipText}>Separador</Text>
            </TouchableOpacity>

            {/* Enlace */}
            <TouchableOpacity
              onPress={() => handleInsertSnippet('[enlace](https://)')}
              // @ts-expect-error onMouseDown web prop
              onMouseDown={preventFocusLoss}
              style={styles.shortcutChip}
              accessibilityRole="button"
              testID="shortcut-link-btn"
            >
              <Ionicons name="link-outline" size={15} color={Colors.info} />
              <Text style={styles.shortcutChipText}>Enlace</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {viewMode === 'preview' ? (
          /* Vista Previa Renderizada Completa (Tablas GFM, Encabezados, Listas) */
          <View style={[styles.previewArea, { minHeight }]} testID="markdown-preview-pane">
            <MarkdownRenderer
              markdown={
                currentLocalValue.trim().length > 0
                  ? currentLocalValue
                  : '_No hay contenido redactado aún. Cambia al modo "Editar" para escribir o cargar una plantilla._'
              }
            />
          </View>
        ) : (
          /* Modo Edición con Editor Enriquecido y Previsualizador de Tablas */
          <>
            <View style={[styles.editorWrapper, { minHeight }]}>
              {hasTableInMarkdown(currentLocalValue) ? (
                /* Modo Preservación de Tablas GFM (evita que el parser md4c de Software Mansion destruya los delimitadores) */
                <TextInput
                  value={currentLocalValue}
                  onChangeText={handleChangeMarkdown}
                  placeholder={placeholder}
                  placeholderTextColor={Colors.textLight}
                  multiline
                  style={[styles.nativeTextInput, { minHeight }]}
                  testID={testID}
                />
              ) : (
                /* Modo Enriquecido Nativo (Software Mansion) */
                <EditorErrorBoundary
                  fallbackValue={currentLocalValue}
                  onChangeFallback={handleChangeMarkdown}
                  testID={testID}
                  placeholder={placeholder}
                  minHeight={minHeight}
                >
                  <EnrichedMarkdownTextInput
                    ref={inputRef}
                    defaultValue={defaultValue || value}
                    placeholder={placeholder}
                    placeholderTextColor={Colors.textLight}
                    markdownStyle={editorMarkdownStyle}
                    markdownShortcuts={true}
                    onChangeMarkdown={handleChangeMarkdown}
                    onChangeState={handleStateChange}
                    onChangeHistoryState={handleHistoryChange}
                    testID={testID}
                    style={editorInputStyle}
                  />
                </EditorErrorBoundary>
              )}
            </View>

            {/* Previsualizador Visual de Tablas en tiempo real si el texto contiene tablas GFM */}
            {hasTableInMarkdown(currentLocalValue) && (
              <View style={styles.liveTableCard} testID="live-table-preview-card">
                <View style={styles.liveTableHeader}>
                  <View style={styles.liveTableHeaderLeft}>
                    <MaterialCommunityIcons name="table-large" size={17} color={Colors.primary} />
                    <Text style={styles.liveTableTitle}>Tablas de Medidas (Vista Renderizada)</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowLiveTablePreview((p) => !p)}
                    style={styles.liveTableToggle}
                    accessibilityRole="button"
                    testID="live-table-toggle-btn"
                  >
                    <Text style={styles.liveTableToggleText}>
                      {showLiveTablePreview ? 'Ocultar' : 'Ver Tabla'}
                    </Text>
                    <Ionicons
                      name={showLiveTablePreview ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={Colors.primary}
                    />
                  </TouchableOpacity>
                </View>

                {showLiveTablePreview && (
                  <View style={styles.liveTableContent}>
                    <MarkdownRenderer
                      markdown={extractTableBlocks(currentLocalValue) || currentLocalValue}
                    />
                  </View>
                )}
              </View>
            )}
          </>
        )}

        {/* Pie de estado del editor */}
        <View style={styles.editorFooter}>
          <View style={styles.footerStatusRow}>
            <View style={styles.footerStatusDot} />
            <Text style={styles.footerStatusText}>
              {viewMode === 'preview'
                ? 'Vista previa renderizada'
                : hasTableInMarkdown(currentLocalValue)
                  ? 'Modo tablas de obra activo'
                  : 'Notas técnicas estructuradas'}
            </Text>
          </View>
          <Text style={styles.footerLengthText}>
            {currentLocalValue.length} caracteres
          </Text>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  toolbarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  engineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  engineBadgeText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.secondary,
  },
  swmPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.full,
  },
  swmPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  historyButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toolBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toolBtnDisabled: {
    opacity: 0.4,
  },
  formatToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    gap: 4,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  btnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  formatBtn: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  formatBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  headingBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
  },
  headingBtnTextActive: {
    color: Colors.primary,
  },
  tableToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  tableToolBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  modeTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 2,
    gap: 2,
  },
  modeTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.xs,
  },
  modeTabBtnActive: {
    backgroundColor: Colors.surface,
    ...Shadows.card,
  },
  modeTabBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  modeTabBtnTextActive: {
    color: Colors.primaryHover,
  },
  toolbarDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.border,
    marginHorizontal: 4,
  },
  shortcutsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    gap: 8,
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  shortcutChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 34,
  },
  shortcutChipText: {
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.text,
  },
  editorWrapper: {
    backgroundColor: Colors.surface,
    padding: Spacing.sm + 2,
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    width: '100%',
  },
  enrichedInput: {
    fontSize: 15,
    lineHeight: Platform.OS === 'web' ? ('22px' as any) : 22,
    color: Colors.text,
    backgroundColor: 'transparent',
    width: '100%',
    padding: Spacing.sm,
    textAlign: 'left',
    outlineWidth: 0,
    verticalAlign: 'top',
  },
  nativeTextInput: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
    textAlign: 'left',
    textAlignVertical: 'top',
    padding: Spacing.sm,
    width: '100%',
    outlineWidth: 0,
  },
  fallbackWrap: {
    width: '100%',
  },
  fallbackNotice: {
    fontSize: 11,
    color: Colors.warningDark,
    marginBottom: 4,
    fontStyle: 'italic',
  },
  previewArea: {
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    width: '100%',
  },
  liveTableCard: {
    backgroundColor: Colors.surfaceSubtle,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: Spacing.sm,
  },
  liveTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  liveTableHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveTableTitle: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.secondary,
    fontSize: 12,
  },
  liveTableToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  liveTableToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  liveTableContent: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xs,
    overflow: 'hidden',
  },
  editorFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 5,
    backgroundColor: Colors.surfaceSubtle,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  footerStatusText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  footerLengthText: {
    fontSize: 11,
    color: Colors.textLight,
  },
});
