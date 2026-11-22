// src/components/ui/MarkdownRenderer.tsx
// Componente adaptativo de renderizado Markdown para ObraFlow.
// Emplea react-native-enriched-markdown (Software Mansion) para renderizado nativo ultra-rápido.
import React, { Component, type ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { EnrichedMarkdownText, type MarkdownStyle } from 'react-native-enriched-markdown';
import { Colors, Radii, Spacing } from '@/theme/tokens';

export interface MarkdownRendererProps {
  markdown: string;
  style?: StyleProp<ViewStyle>;
  selectable?: boolean;
}

const defaultMarkdownStyle: MarkdownStyle = {
  h1: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.secondary,
    marginTop: 12,
    marginBottom: 6,
  },
  h2: {
    fontSize: 16.5,
    fontWeight: '700',
    color: Colors.secondary,
    marginTop: 10,
    marginBottom: 4,
  },
  h3: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 8,
    marginBottom: 4,
  },
  paragraph: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.text,
    marginTop: 4,
    marginBottom: 4,
  },
  table: {
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radii.sm,
    headerBackgroundColor: Colors.surfaceSubtle,
    cellPaddingHorizontal: 8,
    cellPaddingVertical: 6,
  },
  blockquote: {
    borderColor: Colors.primary,
    borderWidth: 3,
    backgroundColor: Colors.primaryLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginTop: 6,
    marginBottom: 6,
  },
  strong: {
    fontWeight: 'bold',
    color: Colors.secondary,
  },
  code: {
    backgroundColor: Colors.surfaceSubtle,
    fontFamily: 'monospace',
    fontSize: 12,
    color: Colors.primaryHover,
  },
};

/**
 * Fallback visual en caso de que el entorno no soporte el motor nativo.
 */
function FallbackMarkdownViewer({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <View style={styles.fallbackContainer}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <View key={idx} style={{ height: 6 }} />;
        }
        if (trimmed.startsWith('## ')) {
          return (
            <Text key={idx} style={styles.fallbackH2}>
              {trimmed.replace(/^##\s+/, '')}
            </Text>
          );
        }
        if (trimmed.startsWith('### ')) {
          return (
            <Text key={idx} style={styles.fallbackH3}>
              {trimmed.replace(/^###\s+/, '')}
            </Text>
          );
        }
        if (trimmed.startsWith('- [ ] ')) {
          return (
            <View key={idx} style={styles.fallbackCheckRow}>
              <View style={styles.fallbackCheckSquare} />
              <Text style={styles.fallbackCheckText}>
                {trimmed.replace(/^- \[[ x]\]\s+/, '')}
              </Text>
            </View>
          );
        }
        if (trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ')) {
          return (
            <View key={idx} style={styles.fallbackCheckRow}>
              <View style={[styles.fallbackCheckSquare, styles.fallbackCheckSquareDone]} />
              <Text style={[styles.fallbackCheckText, styles.fallbackCheckTextDone]}>
                {trimmed.replace(/^- \[[ x]\]\s+/, '')}
              </Text>
            </View>
          );
        }
        if (trimmed.startsWith('> [!')) {
          return (
            <View key={idx} style={styles.fallbackCallout}>
              <Text style={styles.fallbackCalloutText}>{trimmed}</Text>
            </View>
          );
        }
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
          if (trimmed.includes('---')) {
            return null; // Separador de tabla
          }
          const cells = trimmed
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
          const isHeader = idx > 0 && lines[idx + 1]?.includes('---');
          return (
            <View key={idx} style={[styles.fallbackTableRow, isHeader && styles.fallbackTableHeaderRow]}>
              {cells.map((cell, cIdx) => (
                <View key={cIdx} style={styles.fallbackTableCell}>
                  <Text style={[styles.fallbackTableCellText, isHeader && styles.fallbackTableHeaderText]}>
                    {cell}
                  </Text>
                </View>
              ))}
            </View>
          );
        }
        return (
          <Text key={idx} style={styles.fallbackParagraph}>
            {trimmed}
          </Text>
        );
      })}
    </View>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class MarkdownErrorBoundary extends Component<{ children: ReactNode; fallbackText: string }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Graceful fallback to simple renderer
  }

  render() {
    if (this.state.hasError) {
      return <FallbackMarkdownViewer text={this.props.fallbackText} />;
    }
    return this.props.children;
  }
}

export function MarkdownRenderer({
  markdown,
  style,
  selectable = true,
}: MarkdownRendererProps) {
  if (!markdown || !markdown.trim()) {
    return (
      <View style={[styles.emptyContainer, style]}>
        <Text style={styles.emptyText}>Sin notas técnicas registradas aún.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, style]} testID="markdown-renderer-view">
      <MarkdownErrorBoundary fallbackText={markdown}>
        <EnrichedMarkdownText
          markdown={markdown}
          markdownStyle={defaultMarkdownStyle}
          selectable={selectable}
          enableTaskListItemToggle={true}
          containerStyle={styles.markdownContainer}
        />
      </MarkdownErrorBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  markdownContainer: {
    width: '100%',
  },
  emptyContainer: {
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radii.md,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  fallbackContainer: {
    width: '100%',
  },
  fallbackH2: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.secondary,
    marginTop: 8,
    marginBottom: 4,
  },
  fallbackH3: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 6,
    marginBottom: 2,
  },
  fallbackParagraph: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.text,
    marginBottom: 3,
  },
  fallbackCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 2,
  },
  fallbackCheckSquare: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
  },
  fallbackCheckSquareDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  fallbackCheckText: {
    fontSize: 13,
    color: Colors.text,
    flex: 1,
  },
  fallbackCheckTextDone: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
  },
  fallbackTableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  fallbackTableHeaderRow: {
    backgroundColor: Colors.surfaceSubtle,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  fallbackTableCell: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  fallbackTableCellText: {
    fontSize: 12,
    color: Colors.text,
  },
  fallbackTableHeaderText: {
    fontWeight: '700',
    color: Colors.secondary,
  },
  fallbackCallout: {
    backgroundColor: Colors.primaryLight,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
    padding: Spacing.xs + 2,
    marginVertical: 4,
    borderRadius: 4,
  },
  fallbackCalloutText: {
    fontSize: 12,
    color: Colors.primaryHover,
    fontWeight: '600',
  },
});
