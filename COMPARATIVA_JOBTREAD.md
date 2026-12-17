# Comparativa: ObraFlow (`projecta-mobile`) vs. JobTread

Análisis comparativo entre el proyecto actual **ObraFlow (`projecta-mobile`)** y **JobTread**, incluyendo el flujo operativo completo (*Budget-First*) de JobTread, fortalezas diferenciadoras y brechas de oportunidad.

---

## 1. Resumen Ejecutivo

**ObraFlow** (`PRODUCT.md`) y **JobTread** comparten la misma filosofía central (*budget-first*: del lead al presupuesto, línea base congelada, control de costos en tiempo real y portal para el cliente), pero atacan mercados y momentos de madurez distintos:

- **JobTread:** Suite SaaS consolidada para constructores y remodeladores en EE. UU. (web + app móvil iOS/Android), muy fuerte en **compras/subcontratistas, facturación online y contabilidad**.
- **ObraFlow (`projecta-mobile`):** App **mobile-first / offline-ready** en Expo (React Native + Web) diseñada para **remodelación, acabados, carpintería arquitectónica y obra civil liviana en Colombia/LATAM**, con ergonomía de campo (*Operate Mode*), lógica tributaria local y un módulo propio de **diseño técnico + visor 3D**.

---

## 2. Tabla Comparativa por Dominio Funcional

| Área | ObraFlow (`projecta-mobile`) | JobTread |
| :--- | :--- | :--- |
| **Enfoque y mercado** | Contratistas de remodelación, acabados y carpintería en Colombia / LATAM (`PRODUCT.md`). | Constructores generales, home builders y remodeladores (mercado US/anglo). |
| **CRM y Preventa** | Captura rápida de leads, visita técnica con fotos por área y gestión de clientes (`src/app/leads`, `src/app/clients`). | Pipeline comercial completo, CRM de pre-construcción, catálogos y propuestas online. |
| **Presupuestos e Impuestos** | Capítulos y partidas paramétricas, catálogo de insumos, **IVA general vs. régimen AIU (10/5/5 con IVA solo sobre utilidad)** (`src/lib/budget-math.ts`), propuesta PDF + firma táctil y congelamiento (`frozen`). | Catálogos de costos, plantillas/ensamblajes, **generación asistida por IA**, selecciones del cliente y firma electrónica. |
| **Diseño y Especificaciones 3D** | **Módulo nativo dedicado** (`src/stores/design-store.ts`, `src/features/designs/`): espacios, cotas en mm, puntos técnicos, despiece/cutting list, visor `.glb` (`three`), versionado, aprobación con firma y conversión a presupuesto. | No tiene un módulo nativo de diseño técnico 3D/despiece; maneja archivos/planos adjuntos y *selections*. |
| **Job Costing y Gastos** | Presupuesto vs. Real por capítulo, registro de gastos con **foto obligatoria de recibo** (`<800 KB`), órdenes de cambio con firma y **enmascaramiento de márgenes para el Residente** (`src/stores/costing-store.ts`). | Job costing en tiempo real por *cost codes*, reportes WIP, permisos granulares por rol y órdenes de cambio. |
| **Compras y Subcontratistas** | Categorización de gastos/insumos (`material`, `labor`, `equipment`, `subcontract`) y proveedor en texto. **No tiene flujo formal de Órdenes de Compra (PO) ni Portal de Proveedores.** | **Purchase Orders (PO) y Work Orders** formales, licitaciones (*bids*), control de pólizas/seguros y **Portal gratuito para Vendors/Subcontratistas**. |
| **Cronograma y Tareas** | **Gantt interactivo** (`@svar-ui/react-gantt`), **tablero Kanban**, detalle con editor enriquecido y responsables (`src/features/schedule/`). | Tareas, calendarios, dependencias y asignación a cuadrillas o subcontratistas sincronizados con oficina. |
| **Bitácora Diaria (Daily Logs)** | Clima, cuadrilla, fotos y bandera de visibilidad para cliente (`visible_to_client`). | Bitácoras diarias con fotos, videos, clima y anotaciones/markup sobre imágenes. |
| **Portal del Cliente** | Vista consolidada sin contraseña (`src/app/portal/[id].tsx`): avance fotográfico, estado de cuenta / abonos (`src/lib/project-payments-api.ts`), PDF y firma de órdenes de cambio. | Portal de marca blanca con cronograma, bitácora, selecciones, aprobación de cambios y **pagos online**. |
| **Time Tracking (Horas)** | No cuenta con módulo dedicado de reloj/registro de horas por tarea o cuadrilla. | Registro integrado de horas por trabajo/tarea que alimenta directamente el *job costing* de mano de obra. |
| **Facturación y Contabilidad** | Registro de abonos y estado de cuenta en PDF. Sin pasarela de pago online ni integración contable. | Facturación por hitos/avance y **AIA billing**, cobro online (ej. Stripe) y **sincronización bidireccional con QuickBooks Online**. |
| **Arquitectura y Multi-tenant** | Expo 58 + Zustand + `AsyncStorage` (**local-first / offline-ready**) conectado a API REST (`/api/v1`) con **gestión multi-tenant, roles e invitaciones** (`src/features/platform/`, `src/app/invitaciones/`). | Plataforma cloud web-first con app móvil complementaria; modelo SaaS por empresa ($199/mes base + usuarios internos; portales externos gratis). |

---

## 3. Cómo es el Flujo de JobTread (*Budget-First*)

