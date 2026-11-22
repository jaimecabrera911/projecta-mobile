# Guía de Agentes y Arquitectura de Trabajo (AGENTS.md)
## ObraFlow Mobile — Plataforma de Gestión de Obras y Presupuestos (Expo SDK 58)

Esta es una aplicación móvil nativa y multiplataforma construida con **Expo SDK 58**, **React Native 0.88**, **React 19** y **Expo Router**. Priorizar patrones mobile-first, rendimiento, ergonomía táctil en obra (*Operate Mode*) y compatibilidad nativa cruzada (iOS, Android y Web).

---

## 1. Equipo de Agentes Especializados (.agents)

El proyecto cuenta con un equipo de subagentes especializados organizados bajo el directorio [`.agents/`](.agents/README.md):

- **[developer-agent](.agents/developer-agent.md):** Desarrollador Senior en Expo/React Native, TypeScript, Expo Router, Zustand + AsyncStorage y APIs nativas de hardware (`expo-image-picker`, `expo-image-manipulator`, `expo-print`, `expo-sharing`).
- **[qa-tester-agent](.agents/qa-tester-agent.md):** Ingeniero de Calidad y Pruebas que audita sistemáticamente los criterios de aceptación Gherkin ([`.specs/`](.specs/README.md)), edge cases, compresión de multimedia ($<800\text{ KB}$), enmascaramiento RBAC y trazabilidad con `testID`.
- **[ux-ui-reviewer-agent](.agents/ux-ui-reviewer-agent.md):** Auditor de Diseño y Ergonomía de Obra, responsable de velar por el cumplimiento de la directiva *Operate Mode* (áreas táctiles $\ge 48\times 48\text{ dp}$), contraste solar y los estándares de la skill `impeccable`.

Para coordinar desarrollos, se sigue el ciclo de **Implementación (Developer) → Validación Funcional (QA) → Auditoría Visual & Ergonómica (UX/UI)**.

---

## 2. Directiva Obligatoria de Diseño: Skill `impeccable`

Todo el diseño y construcción de interfaces en ObraFlow se rige de manera obligatoria bajo la skill **`impeccable`**, la verdad de producto de [`PRODUCT.md`](PRODUCT.md) y los tokens de [`DESIGN.md`](DESIGN.md):

1. **Operate Mode (Ergonomía de Campo Móvil):**
   - Los usuarios principales interactúan desde obras con luz solar directa, polvo o manos enguantadas.
   - **Áreas táctiles mínimas:** $48 \times 48\text{ dp}$ en cualquier botón, tarjeta interactiva o control táctil.
   - **Zona del pulgar (Thumb Zone):** Elementos de acción frecuente (FAB, botón de cámara, acciones principales, selector de rol) ubicados en la mitad inferior de la pantalla.
   - **Alto contraste solar:** Contraste mínimo WCAG AA (4.5:1 en texto normal, 3:1 en títulos grandes).

2. **Cero Dependencias CDN Externas:**
   - Todo el estilo se gestiona mediante `StyleSheet.create` y los tokens centralizados en `src/theme/tokens.ts`.
   - Prohibido depender de scripts, hojas de estilo o fuentes externas cargadas vía CDN en tiempo de ejecución.

3. **Tokens de Diseño de Marca:**
   - **Fondo / Estructura:** Slate 900 (`#0F172A`), Slate 800 (`#1E293B`), Slate 50 (`#F8FAFC`).
   - **Acento / Seguridad:** Naranja Seguridad (`#F97316`, `#EA580C`).
   - **Éxito / Presupuesto Aprobado:** Verde Esmeralda (`#10B981`, `#047857`).
   - **Informativo / Campo:** Azul Residente (`#2563EB`, `#1D4ED8`).

4. **Interacciones Nativas Prohibidas:**
   - Nunca usar `alert()`, `confirm()` o `prompt()` nativos del navegador web. Toda interacción debe resolverse mediante modales personalizados tipo Bottom-Sheet, diálogos con soporte de safe area o notificaciones toast.

---

## 3. Arquitectura Basada en Componentes e Identificación

### 1. Arquitectura basada en componentes
- Todo elemento de interfaz, funcionalidad, sección, vista o módulo **DEBE** estar implementado mediante componentes.
- Evitar archivos monolíticos, componentes gigantescos y código duplicado.
- Construir interfaces complejas mediante la composición de componentes pequeños y reutilizables en `src/components/ui/`.
- Mantener una arquitectura modular, escalable y desacoplada.

