# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

1. **Dueño / Contratista General (`owner`):**
   - **Situación:** En oficina o desplazándose entre proyectos, supervisando finanzas, cotizaciones y personal.
   - **Trabajo (Job):** Elaborar presupuestos rentables rápidamente, controlar el margen de utilidad en tiempo real, cobrar hitos a tiempo y blindar legalmente cualquier trabajo adicional mediante firma digital.
2. **Residente de Obra / Maestro de Obra (`resident`):**
   - **Situación:** En el sitio de la obra con luz solar directa, manos sucias o guantes, y conectividad intermitente (sótanos).
   - **Trabajo (Job):** Registrar compras menores y jornales con foto del recibo en menos de 1 minuto, documentar la bitácora fotográfica diaria y reportar solicitudes de cambios sin acceso a cifras financieras confidenciales.
3. **Cliente Final (`client`):**
   - **Situación:** Propietario de la vivienda o local comercial, usando su smartphone sin descargar aplicaciones ni recordar contraseñas.
   - **Trabajo (Job):** Revisar y firmar digitalmente la propuesta comercial y órdenes de cambio, conocer su saldo pendiente con transparencia y consultar el avance fotográfico aprobado.

## Product Purpose

**ObraFlow** es una plataforma de gestión de obra y presupuestos diseñada específicamente para contratistas generales y empresas especializadas en remodelaciones integrales, acabados y obra civil liviana en Colombia y Latinoamérica.

El producto existe para erradicar la fuga silenciosa de margen causada por órdenes de cambio verbales no cobradas, el extravío de recibos de compra en obra y la desconfianza del cliente final. El éxito significa que una obra se entregue con discrepancia cero entre lo presupuestado y lo ejecutado, con todos los adicionales firmados y cobrados.

## Positioning

La única plataforma de gestión de obra en LATAM diseñada con ergonomía de campo táctil (*Operate Mode* en app móvil nativa y offline-ready) que integra captura de leads en <15 segundos, motor de presupuestación dual adaptado a la legislación tributaria regional (IVA general o esquema AIU con IVA exclusivo sobre utilidad), propuestas con firma digital en pantalla y control estricto de costos (Job Costing) con enmascaramiento de márgenes comerciales para el personal operativo.

## Operating Context

- **Entorno Físico:** Obras en ejecución con ruido, polvo, iluminación variable y mala cobertura celular. Se requiere operación con una sola mano (*Thumb Zone*) y botones de mínimo 48x48 px.
- **Régimen Contractual y Tributario:** Contratos civiles de obra y remodelación bajo legislación colombiana y de la región andina, diferenciando régimen ordinario de IVA del esquema AIU (Administración 10%, Imprevistos 5%, Utilidad 5%, con IVA del 19% liquidado únicamente sobre la Utilidad).
- **Herramientas de Comunicación:** Uso masivo de WhatsApp como canal de interacción con clientes y proveedores.
- **Dispositivos:** Teléfonos inteligentes Android y iOS para campo (Expo SDK 58 nativo con almacenamiento local AsyncStorage/Zustand) y tablets/pantallas web para estimación y finanzas.

## Capabilities and Constraints

- **Captura Rápida de Lead:** Formulario minimalista de 4 datos básicos accesible en < 15 segundos vía FAB.
- **Visita Técnica y Levantamiento:** Captura fotográfica del estado actual/antes categorizada por área.
- **Catálogo Maestro de Insumos:** Banco reutilizable de partidas categorizadas en Material, Mano de Obra, Equipos y Subcontratos.
- **Presupuestos Paramétricos:** Estructura jerárquica por Capítulos y Partidas con recálculo dinámico de márgenes y selección de esquema IVA vs AIU.
- **Propuestas Digitales y Firma:** Visualización limpia con firma táctil digital en pantalla y exportación determinista sin revelar costos directos internos.
- **Línea Base Congelada:** Una vez firmada la propuesta, el presupuesto se congela (`frozen`) y se convierte en obra activa. Modificaciones posteriores exigen Orden de Cambio formal (RN-004).
- **Job Costing y Gastos de Obra:** Registro de egresos con foto obligatoria de recibo e imputación a capítulo del presupuesto. Comparativo Presupuesto vs Real (RN-003).
- **Bitácora Diaria (Daily Log):** Registro de cuadrilla, clima y fotos con bandera de privacidad (`visible_to_client: true/false`, RN-007).
- **Cronograma de Hitos:** Línea de tiempo móvil y calendario por fases con actualización de avance en 1 toque.
- **Control de Roles:** Switcher dinámico Dueño vs. Residente que enmascara costos unitarios y márgenes para el residente (RN-001).

