import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing, Typography } from '@/theme/tokens';
import { parseRichHtml, type RichNode } from '../rich-html';

const BLOCKS = new Set(['p', 'ul', 'ol']);

function Inline({ nodes }: { nodes: RichNode[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        if (typeof n === 'string') return n;
        const kids = <Inline nodes={n.children} />;
        switch (n.tag) {
          case 'br':
            return '\n';
          case 'strong':
          case 'b':
            return <Text key={i} style={styles.bold}>{kids}</Text>;
          case 'em':
          case 'i':
            return <Text key={i} style={styles.italic}>{kids}</Text>;
          case 'u':
            return <Text key={i} style={styles.underline}>{kids}</Text>;
          case 'a':
            return n.href ? (
              <Text key={i} style={styles.link} accessibilityRole="link" onPress={() => void Linking.openURL(n.href as string)}>{kids}</Text>
            ) : (
              <Text key={i}>{kids}</Text>
            );
          default:
            return <Text key={i}>{kids}</Text>;
        }
      })}
    </>
  );
}

function Block({ node, keyId }: { node: Exclude<RichNode, string>; keyId: string }) {
  if (node.tag === 'p') {
    return <Text style={styles.p} testID={`${keyId}-p`}><Inline nodes={node.children} /></Text>;
  }
  const items = node.children.filter((c): c is Exclude<RichNode, string> => typeof c !== 'string' && c.tag === 'li');
  return (
    <View style={styles.list} testID={`${keyId}-list`}>
      {items.map((li, i) => (
        <View key={i} style={styles.li}>
          <Text style={styles.bullet}>{node.tag === 'ol' ? `${i + 1}.` : '•'}</Text>
          <Text style={styles.liText}><Inline nodes={li.children} /></Text>
        </View>
      ))}
    </View>
  );
}

/** Muestra el HTML saneado de un comentario como nodos nativos (sin WebView ni inyección de HTML). */
export function RichTextView({ html, testID }: { html: string; testID: string }) {
  const nodes = React.useMemo(() => parseRichHtml(html), [html]);
  const out: React.ReactNode[] = [];
  let run: RichNode[] = [];
  const flush = () => {
    if (run.length) out.push(<Text key={`r${out.length}`} style={styles.p}><Inline nodes={run} /></Text>);
    run = [];
  };
  nodes.forEach((n, i) => {
    if (typeof n !== 'string' && BLOCKS.has(n.tag)) {
      flush();
      out.push(<Block key={`b${i}`} node={n} keyId={`${testID}-${i}`} />);
    } else run.push(n);
  });
  flush();
  return <View testID={testID} style={styles.root}>{out}</View>;
}

const styles = StyleSheet.create({
  root: { gap: Spacing.xs },
  p: { ...Typography.body, color: Colors.text },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  link: { color: Colors.primaryHover, textDecorationLine: 'underline' },
  list: { gap: 2 },
  li: { flexDirection: 'row', gap: Spacing.xs },
  bullet: { ...Typography.body, color: Colors.textSecondary, minWidth: 16 },
  liText: { ...Typography.body, color: Colors.text, flex: 1 },
});
