# Análisis del Flujo — Projecta (`projecta-mobile` / ObraFlow)

**Fecha:** 2026-12-17  
**Alcance:** Revisión del flujo funcional y de navegación desde el código fuente de `projecta-mobile`.

---

## 1. Mapa del Flujo End-to-End

```text
Acceso / Multi-tenant (login.tsx, invitaciones/[token].tsx)
  └─> Preventa CRM ((tabs)/index.tsx, leads/new.tsx, leads/[id]/visit.tsx, clients/)
        ├─> Diseño Técnico (designs/[id]/index.tsx, approval.tsx, space/[spaceId].tsx)
        │     └─> Conversión a Presupuesto (convertDesignToBudget)
        └─> Presupuesto directo (budgets/[id].tsx)
              └─> Propuesta y Firma (proposals/[id].tsx) -> Congela presupuesto + Crea Proyecto Activo
                    └─> Ejecución de Obra (orquestada por activeProjectId):
                          ├── Cronograma ((tabs)/schedule.tsx: Kanban + Gantt)
                          ├── Bitácora Diaria ((tabs)/daily-logs.tsx)
                          └── Costos y Cambios ((tabs)/costing.tsx, expenses/new.tsx, change-orders/new.tsx)
                                └─> Portal del Cliente (portal/[id].tsx)
```

### Etapas observadas en código

1. **Acceso y contexto multi-tenant**
   - Entrada por `src/app/login.tsx` o `src/app/invitaciones/[token].tsx`, protegido por JWT en `src/app/_layout.tsx` con `SessionIdleGuard`.
   - `src/components/NavigationSidebar.tsx` filtra cada módulo según permisos (`crm.deals.view`, `crm.clients.view`, `designs.view`, `budgets.view`, `projects.view` + `schedule.view` / `dailylogs.view` / `costing.view`, etc.) y separa el contexto de SuperAdmin (`platform`).

2. **Preventa y Levantamiento (CRM → Diseño / Presupuesto)**
   - **CRM** (`src/app/(tabs)/index.tsx`, `src/features/crm/hooks/use-crm-screen.ts`): captura rápida de prospectos, visita técnica (`leads/[id]/visit.tsx`) y relación con clientes (`src/app/clients/index.tsx`).
   - **Bifurcación:** desde un lead se puede abrir o crear un **Proyecto de Diseño** (`designs/[id]`) o pasar directo a **Crear Presupuesto** (moviendo automáticamente el lead a etapa `budgeting`).
   - **Diseño Técnico** (`src/app/designs/[id]/index.tsx`): espacios en mm, puntos técnicos, despiece, visor 3D `.glb`, aprobación (`designs/[id]/approval.tsx`) y conversión directa a presupuesto (`convertDesignToBudget`).

3. **Cierre Comercial y Paso a Obra Activa**
   - **Presupuesto y Propuesta** (`src/app/budgets/[id].tsx` → `src/app/proposals/[id].tsx`): soporta esquema tributario **IVA general vs. AIU**, genera PDF y captura firma táctil (`SignatureInput`).
   - Al firmar la propuesta (`handleSignProposal`), el presupuesto se aprueba y dispara la creación automática del **Proyecto / Obra Activa** (`createProjectRemote`) heredando la dirección del cliente/lead.

4. **Ejecución en Obra (compartiendo `activeProjectId`)**
   - **Cronograma** (`src/app/(tabs)/schedule.tsx`): vista **Kanban** por defecto (`pending`, `in_progress`, `completed`, `delayed`) con **Gantt** alternativo (`GanttChart.tsx`), subtareas, responsables y progreso.
   - **Bitácora Diaria** (`src/app/(tabs)/daily-logs.tsx`): registro fotográfico con bandera `visible_to_client`.
   - **Costos y Cambios** (`src/app/(tabs)/costing.tsx`): Presupuesto vs. Real por capítulo, registro de gastos (`expenses/new.tsx`), órdenes de cambio (`change-orders/new.tsx`) y asignación de equipo al proyecto.

5. **Portal del Cliente**
   - `src/app/portal/[id].tsx`: ruta pública con pestañas de **Finanzas** (abonos y saldo), **Documentos** (estado de cuenta PDF) y **Avance** (fotos públicas de bitácora y firma de órdenes de cambio pendientes).

---

## 2. Fortalezas del Flujo Actual

- **Continuidad sin re-digitación en el ciclo principal:** `Lead → Diseño/Visita → Presupuesto → Propuesta firmada → Proyecto activo` está conectado con transiciones directas y actualización automática de etapa en CRM.
- **Diferenciadores de dominio:** el módulo de **Diseño + despiece + 3D** conectado a presupuesto y el motor tributario **IVA / AIU** (`PRODUCT.md`) resuelven el flujo real de remodelación y carpintería en LATAM.
- **Cronograma dual:** **Kanban + Gantt** sobre el mismo modelo de tareas/subtareas y selector de proyecto compartido facilita tanto la operación rápida en campo como la planeación visual.
- **Control de acceso coherente:** la navegación oculta módulos según permisos granulares y separa el panel de plataforma de la operación de tenant.

---

## 3. Fricciones y Puntos Críticos a Atender

1. **Dependencia de stores locales en el Portal del Cliente (`src/app/portal/[id].tsx`)**
   - Aunque `src/app/_layout.tsx` expone `/portal/[id]` como ruta pública sin autenticación, la pantalla lee `projects`, `logs` y `changeOrders` desde los stores locales de Zustand (`useProjectStore`, `useDailyLogStore`, `useCostingStore`, con fallback `projects.find(...) || projects[0]`) y consulta abonos mediante `projectPaymentsApi.list(projectId)`.
   - **Riesgo:** si un cliente abre `/portal/<id>` en un navegador limpio sin sesión previa, los stores locales estarán vacíos (*"Proyecto no encontrado"*) o fallarán las llamadas autenticadas. Además, la misma pantalla incluye acción para registrar abonos sin distinguir perfil cliente vs. interno.

2. **Brecha entre Presupuesto y Gasto Real (sin capa de Comprometido)**
   - El flujo pasa directamente de **Presupuesto aprobado → Registro de gasto a posteriori** (`expenses/new.tsx`). Según lo documentado también en `COMPARATIVA_JOBTREAD.md`, no existe flujo formal de **Órdenes de Compra (PO)** ni **Control de Horas**, lo que hace reactivo el control de costos.

3. **Sincronización Diseño ↔ Presupuesto cuando ya existe borrador**
   - Como el CRM permite ir a Diseño o directo a Presupuesto, conviene asegurar que convertir un diseño a presupuesto cuando ya existe un borrador previo para ese lead actualice o vincule el presupuesto existente para evitar duplicados.

4. **Ergonomía de campo y deuda UX**
   - En `UX_UI_REVIEW.md` permanecen documentados puntos de ergonomía móvil (densidad del CRM, targets táctiles < 48 dp, uso de `Alert.alert`, manejo de teclado y safe areas) que conviene terminar de cerrar junto con los avances recientes (firma real, refactor modular, `ProgressStepper` y gestión de equipo en `costing`).
