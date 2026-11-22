# Historias de Usuario (HUs) con Enfoque UX/UI & Ergonomía de Obra (Expo Mobile SDK 58)
## Plataforma SaaS Integral de Ventas, Presupuestos y Gestión de Obra (ObraFlow Mobile)
**Estado:** Adaptado para Expo / React Native & Implementado  
**Pila Tecnológica:** Expo SDK 58 (React Native 0.88, React 19, Expo Router, Zustand + AsyncStorage)  
**Principios de Diseño Rectores:**  
1. **Operate Mode (Usabilidad de Campo):** Botones y áreas táctiles grandes (mínimo $48\times 48\text{ dp}$) diseñados para operar con el pulgar (*Thumb Zone*) con guantes o bajo luz solar directa en obra.
2. **Cero Fricción Tecnológica:** Formularios breves ($\le 4$ campos en modales rápidos), autoguardado reactivo, teclado numérico automático (`keyboardType="numeric" / "phone-pad"`) y lenguaje de construcción sin tecnicismos de software.
3. **Seguridad Psicológica & Visibilidad (RBAC):** Switcher dinámico de rol en cabecera global. El rol de *Residente de Obra* enmascara automáticamente márgenes comerciales y costos unitarios directos.
4. **Local-First & Hardware Ready:** Persistencia reactiva determinista con `AsyncStorage` + Zustand, captura de fotos y recibos con `expo-image-picker` y compresión forzada $<800\text{ KB}$ (`expo-image-manipulator`), y exportación nativa de PDFs formales (`expo-print` + `expo-sharing`).

---

