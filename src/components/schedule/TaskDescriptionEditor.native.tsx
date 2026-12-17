import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors, Radii } from '@/theme/tokens';
import { buildDescriptionHtml, parseDescriptionMessage } from './task-description-html';
import type { TaskDescriptionEditorProps } from './task-description-editor-types';

// El HTML inicial se fija al montar: el padre debe usar `key` por tarea para remontar al cambiar de tarea.
export function TaskDescriptionEditor({ initialHtml, readOnly, onChange, testID, height }: TaskDescriptionEditorProps) {
  const [html] = useState(() => buildDescriptionHtml(initialHtml, readOnly));
  return (
    <View style={[styles.container, height ? { height } : null]}>
      <WebView
        testID={testID}
        source={{ html }}
        originWhitelist={['about:blank', 'data:*']}
        javaScriptEnabled
        domStorageEnabled={false}
        allowFileAccess={false}
        allowUniversalAccessFromFileURLs={false}
        allowFileAccessFromFileURLs={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        onMessage={(event) => {
          const message = parseDescriptionMessage(event.nativeEvent.data);
          if (message?.type === 'change') onChange(message.html);
        }}
        onShouldStartLoadWithRequest={(request) => request.url === 'about:blank' || request.url.startsWith('data:')}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: 200, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radii.lg, overflow: 'hidden', backgroundColor: Colors.surface },
  webview: { flex: 1, minHeight: 200, backgroundColor: Colors.surface },
});
