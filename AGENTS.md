# Guía de Agentes y Arquitectura de Trabajo (AGENTS.md)
## ObraFlow Mobile — Plataforma de Gestión de Obras y Presupuestos (Expo SDK 58)

Esta es una aplicación móvil nativa y multiplataforma construida con **Expo SDK 58**, **React Native 0.88**, **React 19**, **Expo Router** y el sistema de UI y estilizado unificado **[Tamagui](https://tamagui.dev/docs/intro/introduction)**. Priorizar patrones mobile-first, rendimiento, ergonomía táctil en obra (*Operate Mode*) y compatibilidad nativa cruzada (iOS, Android y Web).

---

## 1. Equipo de Agentes Especializados (.agents)

El proyecto cuenta con un equipo de subagentes especializados organizados bajo el directorio [`.agents/`](.agents/README.md):

- **[developer-agent](.agents/developer-agent.md):** Desarrollador Senior en Expo/React Native, TypeScript, Expo Router, **[Tamagui](https://tamagui.dev/docs/intro/introduction)**, Zustand + AsyncStorage y APIs nativas de hardware (`expo-image-picker`, `expo-image-manipulator`, `expo-print`, `expo-sharing`).
- **[qa-tester-agent](.agents/qa-tester-agent.md):** Ingeniero de Calidad y Pruebas que audita sistemáticamente los criterios de aceptación Gherkin ([`.specs/`](.specs/README.md)), edge cases, compresión de multimedia ($<800\text{ KB}$), enmascaramiento RBAC y trazabilidad con `testID`.
- **[ux-ui-reviewer-agent](.agents/ux-ui-reviewer-agent.md):** Auditor de Diseño y Ergonomía de Obra, responsable de velar por el cumplimiento de la directiva *Operate Mode* (áreas táctiles $\ge 48\times 48\text{ dp}$), contraste solar y los estándares de la skill `impeccable`.

Para coordinar desarrollos, se sigue el ciclo de **Implementación (Developer) → Validación Funcional (QA) → Auditoría Visual & Ergonómica (UX/UI)**.

---

## 2. Directiva Obligatoria de Diseño: Skill `impeccable` y Tamagui

Todo el diseño y construcción de interfaces en ObraFlow se rige de manera obligatoria bajo la skill **`impeccable`**, el framework de UI y estilos multiplataforma **[Tamagui](https://tamagui.dev/docs/intro/introduction)** (`tamagui`, `@tamagui/config`), la verdad de producto de [`PRODUCT.md`](PRODUCT.md) y los tokens de [`DESIGN.md`](DESIGN.md):

1. **Uso Obligatorio de Tamagui (Sistema de UI y Estilos):**
   - La aplicación DEBE utilizar **[Tamagui](https://tamagui.dev/docs/intro/introduction)** como biblioteca y sistema de UI para componentes, layouts y estilos multiplataforma (iOS, Android y Web).
   - Utilizar las primitivas y componentes de Tamagui (`YStack`, `XStack`, `Stack`, `Button`, `Input`, `Card`, `Text`, etc.), configurados mediante `tamagui.config.ts` y exportados en `src/theme/tamagui.ts`.
   - Cuando se utilice `StyleSheet.create` de React Native como complemento, este debe basarse estrictamente en los tokens centralizados en `src/theme/tokens.ts` e integrados con Tamagui.
   - **Cero Dependencias CDN Externas:** Prohibido depender de scripts, hojas de estilo o fuentes externas cargadas vía CDN en tiempo de ejecución.

2. **Operate Mode (Ergonomía de Campo Móvil):**
   - Los usuarios principales interactúan desde obras con luz solar directa, polvo o manos enguantadas.
   - **Áreas táctiles mínimas:** $48 \times 48\text{ dp}$ en cualquier botón, tarjeta interactiva o control táctil.
   - **Zona del pulgar (Thumb Zone):** Elementos de acción frecuente (FAB, botón de cámara, acciones principales, selector de rol) ubicados en la mitad inferior de la pantalla.
   - **Alto contraste solar:** Contraste mínimo WCAG AA (4.5:1 en texto normal, 3:1 en títulos grandes).

3. **Tokens de Diseño de Marca:**
   - **Fondo / Estructura:** Slate 900 (`#0F172A`), Slate 800 (`#1E293B`), Slate 50 (`#F8FAFC`).
   - **Acento / Seguridad:** Naranja Seguridad (`#F97316`, `#EA580C`).
   - **Éxito / Presupuesto Aprobado:** Verde Esmeralda (`#10B981`, `#047857`).
   - **Informativo / Campo:** Azul Residente (`#2563EB`, `#1D4ED8`).

4. **Interacciones Nativas Prohibidas:**
   - Nunca usar `alert()`, `confirm()` o `prompt()` nativos del navegador web. Toda interacción debe resolverse mediante modales personalizados tipo Bottom-Sheet, diálogos con soporte de safe area o notificaciones toast.

5. **Prohibición de Emoticones:**
   - No utilizar emoticones Unicode en textos, botones ni toasts de la aplicación. Utilizar exclusivamente iconos vectoriales de Expo (`@expo/vector-icons`, por ejemplo `Ionicons`).

6. **Desplegables, selectores y listas de opciones (obligatorio):**
   - **Causa del defecto recurrente:** en la web, React Native Web da a cada `View` su propio contexto de apilamiento. Una lista de opciones dibujada en línea con `position: 'absolute'` + `zIndex` queda **tapada por los campos que siguen** y **recortada por el `ScrollView` o el `Modal` padre**. Si lo usas dentro de una fila (`flexDirection: 'row'`) o de una columna envuelta en otro `View`, el `zIndex` ya no alcanza.
   - **Prohibido** construir listas desplegables con `position: 'absolute'`/`zIndex` dentro del flujo de un formulario, de una fila o de un `ScrollView`.
   - **Usar siempre** los componentes compartidos: `SearchableSelect` (`src/components/ui/SearchableSelect.tsx`) para elegir un valor de una lista, y `FilterDropdown` (`src/features/catalog/components/hub/FilterDropdown.tsx`) para filtros. Ambos abren el panel en un `Modal` anclado al campo con `measureInWindow`.
   - Si hace falta un desplegable nuevo, replicar ese patrón: panel en `Modal` transparente, fondo que cierra al tocar, posición calculada desde `measureInWindow`, **limitada al ancho y alto de la ventana** (nunca más ancha que la pantalla) y **abierta hacia arriba cuando abajo no hay espacio**. Alto máximo con scroll interno.
   - Listas con más de 6 opciones o de longitud variable (categorías, departamentos, ciudades, proveedores) deben tener **búsqueda** dentro del panel. Los chips (`SelectChip`) solo para 2 a 5 opciones fijas.
   - Cada panel y cada opción llevan `testID` estable (`<id>-dropdown`, `<id>-search`, `<id>-option-<valor>`), áreas táctiles de 48 dp como mínimo y cierre con el botón atrás/Escape.
   - **Verificación antes de dar por terminado un formulario con desplegables:** abrir cada uno dentro de un modal con scroll, en una columna estrecha (360 px) y en una fila de dos columnas, y comprobar que la lista se ve completa, encima de los demás campos y sin salirse de la pantalla.

---

## 3. Arquitectura Basada en Componentes e Identificación

### 1. Arquitectura basada en componentes
- Todo elemento de interfaz, funcionalidad, sección, vista o módulo **DEBE** estar implementado mediante componentes.
- Evitar archivos monolíticos, componentes gigantescos y código duplicado.
- Construir interfaces complejas mediante la composición de componentes pequeños y reutilizables en `src/components/ui/`, aprovechando las primitivas y componentes de **[Tamagui](https://tamagui.dev/docs/intro/introduction)**.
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

## 5. Reglas Técnicas de Expo SDK 58 (Última Versión Estable Recomendada)

### Versión Recomendada y Stack Oficial
El proyecto está estandarizado en la **última versión estable oficial de Expo y su ecosistema**, la cual es la recomendada para producción:
- **Expo SDK:** **SDK 58** (`~58.0.26`) — Última versión estable oficial (`latest` en npm).
- **React Native:** **0.88.1** con la **Nueva Arquitectura (New Architecture: Fabric + TurboModules)** activa por defecto.
- **React:** **19.3.0** con soporte activo del **React Compiler** (`experiments.reactCompiler: true` en `app.json`).
- **Expo Router:** **~58.0.32** con enrutamiento fuertemente tipado (`experiments.typedRoutes: true`).
- **Sistema de UI y Estilos:** **[Tamagui](https://tamagui.dev/docs/intro/introduction)** (`^3.3.3`) y tokens centralizados en `src/theme/tokens.ts`.

### Expo ha cambiado — Prohibido el uso de patrones y librerías legacy
Expo publica cambios disruptivos en cada versión del SDK. Está **estrictamente prohibido** utilizar código, librerías o prácticas obsoletas de versiones anteriores de Expo (SDK 49–54):
1. **Consultar la documentación oficial de la última versión:**
   - Documentación versionada SDK 58: `https://docs.expo.dev/versions/v58.0.0/`
   - Documentación `latest`: `https://docs.expo.dev/versions/latest/`
   - Índice para agentes e IAs: `https://docs.expo.dev/llms.txt`
2. **Compatibilidad con Nueva Arquitectura:** Prohibido instalar o depender de paquetes que no tengan soporte nativo para Fabric / TurboModules de React Native 0.88.
3. **React 19 & React Compiler:** Aprovechar las capacidades modernas de React 19 y el compilador automático (`reactCompiler: true`). Evitar sobre-optimización manual de hooks y antipatrones de ciclo de vida descontinuados.
4. **Typed Routes:** Aprovechar los tipos generados automáticamente por Expo Router (`href` tipado en `router.push`, `router.replace` y componentes `Link`).

### Comandos de Ejecución Obligatorios
```bash
npx expo install <package>  # SIEMPRE usar en lugar de npm/yarn/bun add — resuelve versiones compatibles con SDK 58
npx expo start              # Inicia el dev server
npx eslint .                # Verificación de linter
npx tsc --noEmit            # Verificación estricta de tipos de TypeScript
npx expo-doctor             # Diagnostica problemas de dependencias y configuración (debe aprobar 20/20 checks)
npx expo install --fix      # Corrige automáticamente versiones incompatibles de paquetes
```

> [!IMPORTANT]
> Ejecutar **`npx tsc --noEmit`**, **`npx eslint .`** y **`npx expo-doctor`** antes de declarar cualquier tarea o sprint como terminado.

### Navegación con Expo Router
- Las rutas residen exclusivamente en `src/app/` — cada archivo allí es una pantalla, los archivos `_layout.tsx` definen los navegadores.
- Mantener todo el código que no sea ruta (componentes, hooks, stores, utilidades) fuera de `src/app/`.
- Importar `Link`, `router` y `useLocalSearchParams` desde `expo-router`.

### Continuous Native Generation (CNG) y EAS
- Si las carpetas `ios/` y `android/` no existen, son generadas automáticamente. Nunca crearlas ni editarlas a mano — configurar el comportamiento nativo exclusivamente mediante `app.json` y config plugins oficiales.
- Utilizar EAS para construir y publicar la aplicación (`eas build`, `eas submit`, `eas update`).

---

## 6. Autenticación, API Backend y Protección del Dashboard

### Conexión con ObraFlow API (OpenAPI v1)
- **Repositorio Backend de Referencia (`obraflow-back-go`):** El backend oficial de ObraFlow se encuentra en el repositorio hermano `../obraflow-back-go` (`/home/jaimeacabreraa/Documentos/Proyectos/obraflow-back-go`), implementado en **Go** (`chi/v5` + `pgx/v5` + PostgreSQL). Consultar su `AGENTS.md`, `README.md`, `internal/` y `.specs/` como fuente de verdad para contratos HTTP, validaciones, códigos de error, permisos RBAC y migraciones (`go run ./cmd/api` para levantar el servidor en el puerto `3000` bajo el prefijo `/api/v1`).
- **URL Base:** resuelta en `src/lib/api-config.ts` (exporta `API_BASE_URL`, re-exportado por `src/lib/api-client.ts`). Prioridad: `EXPO_PUBLIC_API_URL` (variable de entorno, ver `.env.example`) → host LAN del servidor de desarrollo de Expo (Expo Go) → fallback por plataforma (`http://10.0.2.2:3000/api/v1` en emulador Android, `http://localhost:3000/api/v1` en iOS simulator/web). Siempre sin barra final.
- **Configuración por entorno:** todas las variables `EXPO_PUBLIC_*` del bundle cliente están declaradas en `.env.example` (copiar a `.env`, ignorado por git). `src/lib/api-config.ts` (URL de API y de sitio web público) y `src/lib/company-config.ts` (identidad del emisor en documentos formales) son los únicos puntos de resolución; no se hardcodean dominios, teléfonos ni NIT en componentes.
- **Identidad del emisor:** `resolveCompanyIdentity(tenantName)` en `src/lib/company-config.ts` usa la razón social del tenant activo; el NIT de la plataforma solo se muestra si el emisor es la propia plataforma.
- **Documentación Swagger / OpenAPI:** `http://localhost:3000/api/v1/docs#/` (esquema JSON en `http://localhost:3000/api/v1/docs-json`).
- **Esquema de Autenticación:** JWT Bearer (`Authorization: Bearer <accessToken>`) multi-tenant con `refreshToken` rotativo por familia de sesión.
- **Formato Estándar de Errores:** Todas las respuestas de error del backend siguen el contrato `{ statusCode, error, message, details? }` con códigos estables:
  - `VALIDATION_ERROR` (`400`), `INVALID_CREDENTIALS` (`401`), `TOKEN_INVALID` (`401`), `TOKEN_EXPIRED` (`401`), `EMAIL_NOT_VERIFIED` (`403`), `TENANT_SUSPENDED` (`403`), `NOT_A_MEMBER` (`403`), `FORBIDDEN` (`403`), `CONFLICT` (`409`), `ACCOUNT_LOCKED` (`423`, incluye `details.retryAfter`), `RATE_LIMITED` (`429`).

### Endpoints de Autenticación Implementados (`/auth/*`)
- `POST /auth/login`: Autentica con `{ email, password }` y retorna `{ accessToken, refreshToken, expiresIn, activeTenant, memberships }`. Cinco fallos consecutivos bloquean la cuenta temporalmente (`423 ACCOUNT_LOCKED`).
- `POST /auth/refresh`: Rota el `refreshToken` y emite un nuevo par de tokens. Las llamadas concurrentes desde el cliente HTTP se deduplican mediante una única promesa en vuelo (`inFlightRefreshPromise`) para evitar revocación por reutilización de token rotado.
- `GET /auth/me`: Valida el JWT activo y obtiene `{ user, activeTenant, memberships }`.
- `POST /auth/logout`: Revoca la familia del `refreshToken` de forma idempotente (`204`).
- `POST /auth/register`: Registra usuario y crea su empresa/tenant (`{ name, email, password, tenantName }`, contraseña de 12 a 128 caracteres).
- `POST /auth/forgot-password`: Solicita correo de recuperación de contraseña (`202`).
- `POST /auth/resend-verification`: Reenvía el correo de verificación cuando el login responde `403 EMAIL_NOT_VERIFIED`.
- `POST /auth/switch-tenant`: Cambia la sesión activa entre empresas (`memberships`) cuando el usuario pertenece a múltiples tenants.

### Arquitectura Cliente y Protección de Rutas
- **Cliente HTTP y Servicios:** [`src/lib/api-client.ts`](src/lib/api-client.ts) y [`src/lib/auth-api.ts`](src/lib/auth-api.ts). Todo `401` en rutas autenticadas intenta refrescar el token una vez antes de limpiar la sesión.
- **Store de Sesión:** [`src/stores/auth-store.ts`](src/stores/auth-store.ts) gestiona `accessToken`, `refreshToken`, `expiresAt`, `user`, `activeTenant`, `memberships`, `isAuthenticated` e `isHydrated` persistidos en `AsyncStorage` (`obraflow_auth_storage`).
- **Protección del Dashboard (`Stack.Protected`):**
  - En [`src/app/_layout.tsx`](src/app/_layout.tsx), se espera la hidratación de la sesión (`AuthLoadingView`) y se protegen todas las rutas operativas del dashboard (`(tabs)`, `designs/*`, `budgets/*`, `leads/*`, `expenses/*`, `change-orders/*`, `proposals/*`) mediante `<Stack.Protected guard={isAuthenticated} redirectTo="/login">`.
  - La ruta pública de autenticación [`src/app/login.tsx`](src/app/login.tsx) (`LoginForm`, `ForgotPasswordModal`, `RegisterTenantModal` en `src/components/auth/`) está protegida con `<Stack.Protected guard={!isAuthenticated} redirectTo="/(tabs)">`.
  - [`src/app/(tabs)/_layout.tsx`](src/app/(tabs)/_layout.tsx) y [`src/app/index.tsx`](src/app/index.tsx) aplican verificación adicional de `isAuthenticated`.
  - El portal de cliente [`src/app/portal/[id].tsx`](src/app/portal/[id].tsx) permanece público sin contraseña conforme a RN-007.
- **Cierre de Sesión y Switch de Tenant:** Disponible en [`src/components/AppHeader.tsx`](src/components/AppHeader.tsx), mostrando el usuario autenticado, su tenant activo y el botón de cierre de sesión (`testID="header-logout-btn"`).

### Módulo Super Admin: Tenants y Usuarios (`isPlatformAdmin`)
- **Acceso y Visibilidad:** Habilitado en la barra de navegación (`Admin`) cuando `user.isPlatformAdmin === true` ([`src/app/(tabs)/platform.tsx`](src/app/(tabs)/platform.tsx) y [`src/app/(tabs)/_layout.tsx`](src/app/(tabs)/_layout.tsx)), más acceso directo desde el menú de cuenta en [`src/components/AppHeader.tsx`](src/components/AppHeader.tsx).
- **Servicios y Store:** [`src/lib/platform-api.ts`](src/lib/platform-api.ts) y [`src/stores/platform-store.ts`](src/stores/platform-store.ts) (se reinician automáticamente al cerrar sesión o cambiar de tenant).
- **Endpoints Super Admin de Tenants:**
  - `GET /platform/tenants`: Lista paginada con filtros por `status` (`active` | `suspended`) y `search`.
  - `POST /platform/tenants`: Creación asistida de tenant (`{ name, ownerEmail }`) con 3 roles del sistema, sucursal `Casa Matriz` e invitación de propietario (7 días). También se soporta creación directa usuario+tenant vía `POST /auth/register`.
  - `POST /platform/tenants/{id}/suspend` y `POST /platform/tenants/{id}/reactivate`: Suspensión y reactivación idempotente de tenants con confirmación previa en modal personalizado.
- **Gestión de Usuarios, Miembros e Invitaciones del Tenant Activo:**
  - `GET /members`, `GET /members/invitations`, `GET /roles`: Listado de miembros, invitaciones pendientes y roles disponibles.
  - `POST /members/invitations`: Invita/incorpora usuarios por `email` y `roleId` (excluyendo `owner` según regla del backend).
  - `PATCH /members/{userId}`, `DELETE /members/{userId}`, `DELETE /members/invitations/{id}`: Cambio de rol, remoción de miembros y anulación de invitaciones.

---

## 7. Buenas Prácticas de Arquitectura Modular y Calidad de Código

1. **Arquitectura por Features (`src/features/`):**
   - Cada dominio (`auth`, `platform`, `users`, `budgets`, `catalog`, `clients`, `crm`, `designs`, `costing`, `daily-logs`, `schedule`) encapsula sus `components/`, `hooks/`, `api.ts`, `store.ts` y un barrel público `index.ts`.
   - Servicios transversales en `src/services/` (`api-client`, `api-config`, `pdf-service`), proveedores globales en `src/providers/`, tipos compartidos en `src/types/` y hooks globales en `src/hooks/` (`useLocationCatalogs`, `useDebounce`, etc.).
2. **Páginas "finas" en `src/app/` (Sin lógica de negocio en rutas):**
   - Las pantallas de Expo Router solo conectan hooks de feature (`usePlatformAdmin`, `useCostingScreen`, `useBudgetsScreen`, `useCrmScreen`, `useDailyLogsScreen`, `useProfileScreen`) con componentes presentacionales.
   - Prohibido acumular `useState`, `useEffect` de fetch, cálculos ni modales gigantes inline dentro de `src/app/`.
3. **Cero Duplicación (DRY) y Reutilización:**
   - Reutilizar `src/components/ui/` y componentes de dominio compartidos (por ejemplo `<UserProfileFields />` + `useLocationCatalogs` para formularios de usuario/perfil/invitación).
   - Extraer hojas de estilos extensas a archivos `*-styles.ts` dentro del feature correspondiente cuando superen ~150 líneas.
4. **Modales y Navegación Transparente en Web:**
   - Toda ruta modal que deba mostrar la pantalla anterior detrás con backdrop semitransparente (como `leads/new`, `expenses/new`, `change-orders/new`) debe configurarse en `src/app/_layout.tsx` con `presentation: Platform.select({ web: 'transparentModal', default: 'modal' })`, `animation: Platform.select({ web: 'none', default: undefined })` y `contentStyle: { backgroundColor: 'transparent' }`.
5. **Desplegables, selectores y menús flotantes (obligatorio):**
   - **Causa del defecto:** en react-native-web cada `View` crea su propio contexto de apilamiento (`z-index: 0`). Un panel `position: absolute` dentro de un formulario queda tapado por los campos que vienen después, aunque tenga `zIndex` alto. Se ve como opciones cortadas, transparentes o con otros campos encima.
   - **Prohibido** renderizar listas de opciones, menús o popovers como hijo `position: absolute` dentro del flujo de un formulario, y prohibido "arreglarlo" subiendo `zIndex` a los contenedores padre.
   - **Obligatorio:** abrir el panel en un `Modal` transparente anclado al campo con `measureInWindow` (ref tipado `HostInstance`, `collapsable={false}`), con backdrop `Pressable` que cierra. Posicionar debajo del campo y, si no cabe, arriba; limitar `left`/`width` a la ventana (`useWindowDimensions`) y poner `maxHeight` al panel con `ScrollView` interno.
   - **Reutilizar, no reescribir:** para elegir una opción usar `SearchableSelect` (`src/components/ui/SearchableSelect.tsx`, búsqueda incluida); para filtros de barra, `FilterDropdown` (`src/features/catalog/components/hub/FilterDropdown.tsx`). Si hace falta otro patrón, extender estos componentes.
   - **Requisitos del panel:** filas de al menos 48dp, opción seleccionada marcada con check, mensaje "No hay resultados para tu búsqueda." cuando el filtro no coincide, `testID` único en campo (`-trigger`), panel (`-dropdown`), buscador (`-search`) y cada opción (`-option-<valor>`).
   - **Verificar antes de entregar:** abrir el desplegable en un formulario con campos debajo (el último campo, uno a mitad de pantalla y uno en una fila de dos columnas) y confirmar que el panel queda por encima, completo y sin recortes.
6. **Calidad y Verificación Continua:**
   - Mantener funciones pequeñas, retornos tempranos y tipado estricto en TypeScript (sin `any` innecesarios).
   - Ejecutar `npx tsc --noEmit` y `npm run test:schedule-progress` tras cada refactor o cambio funcional antes de dar una tarea por terminada.