## Índice de Módulos
- [Módulo 0: CRM Comercial y Embudo de Ventas (Pre-Sales)](#módulo-0-crm-comercial-y-embudo-de-ventas-pre-sales)
  - [HU-01: Captura Rápida de Lead en Campo (< 15 Segundos)](#hu-01-captura-rápida-de-lead-en-campo--15-segundos)
  - [HU-02: Formulario de Captación y Enlace de Prospectos](#hu-02-formulario-de-captación-y-enlace-de-prospectos)
  - [HU-03: Tablero Kanban Visual y Táctil de Oportunidades](#hu-03-tablero-kanban-visual-y-táctil-de-oportunidades)
  - [HU-04: Ficha de Visita Técnica y Galería de Fotos del Antes](#hu-04-ficha-de-visita-técnica-y-galería-de-fotos-del-antes)
- [Módulo 1: Catálogo de Costos y Constructor de Presupuestos](#módulo-1-catálogo-de-costos-y-constructor-de-presupuestos)
  - [HU-05: Catálogo Maestro de Insumos con Búsqueda y Filtros](#hu-05-catálogo-maestro-de-insumos-con-búsqueda-y-filtros)
  - [HU-06: Constructor Jerárquico de Presupuestos por Capítulos](#hu-06-constructor-jerárquico-de-presupuestos-por-capítulos)
  - [HU-07: Selector de Esquema Fiscal Transparente (IVA vs AIU LATAM)](#hu-07-selector-de-esquema-fiscal-transparente-iva-vs-aiu-latam)
  - [HU-08: Biblioteca y Gestión de Plantillas de Presupuestos](#hu-08-biblioteca-y-gestión-de-plantillas-de-presupuestos)
- [Módulo 2: Propuestas Comerciales, Tracking y Firma Electrónica](#módulo-2-propuestas-comerciales-tracking-y-firma-electrónica)
  - [HU-09: Vista Previa y PDF Comercial con Protección de Márgenes](#hu-09-vista-previa-y-pdf-comercial-con-protección-de-márgenes)
  - [HU-10: Tracking de Lectura de la Propuesta](#hu-10-tracking-de-lectura-de-la-propuesta)
  - [HU-11: Firma Electrónica Táctil sin Contraseña para el Cliente](#hu-11-firma-electrónica-táctil-sin-contraseña-para-el-cliente)
  - [HU-12: Transición Automática de Propuesta a Obra en Ejecución](#hu-12-transición-automática-de-propuesta-a-obra-en-ejecución)
- [Módulo 3: Control de Costos (Job Costing) y Órdenes de Cambio](#módulo-3-control-de-costos-job-costing-y-órdenes-de-cambio)
  - [HU-13: Matriz Financiera en Vivo de Presupuesto vs Real](#hu-13-matriz-financiera-en-vivo-de-presupuesto-vs-real)
  - [HU-14: Registro Rápido de Gastos de Obra con Cámara Nativa](#hu-14-registro-rápido-de-gastos-de-obra-con-cámara-nativa)
  - [HU-15: Cotización y Firma de Órdenes de Cambio (Adicionales)](#hu-15-cotización-y-firma-de-órdenes-de-cambio-adicionales)
- [Módulo 4: Cronograma Ligero y Bitácora Diaria (Daily Logs)](#módulo-4-cronograma-ligero-y-bitácora-diaria-daily-logs)
  - [HU-16: Cronograma Táctil de Hitos de Obra (Línea de Tiempo Móvil)](#hu-16-cronograma-táctil-de-hitos-de-obra-línea-de-tiempo-móvil)
  - [HU-17: Bitácora Diaria de Obra con Fotos y Clima](#hu-17-bitácora-diaria-de-obra-con-fotos-y-clima)
  - [HU-18: Selector de Privacidad en Bitácora (Visible Cliente: Sí/No)](#hu-18-selector-de-privacidad-en-bitácora-visible-cliente-síno)
- [Módulo 5: Portal del Cliente y Control de Cobros](#módulo-5-portal-del-cliente-y-control-de-cobros)
  - [HU-19: Portal Móvil Consolidado del Cliente sin Contraseña](#hu-19-portal-móvil-consolidado-del-cliente-sin-contraseña)
  - [HU-20: Registro de Anticipos y Emisión de Estado de Cuenta PDF](#hu-20-registro-de-anticipos-y-emisión-de-estado-de-cuenta-pdf)

---

## Módulo 0: CRM Comercial y Embudo de Ventas (Pre-Sales)

### HU-01: Captura Rápida de Lead en Campo (< 15 Segundos)
* **Como:** Contratista general o dueño de empresa.
* **Quiero:** Un botón flotante fijo en la pantalla (`FAB`) accesible con el pulgar para registrar un prospecto entrante ingresando únicamente 4 datos básicos.
* **Para:** No perder llamadas o mensajes mientras conduzco o superviso una obra.
* **Ruta Expo:** `src/app/leads/new.tsx` (Modal apilado desde `(tabs)/index.tsx`).
* **Especificaciones Expo:**
  - FAB flotante en la esquina inferior derecha con icono `add` y fondo Naranja Seguridad `#F97316`.
  - 4 campos estrictos: `Nombre`, `Teléfono / WhatsApp` (`keyboardType="phone-pad"`), `Dirección / Zona` y `Tipo de Obra` (Selector horizontal de chips táctiles).
  - Persistencia reactiva inmediata en `useLeadStore` con `AsyncStorage`.
* **Criterio de Aceptación:**
  ```gherkin
  Dado que el contratista está en cualquier pantalla del CRM
  Cuando presiona el botón "+" de captura rápida
  Entonces se abre el modal enfocando automáticamente el campo "Nombre"
  Y tras completar los datos y presionar "Guardar Prospecto"
  Entonces el registro se crea en menos de 1 segundo en la etapa "Nuevo Lead"
  Y el modal se cierra regresando a la pantalla anterior.
  ```

---

### HU-02: Formulario de Captación y Enlace de Prospectos
* **Como:** Dueño de empresa constructora.
* **Quiero:** Que los prospectos captados en redes sociales o WhatsApp se sincronicen directamente con el CRM móvil.
* **Para:** Agilizar la entrada de solicitudes sin transcripción manual.
* **Ruta Expo:** `src/app/(tabs)/index.tsx` (Badge `Origen: Web` / filtro de leads).

---

### HU-03: Tablero Kanban Visual y Táctil de Oportunidades
* **Como:** Administrador / Dueño.
* **Quiero:** Visualizar el embudo de ventas organizado por etapas (*Nuevo Lead*, *Visita Agendada*, *En Presupuesto*, *Propuesta Enviada*, *Negociación*, *Ganada*, *Perdida*) con totales monetarios calculados en tiempo real.
* **Para:** Saber al instante cuántas cotizaciones tengo pendientes y proyectar los ingresos del mes.
* **Ruta Expo:** `src/app/(tabs)/index.tsx`.
* **Especificaciones Expo:**
  - Selector de chips horizontales superiores con conteo en vivo de prospectos por etapa.
  - Tarjetas de lead ergonómicas con botones táctiles de 1 toque para llamar (`tel:`) o abrir WhatsApp (`wa.me`) con mensaje prellenado.
  - Botón de acceso directo a "Visita Técnica" (`/leads/[id]/visit`).

---

### HU-04: Ficha de Visita Técnica y Galería de Fotos del Antes
* **Como:** Contratista o tasador técnico.
* **Quiero:** Abrir el lead en mi celular durante la visita al inmueble, registrar la fecha, notas de acceso y tomar fotos del estado inicial antes de demoler.
* **Para:** Tener el levantamiento fotográfico y técnico reunido al momento de elaborar el presupuesto.
* **Ruta Expo:** `src/app/leads/[id]/visit.tsx`.
* **Especificaciones Expo:**
  - Disparador de cámara nativa con `expo-image-picker` y compresión obligatoria con `expo-image-manipulator` ($<800\text{ KB}$).
  - Clasificación de fotos por área táctil: *Cocina*, *Baño*, *Pisos*, *Fachada*, *General*.
  - Vista en cuadrícula responsiva con badges de área.

---

## Módulo 1: Catálogo de Costos y Constructor de Presupuestos

### HU-05: Catálogo Maestro de Insumos con Búsqueda y Filtros
* **Como:** Estimador de costos / Contratista.
* **Quiero:** Un repositorio reutilizable de materiales, mano de obra, equipos y subcontratos con sus costos unitarios base, con búsqueda en tiempo real y filtros de categoría.
* **Para:** No escribir desde cero cada actividad e insertar partidas en segundos en los presupuestos.
* **Ruta Expo:** `src/app/(tabs)/budgets.tsx` (Pestaña "Catálogo Maestro").
* **Especificaciones Expo:**
  - Buscador instantáneo con botón de limpieza en 1 toque.
  - Filtro por chips: *Todos*, *Materiales*, *Mano de Obra*, *Equipos*, *Subcontratos*.
  - Enmascaramiento de costos si el rol activo es `resident` (RN-001).

---

### HU-06: Constructor Jerárquico de Presupuestos por Capítulos
* **Como:** Dueño de constructora / Estimador senior.
* **Quiero:** Armar un presupuesto estructurado en Capítulos/Fases (ej. 01 Demoliciones, 02 Mampostería, 03 Acabados) e insertar partidas desde el catálogo o personalizadas.
* **Para:** Presentar una oferta técnica impecable al cliente y controlar la rentabilidad neta.
* **Ruta Expo:** `src/app/budgets/[id].tsx`.
* **Especificaciones Expo:**
  - Acordeones táctiles por capítulo con botón `+ Partida`.
  - Modal para elegir del catálogo maestro con cantidades, unidad y margen.
  - Resumen flotante con Costo Directo, Subtotal e Impuestos liquidados en tiempo real.

---

### HU-07: Selector de Esquema Fiscal Transparente (IVA vs AIU LATAM)
* **Como:** Contratista en Colombia y Latinoamérica.
* **Quiero:** Alternar con un selector táctil entre el régimen general de IVA o el esquema AIU (Administración 10%, Imprevistos 5%, Utilidad 5%, con IVA del 19% liquidado únicamente sobre la Utilidad).
* **Para:** Cumplir estrictamente con la legislación tributaria de contratos de construcción civil.
* **Ruta Expo:** `src/app/budgets/[id].tsx` (Card de Esquema Impositivo).
* **Especificaciones Expo:**
  - Selector de chips: *Esquema AIU* vs *Régimen IVA General*.
  - Motor matemático puro en `src/lib/budget-math.ts` (`calcTax`).

---

### HU-08: Biblioteca y Gestión de Plantillas de Presupuestos
* **Como:** Contratista general o estimador senior.
* **Quiero:** Duplicar o reutilizar estructuras de presupuestos previas con sus partidas e impuestos para cotizar proyectos comunes (baños, cocinas) en menos de 5 minutos.
* **Para:** Acelerar el ciclo de ventas comercial sin rehacer cálculos repetitivos.
* **Ruta Expo:** `src/app/(tabs)/budgets.tsx` & `src/stores/budget-store.ts`.

---

## Módulo 2: Propuestas Comerciales, Tracking y Firma Electrónica

### HU-09: Vista Previa y PDF Comercial con Protección de Márgenes
* **Como:** Contratista.
* **Quiero:** Generar y descargar una propuesta comercial formal en PDF que muestre el alcance técnico y precios al cliente, pero oculte completamente costos internos y márgenes.
* **Para:** Entregar un documento profesional sin revelar información comercial confidencial.
* **Ruta Expo:** `src/app/proposals/[id].tsx` & `src/lib/pdf-service.ts` (`exportProposalPdf`).
* **Especificaciones Expo:**
  - Renderizado determinista a través de `expo-print` (`printToFileAsync`).
  - Compartición nativa por WhatsApp o correo mediante `expo-sharing`.

---

### HU-10: Tracking de Lectura de la Propuesta
* **Como:** Dueño del negocio o comercial.
* **Quiero:** Saber cuándo el cliente ha abierto y revisado su propuesta digital.
* **Para:** Realizar seguimiento comercial oportuno.
* **Ruta Expo:** `src/app/(tabs)/index.tsx` & `src/stores/budget-store.ts` (Estados: `draft`, `sent`, `approved`).

---

### HU-11: Firma Electrónica Táctil sin Contraseña para el Cliente
* **Como:** Cliente final o contratista en obra.
* **Quiero:** Revisar el alcance y firmar digitalmente con el dedo sobre la pantalla táctil del celular.
* **Para:** Aprobar el contrato de obra sin necesidad de imprimir ni escanear papeles.
* **Ruta Expo:** `src/app/proposals/[id].tsx`.
* **Especificaciones Expo:**
  - Lienzo de firma táctil con validación de trazo.
  - Captura obligatoria de Nombre del firmante, Cédula/NIT y aceptación de términos.
  - Generación de sello digital con timestamp UTC certificado.

---

### HU-12: Transición Automática de Propuesta a Obra en Ejecución
* **Como:** Administrador / Dueño.
* **Quiero:** Que al firmar la propuesta, el presupuesto se congele automáticamente como Línea Base (`frozen`) y se cree la obra activa en el módulo de Costeo.
* **Para:** Prevenir modificaciones inadvertidas a lo cotizado y arrancar el Job Costing de inmediato.
* **Ruta Expo:** `src/app/proposals/[id].tsx` (Handler `handleSignProposal`).
* **Especificaciones Expo:**
  - Conversión automática en `useProjectStore` (`addProject`).
  - Línea base inmutable: todo trabajo posterior requiere una Orden de Cambio (RN-004).

---

## Módulo 3: Control de Costos (Job Costing) y Órdenes de Cambio

### HU-13: Matriz Financiera en Vivo de Presupuesto vs Real
* **Como:** Dueño / Administrador de la constructora.
* **Quiero:** Un tablero visual que compare por capítulo el presupuesto meta, las órdenes de cambio aprobadas, los gastos reales y el saldo disponible.
* **Para:** Detectar fugas de dinero y sobrecostos antes de que consuman la utilidad de la obra.
* **Ruta Expo:** `src/app/(tabs)/costing.tsx`.
* **Especificaciones Expo:**
  - Semáforo de utilización: 🟢 Normal ($<85\%$), 🟡 Alerta ($85\%-99.9\%$), 🔴 Sobrecosto ($\ge 100\%$).
  - Barras de progreso por capítulo y totales globales.
  - Enmascaramiento completo para el rol de `resident`.

---

### HU-14: Registro Rápido de Gastos de Obra con Cámara Nativa
* **Como:** Residente o maestro de obra en campo.
* **Quiero:** Registrar una compra en ferretería desde mi teléfono tomándole foto al recibo físico en 3 toques e imputando el monto al capítulo correspondiente.
* **Para:** No acumular recibos físicos ni perder soportes contables.
* **Ruta Expo:** `src/app/expenses/new.tsx`.
* **Especificaciones Expo:**
  - Foto obligatoria del recibo (RN-003) con `expo-image-picker`.
  - Compresión automática forzada $<800\text{ KB}$ (RN-006) con `expo-image-manipulator`.
  - Selector de capítulo de obra y teclado numérico.

---

### HU-15: Cotización y Firma de Órdenes de Cambio (Adicionales)
* **Como:** Contratista.
* **Quiero:** Cotizar un trabajo adicional solicitado por el cliente en obra y formalizarlo antes de iniciar la labor.
* **Para:** Blindar el cobro de todos los extras y evitar disputas al liquidar la obra (RN-002).
* **Ruta Expo:** `src/app/change-orders/new.tsx`.
* **Especificaciones Expo:**
  - Formulario ágil con justificación técnica, costo interno y precio al cliente.
  - Estado `pending_signature` hasta que se firma en el portal del cliente o propuesta.

---

## Módulo 4: Cronograma Ligero y Bitácora Diaria (Daily Logs)

### HU-16: Cronograma Táctil de Hitos de Obra (Línea de Tiempo Móvil)
* **Como:** Residente de obra y contratista.
* **Quiero:** Una línea de tiempo vertical de tareas vinculadas a los capítulos con fechas y estados de avance, optimizada para pantallas de teléfono.
* **Para:** Coordinar el trabajo de cuadrillas prescindiendo de diagramas de Gantt pesados de escritorio.
* **Ruta Expo:** `src/app/(tabs)/schedule.tsx`.
* **Especificaciones Expo:**
  - Línea de tiempo vertical nativa con nodos de estado (*Pendiente*, *En Progreso*, *Completada*).
  - Botones de 1 toque para actualizar porcentaje: `[0%] [25%] [50%] [75%] [100%]`.

---

### HU-17: Bitácora Diaria de Obra con Fotos y Clima
* **Como:** Residente de obra en campo.
* **Quiero:** Publicar una entrada diaria con fotos de avance, selector de clima (Soleado, Lluvioso, Nublado), conteo de personal (oficiales + ayudantes) y horas de paro por lluvia.
* **Para:** Mantener un registro histórico irrefutable de lo acontecido en la obra cada día.
* **Ruta Expo:** `src/app/(tabs)/daily-logs.tsx`.
* **Especificaciones Expo:**
  - Selector de clima en chips con iconos de alto contraste.
  - Subida de fotos con cámara o galería y previsualización con zoom en lightbox modal.
  - Registro de horas y causas de paro por lluvia o fuerza mayor.

---

### HU-18: Selector de Privacidad en Bitácora (Visible Cliente: Sí/No)
* **Como:** Contratista / Dueño de constructora.
* **Quiero:** Marcar si una entrada de bitácora es pública para el cliente o de uso interno confidencial.
* **Para:** Compartir avances profesionales sin exponer problemas internos con cuadrillas o proveedores.
* **Ruta Expo:** `src/app/(tabs)/daily-logs.tsx`.
* **Especificaciones Expo:**
  - Toggle táctil `visible_to_client: true/false`.
  - Badges visuales: `Visible Cliente` (Verde `#047857`) vs `Uso Interno` (Azul `#1D4ED8`).

---

## Módulo 5: Portal del Cliente y Control de Cobros

### HU-19: Portal Móvil Consolidado del Cliente sin Contraseña
* **Como:** Cliente final de la obra.
* **Quiero:** Acceder desde un enlace directo seguro (Magic Link) a un portal en mi teléfono donde pueda ver mi saldo, aprobar adicionales y consultar fotos de avance autorizadas.
* **Para:** Sentirme tranquilo e informado del avance sin necesidad de recordar contraseñas.
* **Ruta Expo:** `src/app/portal/[id].tsx`.
* **Especificaciones Expo:**
  - 3 pestañas ergonómicas: 💳 **Finanzas**, 📝 **Documentos**, 📸 **Avance**.
  - Visualización estricta de fotos públicas autorizadas (RN-007).
  - Aprobación directa en 1 toque de Órdenes de Cambio pendientes.

---

### HU-20: Registro de Anticipos y Emisión de Estado de Cuenta PDF
* **Como:** Administrador / Dueño.
* **Quiero:** Registrar los pagos recibidos del cliente y emitir un estado de cuenta oficial en PDF para compartir por WhatsApp.
* **Para:** Mantener transparencia sobre saldos restantes y recaudar los pagos oportunamente.
* **Ruta Expo:** `src/app/portal/[id].tsx` & `src/lib/pdf-service.ts` (`exportAccountStatementPdf`).
* **Especificaciones Expo:**
  - Modal de registro de abonos bancarios o en efectivo.
  - Recálculo dinámico del saldo pendiente.
  - Exportación y compartición nativa de PDF con `expo-print` y `expo-sharing`.

---

## Matriz Resumen de Cobertura de HUs en Expo

| ID | Historia de Usuario | Archivo / Componente Expo | Estado |
| :--- | :--- | :--- | :---: |
| **HU-01** | Captura Rápida de Lead (<15s) | `src/app/leads/new.tsx` | ✅ Implementado |
| **HU-02** | Formulario Web / Enlace Leads | `src/app/(tabs)/index.tsx` | ✅ Implementado |
| **HU-03** | Tablero Kanban Táctil | `src/app/(tabs)/index.tsx` | ✅ Implementado |
| **HU-04** | Visita Técnica y Fotos Antes | `src/app/leads/[id]/visit.tsx` | ✅ Implementado |
| **HU-05** | Catálogo Maestro de Insumos | `src/app/(tabs)/budgets.tsx` | ✅ Implementado |
| **HU-06** | Constructor de Presupuestos | `src/app/budgets/[id].tsx` | ✅ Implementado |
| **HU-07** | Motor Tributario IVA vs AIU | `src/lib/budget-math.ts` | ✅ Implementado |
| **HU-08** | Gestión de Plantillas | `src/stores/budget-store.ts` | ✅ Implementado |
| **HU-09** | Propuesta PDF Protección Márgenes | `src/lib/pdf-service.ts` | ✅ Implementado |
| **HU-10** | Tracking de Propuesta | `src/stores/budget-store.ts` | ✅ Implementado |
| **HU-11** | Firma Electrónica Táctil | `src/app/proposals/[id].tsx` | ✅ Implementado |
| **HU-12** | Transición Propuesta a Obra | `src/app/proposals/[id].tsx` | ✅ Implementado |
| **HU-13** | Matriz Job Costing Presupuesto vs Real | `src/app/(tabs)/costing.tsx` | ✅ Implementado |
| **HU-14** | Registro Gasto con Cámara (<800KB)| `src/app/expenses/new.tsx` | ✅ Implementado |
| **HU-15** | Órdenes de Cambio Adicionales | `src/app/change-orders/new.tsx` | ✅ Implementado |
| **HU-16** | Cronograma Móvil de Hitos | `src/app/(tabs)/schedule.tsx` | ✅ Implementado |
| **HU-17** | Bitácora Diaria Fotos y Clima | `src/app/(tabs)/daily-logs.tsx` | ✅ Implementado |
| **HU-18** | Selector Privacidad Bitácora | `src/app/(tabs)/daily-logs.tsx` | ✅ Implementado |
| **HU-19** | Portal Cliente sin Contraseña | `src/app/portal/[id].tsx` | ✅ Implementado |
| **HU-20** | Anticipos y Estado de Cuenta PDF | `src/lib/pdf-service.ts` | ✅ Implementado |
