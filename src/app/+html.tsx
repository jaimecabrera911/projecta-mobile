// src/app/+html.tsx
import { ScrollViewStyleReset } from 'expo-router/html';
import React, { type PropsWithChildren } from 'react';
import tamaguiConfig from '@/theme/tamagui';

/**
 * Plantilla HTML raíz para Expo Router Web.
 * Se ejecuta únicamente en entornos web y de servidor (SSR / SSG).
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: tamaguiConfig.getCSS() }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              /* Desactivar borde/outline negro del navegador al enfocar inputs */
              input, textarea, select, [contenteditable="true"] {
                outline: none !important;
                outline-style: none !important;
                -webkit-tap-highlight-color: transparent;
              }
              input:focus, textarea:focus, select:focus, [contenteditable="true"]:focus {
                outline: none !important;
                outline-style: none !important;
                box-shadow: none !important;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

