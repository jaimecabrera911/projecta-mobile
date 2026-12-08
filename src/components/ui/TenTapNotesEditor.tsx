// src/components/ui/TenTapNotesEditor.tsx
// Componente de edición de texto enriquecido basado en TenTap Editor (@10play/tentap-editor).
// Multiplataforma (Expo Web, iOS, Android) mediante TipTap/ProseMirror con barra de herramientas de campo (Operate Mode).

import React, { forwardRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import {
  CoreBridge,
  RichText,
  TenTapStartKit,
  Toolbar,
  useEditorBridge,
} from '@10play/tentap-editor';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radii, Typography, Shadows } from '@/theme/tokens';

export interface TenTapNotesEditorRef {
  getHTML: () => Promise<string>;
  getText: () => Promise<string>;
  focus: () => void;
}

export interface TenTapNotesEditorProps {
  initialContent?: string;
  minHeight?: number;
  testID?: string;
}

const EDITOR_CUSTOM_CSS = `
  #root div .ProseMirror,
  .ProseMirror {
    box-sizing: border-box;
    padding: ${Spacing.lg}px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: ${Typography.body.fontSize}px;
    line-height: ${Typography.body.lineHeight}px;
    color: ${Colors.text};
  }
  .ProseMirror > :first-child {
    margin-top: 0;
  }
  .ProseMirror > :last-child {
    margin-bottom: 0;
  }
`;

const EDITOR_BRIDGE_EXTENSIONS = [
  ...TenTapStartKit,
  CoreBridge.configureCSS(EDITOR_CUSTOM_CSS),
];

/**
 * Convierte texto plano a HTML seguro si no contiene etiquetas HTML
 */
function normalizeContentToHTML(content: string): string {
  if (!content || !content.trim()) return '';
  const trimmed = content.trim();
  if (trimmed.startsWith('<') && trimmed.endsWith('>')) {
    return trimmed;
  }
  // Si contiene saltos de línea planos, convertir a párrafos
  return trimmed
    .split('\n\n')
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('');
}

export const TenTapNotesEditor = forwardRef<TenTapNotesEditorRef, TenTapNotesEditorProps>(
  function TenTapNotesEditor(
    {
      initialContent = '',
      minHeight = 400,
      testID = 'tentap-notes-editor',
    },
    ref
  ) {
    const formattedInitial = React.useMemo(
      () => normalizeContentToHTML(initialContent),
      [initialContent]
    );

    const editor = useEditorBridge({
      autofocus: false,
      avoidIosKeyboard: true,
      initialContent: formattedInitial,
      bridgeExtensions: EDITOR_BRIDGE_EXTENSIONS,
    });

    useImperativeHandle(ref, () => ({
      getHTML: async () => {
        try {
          return await editor.getHTML();
        } catch {
          return initialContent;
        }
      },
      getText: async () => {
        try {
          return await editor.getText();
        } catch {
          return initialContent;
        }
      },
      focus: () => {
        editor.focus();
      },
    }));

    return (
      <View style={[styles.container, { minHeight }]} testID={`${testID}-container`}>
        {/* Cabecera del Editor */}
        <View style={styles.editorHeader}>
          <View style={styles.headerTitleWrap}>
            <Ionicons name="document-text" size={16} color={Colors.primary} />
            <Text style={styles.headerTitleText}>Notas y Diagnóstico Técnico</Text>
          </View>
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>TenTap</Text>
          </View>
        </View>

        {/* Barra de Herramientas Táctil Superior (Siempre visible) */}
        <View style={styles.toolbarOuterWrap}>
          <Toolbar editor={editor} hidden={false} />
        </View>

        {/* Lienzo del Editor (WebView TipTap) */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.editorAreaWrap}
        >
          <RichText
            editor={editor}
            style={styles.richText}
            containerStyle={styles.richTextContainer}
          />
        </KeyboardAvoidingView>

        {/* Pie de Estado */}
        <View style={styles.editorFooter}>
          <View style={styles.footerIndicator}>
            <View style={styles.statusDot} />
            <Text style={styles.footerStatusText}>
              Editor enriquecido activo · Guardado automático al confirmar visita
            </Text>
          </View>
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
    ...Shadows.card,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 3,
    backgroundColor: Colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitleText: {
    ...Typography.caption,
    fontWeight: '800',
    color: Colors.secondary,
  },
  badgePill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryHover,
  },
  toolbarOuterWrap: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 44,
    justifyContent: 'center',
  },
  editorAreaWrap: {
    flex: 1,
    minHeight: 320,
    backgroundColor: Colors.surface,
  },
  richTextContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  richText: {
    flex: 1,
    backgroundColor: 'transparent',
    minHeight: 320,
  },
  editorFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
    backgroundColor: Colors.surfaceSubtle,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  footerIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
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
});
