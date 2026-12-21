# ObraFlow Mobile · Design System

**Register:** Product (Operate Mode, trabajo de obra en campo).

**Fuente de verdad de tokens:** `src/theme/tokens.ts` (`Colors`, `Spacing`, `Radii`, `Typography`, `Shadows`) y `src/features/catalog/components/hub/hub-theme.ts` (`Hub`). Este proyecto React Native no usa CSS ni Tailwind: los tokens son objetos TypeScript que los componentes importan directamente.

## Color system

| Token | Valor | Rol |
|---|---|---|
| `Colors.primary` | `#F97316` | Acento de marca (uso gráfico e íconos sobre claro) |
| `Colors.primaryHover` | `#EA580C` | Hover / énfasis del acento |
| `Colors.primaryLight` | `#FFF7ED` | Fondo de selección suave |
| `Colors.primarySubtle` | `#FFEDD5` | Fondo de selección fuerte |
| `Colors.secondary` | `#0F172A` | Títulos y estructura |
| `Colors.secondaryLight` | `#1E293B` | Superficie oscura secundaria |
| `Colors.background` | `#F8FAFC` | Fondo de pantalla |
| `Colors.surface` | `#FFFFFF` | Superficie de hoja / modal / tarjeta |
| `Colors.surfaceSubtle` | `#F1F5F9` | Superficie de apoyo, bloques de ajuste |
| `Colors.border` | `#E2E8F0` | Bordes y divisores |
| `Colors.borderMedium` | `#CBD5E1` | Bordes de control |
| `Colors.text` | `#0F172A` | Texto principal |
| `Colors.textSecondary` | `#475569` | Texto secundario y helpers |
| `Colors.textMuted` | `#64748B` | Placeholders y metadatos |
| `Colors.textLight` | `#94A3B8` | Texto deshabilitado / menor |
| `Colors.textInverse` | `#FFFFFF` | Texto sobre color |
| `Colors.info` / `infoHover` / `infoLight` | `#2563EB` / `#1D4ED8` / `#EFF6FF` | Informativo / campo |
| `Colors.success` / `successDark` / `successLight` | `#10B981` / `#047857` / `#ECFDF5` | Éxito / presupuesto aprobado |
| `Colors.warning` / `warningDark` / `warningLight` | `#F59E0B` / `#B45309` / `#FEF3C7` | Advertencia |
| `Colors.danger` / `dangerDark` / `dangerLight` | `#EF4444` / `#DC2626` / `#FEE2E2` | Error / destructivo |
| `Colors.accentPurple` | `#7C3AED` | Categoría subcontrato |
| `Colors.infoSky` | `#0284C7` | Apoyo informativo |
| `Colors.backdrop` | `rgba(15, 23, 42, 0.65)` | Fondo de modal |

### Tokens de catálogo y acción (`Hub`)

| Token | Valor | Rol |
|---|---|---|
| `Hub.clay` | `#C2410C` | Acción principal y énfasis AA sobre blanco (5.18:1) |
| `Hub.clayTint` | `#FFEDD5` | Fondo de selección / acabado |
| `Hub.clayText` | `#9A3412` | Texto sobre `clayTint` (6.38:1) |
| `Hub.ink` | `#0F172A` | Tinta de la página de catálogo |
| `Hub.inkText` | `#E2E8F0` | Texto sobre tinta |
| `Hub.insumoBg` | `#DBEAFE` | Fondo de tipo Insumo |
| `Hub.insumoText` | `#1E40AF` | Texto de tipo Insumo (7.15:1) |
| `Hub.stockBg` / `stockText` | `#DCFCE7` / `#166534` | Disponibilidad en stock |
| `Hub.lowBg` / `lowText` | `#FEF3C7` / `#92400E` | Disponibilidad baja |
| `Hub.outBg` / `outText` | `#FEE2E2` / `#991B1B` | Agotado / error sobre fondo claro (6.80:1) |
| `Hub.best` | `#15803D` | Mejor precio |

**Estrategia claro/oscuro:** una sola superficie clara de alto contraste solar; los overlays usan `Colors.backdrop`. No hay tema oscuro de producto.

## Typography

**Familias:** sans del sistema (la app no carga fuentes externas); `monospace` para códigos y referencias. Sin fuentes por CDN.

