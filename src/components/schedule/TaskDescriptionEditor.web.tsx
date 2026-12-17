import React, { useEffect, useRef, useState } from 'react';
import { buildDescriptionHtml, parseDescriptionMessage } from './task-description-html';
import type { TaskDescriptionEditorProps } from './task-description-editor-types';

export function TaskDescriptionEditor({ initialHtml, readOnly, onChange, testID, height }: TaskDescriptionEditorProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [srcDoc] = useState(() => buildDescriptionHtml(initialHtml, readOnly));

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow || event.origin !== 'null') return;
      const message = parseDescriptionMessage(JSON.stringify(event.data));
      if (message?.type === 'change') onChange(message.html);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onChange]);

  return (
    <iframe
      ref={ref}
      title="Descripción de la tarea"
      data-testid={testID}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      style={{ display: 'block', height: height ?? 240, width: '100%', border: '1.5px solid #E2E8F0', borderRadius: 12, background: '#FFFFFF' }}
    />
  );
}
