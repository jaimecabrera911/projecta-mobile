# Auditoría UX/UI — ObraFlow Mobile

**Fecha:** 2026-12-09
**Alcance:** evaluación desde código fuente (sin capturas ni ejecución de la app)
**Marco:** skill `impeccable`, modo **Operate** (ergonomía de campo), PRODUCT.md y DESIGN.md
**Plataforma:** adaptativa (iOS, Android y Web)

---

## Veredicto

**La base visual es sólida; la experiencia de campo todavía no está a la altura de la promesa.**
Hay un sistema de diseño real (tokens, componentes, paleta e iconografía consistentes), pero las
pantallas priorizan densidad de dashboard sobre ergonomía de obra.

**Puntaje de usabilidad: 21/40 — aceptable bajo**, con dos fallas de confianza que son P0.

---

## Salud de usabilidad (Nielsen)

| # | Heurística | Nota | Hallazgo |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | Hay loaders, toasts y badges; pero el rol activo se muestra como si fuera un permiso real y no lo es. |
| 2 | Lenguaje del mundo real | 2 | Excelente dominio (capítulo, partida, obra), pero se filtran "RBAC", "tenant", "Job Costing", "validado criptográficamente". |
| 3 | Control y libertad | 2 | Modales con cierre y back; pero cambiar rol no tiene fricción, no hay undo y la firma no se puede corregir trazo a trazo. |
| 4 | Consistencia y estándares | 2 | Tokens consistentes, pero conviven `Alert.alert`, bottom sheets, Tamagui y `StyleSheet`, y targets de 30/38/40/48. |
| 5 | Prevención de errores | 2 | RN-003 bien resuelto; pero el rol se cambia sin confirmación, fechas de cronograma hardcodeadas y el cliente puede registrar abonos. |
| 6 | Reconocer antes que recordar | 3 | Acciones visibles y etiquetadas; el tablero de 7 etapas y 8 filtros obliga a escanear demasiado. |
| 7 | Flexibilidad y eficiencia | 2 | FAB y acciones rápidas bien; no hay acciones masivas ni atajos y el drag & drop móvil es incómodo. |
| 8 | Diseño estético y minimalista | 2 | Limpio en tokens, pero el CRM compite consigo mismo: 3 métricas + 8 chips + 7 columnas + FAB + bandeja. |
| 9 | Recuperación de errores | 2 | Hay banners inline y reintento en CRM; en flujos críticos se usa `Alert` y se pierde contexto. |
| 10 | Ayuda y documentación | 1 | No hay onboarding contextual ni ayuda in-app; el conocimiento vive en `.specs`. |
| **Total** | | **21/40** | **Aceptable: mejoras significativas antes de campo real** |

---

## Especificidad de diseño

Está **anclado al dominio por el contenido, no por la forma**: los textos son de obra, pero la
composición es la de cualquier SaaS de operaciones (slate + naranja, cards redondeadas, KPIs). Un
competidor de logística podría reutilizar el 80% del shell.

**Oportunidad:** numeración de capítulos, jerarquía de mediciones, tipografía tabular para cantidades
y motivos de plano/obra en lugar de cards genéricas.

---

## Lo que está bien

- **Sistema de diseño consistente:** `Button` (48/54), `Input` (48), `FAB` (56) y `Toast` flotante
  con safe area. La base Operate está ahí.
- **Paleta y semántica de color correctas:** naranja para acción, verde para aprobado, ámbar para
  advertencia, rojo para peligro.
- **Copy de dominio excelente:** "Imputar gasto a obra", "Línea base contractual",
  "Visible cliente / Uso interno". Eso genera confianza.
- **Buenos estados en CRM:** carga, error con reintento y vacío con siguiente paso.
- **Confirmación de acciones destructivas** en prospectos con modal propio, no con `Alert`.

---

## Problemas prioritarios

### [P0] La firma no se siente ni se comporta como una firma

Tocar el recuadro activa "Firma Registrada" y el texto "Trazo táctil validado criptográficamente",
sin trazo, sin nombre visible en el recuadro y con un base64 de relleno. En el momento de mayor
riesgo del producto, la UI promete algo que no ocurre.

**Fix:** canvas real con trazo, previsualización, nombre/documento/fecha dentro del sello,
confirmación explícita y copy honesto.

### [P0] El selector de rol es una trampa de permisos disfrazada de perfil

"Perfil Operativo (RBAC)" mezcla sesión, empresa, rol y cerrar sesión en una sola hoja. Cualquiera
cambia de Residente a Administrador en dos toques, con un target de 38 px. Rompe el modelo mental y
la promesa de RN-001.