| Token | Size / Line height | Weight | Uso |
|---|---|---|---|
| `Typography.display` | 26 / 32, tracking -0.5 | 800 | Cabeceras de impacto |
| `Typography.headline` | 20 / 26, tracking -0.4 | 700 | Título de pantalla / modal |
| `Typography.title` | 16 / 22, tracking -0.2 | 700 | Subtítulos y totales |
| `Typography.body` | 14 / 20 | 400 | Cuerpo |
| `Typography.bodyBold` | 14 / 20 | 600 | Énfasis y controles |
| `Typography.caption` | 12 / 16 | 500 | Labels, helpers, metadatos |
| `Typography.mono` | 13 / 18 | 600 | Códigos y referencias |

Escala derivada: 12 → 14 → 16 → 20 → 26 (saltos ≥ 1.3 en jerarquía principal).

## Spacing

Unidad base: 4 px.

| Token | px |
|---|---|
| `Spacing.xs` | 4 |
| `Spacing.sm` | 8 |
| `Spacing.md` | 12 |
| `Spacing.lg` | 16 |
| `Spacing.xl` | 24 |
| `Spacing.xxl` | 32 |

**Área táctil mínima:** 48 × 48 dp en todos los controles interactivos (Operate Mode).

## Component tokens

| Token | Valor | Uso |
|---|---|---|
| `Radii.xs` / `sm` / `md` / `lg` / `xl` / `xxl` | 4 / 6 / 8 / 10 / 14 / 20 | Esquinas por rol; inputs, botones y cajas de opciones usan `md` (8) |
| `Radii.full` | 9999 | Solo contadores / etiquetas redondas |

`Radii.full` no es el radio global: cada rol elige su radio.

| Sombra | Uso |
|---|---|
| `Shadows.card` | Elevación leve de tarjetas |
| `Shadows.modal` | Hojas modales y paneles anclados |
| `Shadows.fab` | Botón flotante |

**Foco:** en `Input` y búsquedas el borde pasa a `Hub.clay` (`#C2410C`) de 1.5 px; los botones usan `TouchableOpacity` nativo con feedback de opacidad.

### Tabla de documento (`ProposalScopeTable`)

- Cabecera de tabla: `Colors.secondary` `#0F172A` con texto `Colors.textInverse` (`17.85:1`).
- Filas de partida: `Colors.surface` y alternancia `Colors.background`, divisor `Colors.border`.
- Sección: fondo `Colors.surfaceSubtle`, índice y subtotal en `Hub.clayText` (`6.67:1`).
- Responsive: a partir de 720 px columnas `Descripción · Cantidad · Valor unitario · Total`; en pantallas estrechas `Descripción · Total` con detalle `cantidad × valor unitario` en la línea secundaria.
- Datos: siempre precio de venta al cliente (`calcLine().unitSalePrice`), sin costo interno ni margen (RN-001).

## Button system

| Variante | Fondo | Texto | Borde |
|---|---|---|---|
| Primaria (modal de ítem) | `Hub.clay` #C2410C | `Colors.textInverse` #FFFFFF | — |
| Primaria global (`Button`) | `Colors.primary` #F97316 | `Colors.textInverse` | — |
| Secundaria / outline | `Colors.surface` | `Colors.textSecondary` | `Colors.border` |
| Peligro | `Colors.danger` | `Colors.textInverse` | — |
| Deshabilitada | `Colors.surfaceSubtle` | `Colors.textSecondary` | `Colors.border` |

Alturas: `sm` 40, `md` 48, `lg` 54; CTA del modal 52. Radio `Radii.md` (8).

## Motion

- Entrada de modal: `Modal` de React Native con `animationType="slide"` (hoja inferior).
- Paneles de selección anclados: apertura instantánea (`animationType="none"`).
- Sin rebotes ni elasticidad; se respeta la reducción de movimiento del sistema operativo.

## Anti-referencias

- Sin gradientes morado/azul, glassmorphism, neón ni sombras teatrales.
- Sin emojis en UI; solo `Ionicons`.
- Sin tarjetas anidadas: las secciones dentro del modal se separan con divisores y bloques tonales.
- Sin `alert()`, `confirm()` ni `prompt()` del navegador.
- Sin listas desplegables con `position: absolute` en el flujo del formulario; los paneles van en `Modal` anclado con `measureInWindow`.

## Not yet tokenized

- Borde de banner de error `#FCA5A5` (literal heredado de `CreateProjectFromLeadModal`).
- Sombras específicas de plataforma (`shadowColor`/`elevation`) fuera de `Shadows`.