## Brand Commitments

- **Nombre:** **ObraFlow** (Gestión de Obras y Presupuestos).
- **Identidad Visual:**
  - *Azul Petróleo / Estructura:* `#0F172A` / `#1E293B` (Solidez y formalidad técnica).
  - *Naranja Seguridad / Acción de Obra:* `#F97316` / `#EA580C` (Visibilidad inmediata de botones clave y estados).
  - *Neutro Limpio:* `#F8FAFC` y `#FFFFFF` (Máxima legibilidad bajo luz solar directa).
  - *Tipografía:* Sistema de fuentes nativo con énfasis numérico y tabular.
- **Tono de Voz:** Directo, pragmático, respetuoso del lenguaje de construcción de campo, sin tecnicismos innecesarios de software.

## Evidence on Hand

- **Historias de Usuario y Criterios Gherkin:** 20 especificaciones detalladas en `.specs/` (HU-01 a HU-20) y [HISTORIAS_DE_USUARIO_UX_UI.md](HISTORIAS_DE_USUARIO_UX_UI.md).
- **Semillas de Datos de Dominio:** 8 stores Zustand locales con persistencia `AsyncStorage` en `src/stores/` con datos representativos de proyectos, partidas de construcción colombiana, gastos y bitácoras.
- **Motor Tributario Puro:** [src/lib/budget-math.ts](src/lib/budget-math.ts) con cálculo verificado de IVA general y régimen especial AIU (A 10%, I 5%, U 5% con IVA únicamente sobre U).
- **Servicio Nativo de Documentos e Imágenes:** [src/lib/image-utils.ts](src/lib/image-utils.ts) (compresión automática a $<800\text{ KB}$ bajo RN-006) y [src/lib/pdf-service.ts](src/lib/pdf-service.ts) (generación de propuestas y estados de cuenta con `expo-print` + `expo-sharing`).
- **Sistema de Tokens:** [DESIGN.md](DESIGN.md) y [src/theme/tokens.ts](src/theme/tokens.ts).

## Product Principles

1. **Operate Mode sobre Decoración:** La ergonomía táctil en obra con una sola mano, bajo sol directo o con dedos enguantados, prima sobre cualquier artificio visual o animación accesoria.
2. **Discrepancia Cero (Zero Drift):** Todo trabajo o suministro adicional debe documentarse y firmarse como Orden de Cambio antes de ejecutarse para evitar pérdidas no cobradas.
3. **Aislamiento Estricto de Margen (RN-001):** El residente de obra conoce las metas técnicas, cantidades y cronograma; los costos unitarios de compra, márgenes de utilidad y precios de venta permanecen estrictamente confidenciales.
4. **Respaldo Gráfico Obligatorio (RN-003):** Ningún gasto o jornal se contabiliza sin su fotografía probatoria de recibo o factura adjunta, comprimida en cliente a $<800\text{ KB}$.
5. **Local-First & Resiliencia en Campo:** El registro de información opera de manera instantánea y local en el dispositivo móvil, sin bloquearse ante caídas de red o sótanos sin señal.

## Accessibility & Inclusion

- **Áreas Táctiles Mínimas:** Floor estricto de $48 \times 48\text{ dp}$ en todos los botones, tarjetas interactivas y controles de entrada.
- **Contraste Solar Extremo:** Contraste superior a WCAG AA ($> 4.5:1$ en texto regular, $> 3:1$ en encabezados y cifras métricas) garantizando legibilidad en exteriores.
- **Zona del Pulgar (Thumb Zone):** Localización estratégica de botones primarios (FAB, disparo de cámara, guardar) en el tercio inferior de la pantalla.
- **Tipografía y Escalado:** Adaptabilidad con fuentes del sistema y espaciado generoso para evitar truncamientos en pantallas compactas de 360–400 dp de ancho.