**Fix:** separar "Cuenta/Empresa" de "Rol de operación"; el rol debe ser de solo lectura derivado
del servidor y, si se conserva el cambio, exigir PIN del dueño.

### [P1] El CRM es un dashboard de escritorio comprimido en un teléfono

Métricas + herramientas + 8 chips + 7 columnas Kanban + FAB + bandeja de movimiento. El Kanban
horizontal muestra una columna a la vez y el drag & drop compite con el scroll horizontal; en obra,
con una mano, no es descubrible.

**Fix:** en teléfono, abrir en lista; máximo 4 filtros visibles con "Más"; sustituir drag & drop por
un selector de etapa; mover métricas a una sola fila colapsable.

### [P1] Operate Mode se queda corto en tipografía y targets

Hay chips de 40, botón de cuenta de 38, toggles de vista de ~30, limpiar búsqueda de 34 y labels de
9–10 px en mayúsculas con `#64748B`. Bajo sol y con guantes, eso no se lee ni se acierta.

**Fix:** piso real de 48×48, caption mínimo 12–13 px, numerales más grandes y contraste más agresivo
en campo.

### [P1] Safe areas y teclado no están resueltos de forma sistémica

No hay `SafeAreaProvider` en el árbol raíz, `AppHeader` usa el `SafeAreaView` deprecado de React
Native y varias pantallas compensan el notch con `paddingTop` fijo. Además, los formularios modales
de gasto y orden de cambio no usan `KeyboardAvoidingView`.

**Fix:** provider en `_layout`, `SafeAreaView` de `safe-area-context` y teclado resuelto en todo
formulario.

### [P1] `Alert.alert` rompe la experiencia y el estándar

Propuestas, portal, bitácora y permisos de cámara usan alertas nativas. En web se sienten fuera de
lugar y en móvil bloquean el flujo.

**Fix:** toast para confirmaciones, banner inline para errores y bottom sheet para decisiones.

---

## Personas

- **Casey (residente, una mano, sol, guantes):** acierta el FAB, pero falla en chips de 40 px,
  labels de 9 px y en el guardado tapado por el teclado. Puede cambiar de rol sin querer y ver
  márgenes.
- **Alex (dueño):** el pipeline le sirve, pero no tiene acciones masivas, atajos ni un flujo de
  firma confiable.
- **Sam (accesibilidad):** muchos `TouchableOpacity` no tienen `accessibilityLabel` (toggle de
  privacidad, toggles de vista, opciones de rol), el label del `Input` no está asociado al campo y
  el texto de 9 px no escala bien.

---

## Observaciones menores

- El badge "Enlace Seguro" del portal promete seguridad que el flujo no tiene.
- Cronograma y bitácora no tienen estados vacíos tan cuidados como CRM.
- Conviven Tamagui y `StyleSheet` sin una regla clara.
- Fechas iniciales del cronograma hardcodeadas (`2026-11-25`).
- La estética es correcta pero genérica; falta carácter de obra.

---

## Plan recomendado

1. `$impeccable clarify` — copy honesto y separación rol/cuenta.
2. `$impeccable adapt` — safe areas, teclado y layout móvil/tablet.
3. `$impeccable audit` — targets, contraste, labels y escalado.
4. `$impeccable layout` — reducir densidad del CRM y jerarquía del editor de presupuestos.
5. `$impeccable harden` — reemplazar `Alert`, estados vacíos y recuperación.
6. `$impeccable polish` — cierre visual.

**Prioridad inmediata:** firma y selector de rol, que son los dos que más daño hacen a la confianza.

---

## Evidencia revisada

- `src/app/(tabs)/index.tsx` — CRM, Kanban, métricas, chips y FAB.
- `src/app/(tabs)/_layout.tsx` — navegación inferior y visibilidad de Admin.
- `src/components/AppHeader.tsx` — cuenta, tenants, selector RBAC y logout.
- `src/app/proposals/[id].tsx` — propuesta y firma simulada.
- `src/app/portal/[id].tsx` — portal del cliente.
- `src/app/expenses/new.tsx` — captura de gasto y foto.
- `src/app/(tabs)/daily-logs.tsx` — bitácora y privacidad.
- `src/app/(tabs)/schedule.tsx` — cronograma.
- `src/app/(tabs)/costing.tsx` — Job Costing y estados de error.
- `src/components/ui/Button.tsx`, `Input.tsx`, `SelectChip.tsx`, `Toast.tsx`.
- `src/theme/tokens.ts`, `src/app/_layout.tsx`, `PRODUCT.md`, `DESIGN.md`.
