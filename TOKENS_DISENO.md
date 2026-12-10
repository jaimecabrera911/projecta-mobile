# Tokens de diseño de ObraFlow

Inventario de los valores encontrados en la aplicación móvil. La fuente de los tokens centrales es [`src/theme/tokens.ts`](src/theme/tokens.ts); su integración de temas está en [`tamagui.config.ts`](tamagui.config.ts). Los valores numéricos corresponden a unidades de estilo de la plataforma.

## Colores

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#F97316` | Acento y acciones principales |
| `primaryHover` | `#EA580C` | Variante de interacción primaria |
| `primaryLight` | `#FFF7ED` | Fondo primario claro |
| `primarySubtle` | `#FFEDD5` | Fondo primario sutil |
| `secondary` | `#0F172A` | Estructura y acciones secundarias |
| `secondaryLight` | `#1E293B` | Variante secundaria |
| `info` | `#2563EB` | Información |
| `infoHover` | `#1D4ED8` | Variante de interacción informativa |
| `infoLight` | `#EFF6FF` | Fondo informativo |
| `infoSky` | `#0284C7` | Acento azul adicional |
| `success` | `#10B981` | Éxito |
| `successLight` | `#ECFDF5` | Fondo de éxito |
| `successDark` | `#047857` | Éxito oscuro |
| `successDeep` | `#065F46` | Éxito profundo |
| `successMuted` | `#059669` | Éxito atenuado |
| `successBright` | `#34D399` | Éxito brillante |
| `warning` | `#F59E0B` | Advertencia |
| `warningLight` | `#FEF3C7` | Fondo de advertencia |
| `warningDark` | `#B45309` | Advertencia oscura |
| `warningMuted` | `#D97706` | Advertencia atenuada |
| `danger` | `#EF4444` | Error y acciones destructivas |
| `dangerLight` | `#FEE2E2` | Fondo de error |
| `dangerDark` | `#DC2626` | Error oscuro |
| `accentPurple` | `#7C3AED` | Acento púrpura |
| `background` | `#F8FAFC` | Fondo principal |
| `surface` | `#FFFFFF` | Superficie |
| `surfaceSubtle` | `#F1F5F9` | Superficie sutil |
| `border` | `#E2E8F0` | Borde estándar |
| `borderMedium` | `#CBD5E1` | Borde de mayor intensidad |
| `text` | `#0F172A` | Texto principal |
| `textSecondary` | `#475569` | Texto secundario |
| `textMuted` | `#64748B` | Texto atenuado |
| `textLight` | `#94A3B8` | Texto claro |
| `textInverse` | `#FFFFFF` | Texto sobre fondos oscuros |
| `backdrop` | `rgba(15, 23, 42, 0.65)` | Capa de fondo para superposiciones |

## Tipografía implementada

| Token | Tamaño | Peso | Interlineado | Espaciado entre letras |
|---|---:|---:|---:|---:|
| `display` | 26 | 800 | 32 | -0.5 |
| `headline` | 20 | 700 | 26 | -0.4 |
| `title` | 16 | 700 | 22 | -0.2 |
| `body` | 14 | 400 | 20 | No definido |
| `bodyBold` | 14 | 600 | 20 | No definido |
| `caption` | 12 | 500 | 16 | No definido |
| `mono` | 13 | 600 | 18 | No definido |

Las familias por plataforma se declaran en [`src/constants/theme.ts`](src/constants/theme.ts): en iOS se usan familias de sistema; en web, las variables de [`src/global.css`](src/global.css) incluyen `Spline Sans`, `Inter` y alternativas de sistema para texto, además de pilas serif, redondeada y monoespaciada. Su declaración no garantiza que cada fuente esté instalada o cargada.

**Diferencia pendiente:** [`DESIGN.md`](DESIGN.md) documenta `display` 28/34, `headline` 22/28 y `title` 18/24 con espaciado -0.3; los valores de la tabla anterior son los definidos en el código. No se ha cambiado ninguno para resolver esa discrepancia.

## Espaciado

| Token | Valor |
|---|---:|
| `xs` | 4 |
| `sm` | 8 |
| `md` | 12 |
| `lg` | 16 |
| `xl` | 24 |
| `xxl` | 32 |

Existe una escala paralela en `src/constants/theme.ts`: `half=2`, `one=4`, `two=8`, `three=16`, `four=24`, `five=32` y `six=64`.

## Radios

| Token | Valor |
|---|---:|
| `xs` | 4 |
| `sm` | 6 |
| `md` | 8 |
| `lg` | 10 |
| `xl` | 14 |
| `xxl` | 20 |
| `full` | 9999 |

## Sombras

| Token | Color | Desplazamiento x/y | Opacidad | Radio | Elevación |
|---|---|---|---:|---:|---:|
| `card` | `#0F172A` | 0 / 2 | 0.06 | 6 | 2 |
| `modal` | `#0F172A` | 0 / 8 | 0.15 | 18 | 8 |
| `fab` | `#F97316` | 0 / 4 | 0.35 | 10 | 6 |

## Temas

Valores explícitos del tema en `tamagui.config.ts`:

| Propiedad | Claro | Oscuro |
|---|---|---|
| `background` | `#F8FAFC` | `#0F172A` |
| `color` | `#0F172A` | `#F8FAFC` |
| `borderColor` | `#E2E8F0` | `#1E293B` |
| `surface` | `#FFFFFF` | `#1E293B` |
| `primaryLight` | `#FFF7ED` | `#431407` |
| `secondary` | `#0F172A` | `#1E293B` |
| `secondaryLight` | `#1E293B` | `#334155` |
| `successLight` | `#ECFDF5` | `#064E3B` |

`primary`, `primaryHover`, `success`, `info`, `warning` y `danger` mantienen los valores centrales en ambos temas. El proveedor raíz está configurado con tema claro por defecto en `src/app/_layout.tsx`; existen además estilos y un hook de tema separados en `src/constants/theme.ts` y `src/hooks/use-theme.ts`. Esto no demuestra que todas las pantallas soporten tema oscuro.

## Componentes y estados observados

- **Botón** (`src/components/ui/Button.tsx`): radio `md` (8); variantes primaria, secundaria, contorno, transparente, peligro y éxito. Alturas mínimas: pequeño 40, mediano 48, grande 54. Estado deshabilitado: opacidad 0.5; carga: indicador de actividad.
- **Campo** (`src/components/ui/Input.tsx`): superficie blanca, borde 1.5, radio 8 y altura mínima 48. El foco usa `primary`; el error, `danger`.
- **Tarjeta** (`src/components/ui/Card.tsx`): superficie blanca, radio 10, espaciado 12 y sombra `card` opcional.
- **Insignia** (`src/components/ui/Badge.tsx`): radio `full` y variantes semánticas primaria, secundaria, éxito, advertencia, peligro y neutral.

## Ergonomía y adaptación

Según `AGENTS.md` y `PRODUCT.md`, el diseño para campo busca controles táctiles de al menos 48 × 48 dp, acciones frecuentes en la mitad inferior y contraste mínimo WCAG AA de 4.5:1 para texto normal y 3:1 para texto grande. Estas son reglas del proyecto, no una certificación de cumplimiento. El botón pequeño tiene una altura mínima declarada de 40, por lo que requiere comprobar su área táctil efectiva.

El layout raíz muestra barra lateral a partir de 768 de ancho y navegación de menú por debajo de ese valor (`src/app/_layout.tsx`).

## Alcance

Este documento describe valores y usos encontrados en código y documentación; no modifica el diseño ni verifica visualmente todas las pantallas, el contraste, los estados interactivos o el tema oscuro.
