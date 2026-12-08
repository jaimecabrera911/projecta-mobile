// src/components/ui/ActionTooltip.tsx
// Tooltip web ligero y accesible para botones de icono sin anidar elementos interactivos.
import React, { useState } from 'react';
import { Platform } from 'react-native';

export interface ActionTooltipProps {
  label: string;
  align?: 'center' | 'right';
  children: React.ReactNode;
}

export function ActionTooltip({
  label,
  align = 'center',
  children,
}: ActionTooltipProps) {
  const [hovered, setHovered] = useState(false);

  if (Platform.OS !== 'web' || !label) {
    return <>{children}</>;
  }

  const bubblePosition: React.CSSProperties =
    align === 'right'
      ? { right: 0 }
      : { left: '50%', transform: 'translateX(-50%)' };

  return React.createElement(
    'span',
    {
      title: label,
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      style: {
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
      } satisfies React.CSSProperties,
    },
    children,
    hovered
      ? React.createElement(
          'span',
          {
            role: 'tooltip',
            style: {
              position: 'absolute',
              bottom: 'calc(100% + 6px)',
              ...bubblePosition,
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 600,
              lineHeight: '14px',
              padding: '4px 8px',
              borderRadius: 6,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              zIndex: 999,
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.22)',
            } satisfies React.CSSProperties,
          },
          label
        )
      : null
  );
}
