# SPECIFICATION: HU-03
# Tablero Kanban Visual y Táctil de Oportunidades

@modulo: Módulo 0 - CRM Comercial y Pre-Venta
@id: HU-03
@rol: Administrador / Dueño / Contratista General
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/index.tsx
@store: src/stores/lead-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Administrador o contratista general
QUIERO: Visualizar el embudo de ventas en etapas ordenadas con la suma monetaria proyectada y filtros táctiles
PARA: Conocer el volumen del pipeline y dar seguimiento comercial rápido a las cotizaciones.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Selector de Etapas en Móvil:
    - Barra horizontal de chips táctiles:
      [Todos] [Nuevos] [Visita] [En Presupuesto] [Propuesta] [Ganadas]
    - Conteo numérico de prospectos por chip.
2.2 Tarjetas de Oportunidad (Lead Cards):
    - Nombre del cliente en tipografía destacada.
    - Insignia de tipo de proyecto (*Cocina*, *Baño*, *Remodelación Total*).
    - Presupuesto estimado en verde esmeralda formatMoney.
    - Botón de acción hacia Visita Técnica (`/leads/[id]/visit`).

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que tengo prospectos en diferentes fases del embudo comercial
Cuando toco el chip de filtro "Visita"
Entonces la lista presenta de forma instantánea solo los leads con visita agendada
Y la cabecera muestra el valor acumulado en pipeline y total de prospectos activos.
```