### 2. Identificación única de componentes (testID / ID)
- **TODOS** los componentes y elementos interactivos **DEBEN** tener un `testID` o `id` único, descriptivo y estable.
- Los identificadores deben permitir reconocer, localizar, rastrear, probar y mantener cada componente.
- No generar identificadores aleatorios en cada renderizado.
- Conservar los mismos identificadores durante refactorizaciones, siempre que la identidad del componente no cambie.

### 3. Responsabilidad y reutilización
- Cada componente **DEBE** tener una única responsabilidad claramente definida.
- Si un componente realiza varias tareas independientes, dividirlo en componentes más pequeños.
- Antes de crear un componente nuevo, verificar si existe uno en `src/components/ui/` que pueda reutilizarse o extenderse.
- Mantener los componentes independientes y reutilizables siempre que sea posible.

---

## 4. Reglas Críticas de Negocio e Invariantes (RN-001 a RN-007)

- **RN-001 (Aislamiento de Margen y Costo):** El residente de obra nunca tiene acceso visual ni por estado a los costos unitarios internos ni a los porcentajes de margen o precios de venta de la obra.
- **RN-002 (Blindaje de Órdenes de Cambio):** Toda actividad o compra que exceda las cantidades o alcance del presupuesto original debe tramitarse como Orden de Cambio (`change_order`) y firmarse antes de ejecutarse.
- **RN-003 (Soporte Fotográfico Obligatorio de Gasto):** No se permite registrar una compra o egreso de caja menor sin adjuntar la fotografía del comprobante o factura.
- **RN-004 (Inmutabilidad de Presupuesto Aprobado):** Una vez que una propuesta comercial es firmada por el cliente, su presupuesto base pasa a estado congelado (`frozen` / `approved`). Modificaciones posteriores requieren Orden de Cambio.
- **RN-006 (Compresión Forzada de Multimedia en Cliente):** Toda imagen capturada en móvil debe comprimirse a un peso máximo de 800 KB antes de persistirse o enviarse.
- **RN-007 (Segregación de Fotos de Bitácora):** Solo las fotografías y notas expresamente marcadas con `visible_to_client = true` son proyectadas en el portal público del cliente.

---

## 5. Reglas Técnicas de Expo SDK 58

### Expo ha cambiado — No confíes en datos de entrenamiento desactualizados
Expo publica cambios disruptivos en cada versión del SDK. Antes de escribir código que interactúe con APIs de Expo o React Native:

1. Lee la versión de `expo` en `package.json` (`~58.0.26`).
2. Consulta la documentación oficial versionada: `https://docs.expo.dev/versions/v58.0.0/`
3. Consulta el índice oficial: `https://docs.expo.dev/llms.txt`.

### Comandos de Ejecución Obligatorios
```bash
npx expo install <package>  # SIEMPRE usar en lugar de npm/yarn/bun add — resuelve versiones compatibles con SDK 58
npx expo start              # Inicia el dev server
npx eslint .                # Verificación de linter
npx tsc --noEmit            # Verificación estricta de tipos de TypeScript
npx expo-doctor             # Diagnostica problemas de dependencias y configuración
npx expo install --fix      # Corrige versiones incompatibles de paquetes
```

> [!IMPORTANT]
> Ejecutar **`npx tsc --noEmit`** y **`npx eslint .`** antes de declarar cualquier tarea o sprint como terminado.

### Navegación con Expo Router
- Las rutas residen exclusivamente en `src/app/` — cada archivo allí es una pantalla, los archivos `_layout.tsx` definen los navegadores.
- Mantener todo el código que no sea ruta (componentes, hooks, stores, utilidades) fuera de `src/app/`.
- Importar `Link`, `router` y `useLocalSearchParams` desde `expo-router`.

### Continuous Native Generation (CNG) y EAS
- Si las carpetas `ios/` y `android/` no existen, son generadas automáticamente. Nunca crearlas ni editarlas a mano — configurar el comportamiento nativo en `app.json` y config plugins.
- Utilizar EAS para construir y publicar la aplicación (`eas build`, `eas submit`, `eas update`).
