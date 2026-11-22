# SPECIFICATION: HU-12
# Transición Automática de Propuesta a Obra en Ejecución

@modulo: Módulo 2 - Propuestas Comerciales y Firma
@id: HU-12
@rol: Sistema / Administrador
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/proposals/[id].tsx & src/stores/project-store.ts
@regla_negocio: RN-004

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Administrador o contratista general
QUIERO: Que al aprobarse y firmarse una propuesta, el sistema congele automáticamente el presupuesto y cree el proyecto activo en la lista de obras
PARA: Arrancar de inmediato el control de costos (Job Costing) y evitar modificaciones posteriores a la cotización contractual.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Inmutabilidad de Línea Base (RN-004):
    - El presupuesto firmado pasa a estado `frozen` / `approved`.
    - No se permite editar cantidades ni partidas directamente; cualquier alteración debe tramitarse como Orden de Cambio.
2.2 Creación Automática de Proyecto:
    - `useProjectStore` registra un nuevo proyecto con el nombre, cliente, dirección y valor contratado.
    - El proyecto queda preseleccionado como activo en la cabecera global (`AppHeader`).

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que una propuesta recibe la firma válida del cliente
Cuando se confirma la firma electrónica
Entonces el presupuesto pasa a estado "approved"
Y se crea automáticamente el proyecto en el store de obras activas
Y el usuario puede navegar a la pestaña "Costos Obra" para iniciar el seguimiento financiero.
```