JobTread conecta todo el ciclo del proyecto sin re-digitación de datos en **7 etapas**:

```text
Lead (CRM)
  -> Estimate & Proposal (Catálogo + Firma)
  -> Approved Budget (Línea Base)
  -> Schedule (Cronograma + Asignaciones)
  -> Purchase Orders / Work Orders (Costo Comprometido)
  -> Ejecución en Campo (Daily Logs + Time Tracking + Change Orders)
  -> Invoicing & Vendor Bills (Costo Real + QuickBooks)
```

### Paso 1: Lead y CRM (Preventa)
* Llega un prospecto y se crea un **Customer** + un **Job** en estado de *Lead*.
* Se registran datos de la propiedad, origen del lead y tareas de seguimiento (con automatizaciones para asignar vendedor o enviar correos).

### Paso 2: Estimación y Propuesta (*Estimate -> Proposal*)
* Desde un **Cost Catalog** centralizado (materiales, mano de obra, subcontratos, con costo unitario y margen/markup) o usando plantillas e IA, se arma el **Budget** agrupado por *Cost Groups / Cost Codes*.
* De ese presupuesto se genera una **Proposal** comercial ocultando costos internos.
* El cliente entra a su **Customer Portal**, elige acabados/opciones (*Selections & Allowances*) y **firma electrónicamente** el contrato.

### Paso 3: Línea Base Financiera (*Approved Budget*)
* Al firmarse la propuesta, el presupuesto queda como **línea base** de la obra.
* Se miden en tiempo real tres columnas por partida:
  1. **Estimado / Presupuestado** (meta de costo y venta).
  2. **Comprometido** (*Committed Costs*: lo pedido con orden de compra).
  3. **Real / Ejecutado** (*Actual Costs*: facturas pagadas + horas registradas).

### Paso 4: Planeación y Cronograma (*Schedule*)
* Se aplica una plantilla de **Schedule** (fases, tareas y dependencias) al proyecto.
* Se asignan responsables internos y **subcontratistas** (quienes ven sus fechas y tareas gratis desde el **Vendor Portal**).

### Paso 5: Compras y Subcontratación (*Purchase Orders & Work Orders*)
* Desde las líneas del presupuesto aprobado se emiten **Purchase Orders (PO)** a proveedores o **Work Orders** a subcontratistas.
* Apenas se aprueba la PO, se suma como **costo comprometido**, permitiendo detectar sobrecostos *antes* de que llegue la factura.
* También permite solicitar cotizaciones (*Bid Requests*) y convertir la ganadora en PO.

### Paso 6: Ejecución en Campo (*Daily Logs, Time Tracking y Change Orders*)
* **Bitácora diaria:** Fotos/videos (con anotaciones/markup encima), clima y notas desde la app móvil; visibilidad selectiva en el portal del cliente.
* **Control de horas:** Registro de horas (*Time Tracking*) por tarea o código de costo, alimentando el costo real de mano de obra.
* **Órdenes de Cambio (*Change Orders*):** Ligadas al presupuesto; al firmarse en línea por el cliente, actualizan automáticamente contrato, presupuesto y cronograma.

### Paso 7: Facturación, Cobros y Contabilidad (*Invoicing & Job Costing*)
* **Cobro al cliente (*Customer Invoices*):** Facturas por hitos, porcentaje de avance o calendario (incluyendo *AIA billing*) con pago en línea (tarjeta/ACH).
* **Pago a proveedores (*Vendor Bills*):** Cruce de facturas entrantes contra las **PO** emitidas.
* **Sincronización contable:** Doble vía con **QuickBooks** (clientes, proveedores, facturas, pagos y horas) para cerrar el reporte de rentabilidad real (**Job Costing / WIP**).

---

## 4. Ventajas Diferenciadoras de ObraFlow frente a JobTread

1. **Especialización tributaria y operativa LATAM:** Cálculo nativo de **AIU vs. IVA general**, integración natural con flujo de WhatsApp y operación en obra sin conectividad (*local-first*).
2. **Módulo de Diseño Técnico + 3D + Despiece:** Levantamiento de espacios en milímetros, puntos hidráulicos/eléctricos, modelos 3D `.glb`, listas de corte y conversión directa a presupuesto. JobTread no ofrece esto de forma nativa.
3. **Ergonomía de campo (*Operate Mode*):** Diseñado para uso con una mano bajo sol directo, botones >= 48 dp, compresión local de recibos (< 800 KB) y enmascaramiento estricto de márgenes para el residente.

---

## 5. Brechas y Oportunidades de Evolución

1. **Órdenes de Compra (PO) y Portal de Subcontratistas:** Pasar de registrar gastos *a posteriori* a controlar el ciclo **comprometido vs. ejecutado** (emitir PO, recibir cotizaciones/facturas y validar entregas).
2. **Cobros online y Contabilidad local:** En lugar de QuickBooks/AIA, integrar pasarelas regionales (Wompi/PSE/MercadoPago) y exportación/sincronización con contabilidad local (Siigo, Alegra, World Office) / facturación electrónica DIAN.
3. **Time Tracking de cuadrillas:** Check-in o registro de horas en obra para precisar el costo de mano de obra sin depender solo de recibos manuales.
4. **Asistencia con IA en presupuestos:** Sugerencia automática de partidas a partir del catálogo maestro y los espacios de diseño.
5. **Markup sobre fotos en bitácora:** Permitir rayar o señalar detalles directamente sobre fotografías de obra.
