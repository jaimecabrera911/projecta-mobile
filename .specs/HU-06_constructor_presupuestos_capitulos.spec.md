# SPECIFICATION: HU-06
# Constructor Jerárquico de Presupuestos por Capítulos

@modulo: Módulo 1 - Presupuestos y Catálogo
@id: HU-06
@rol: Dueño de Constructora / Estimador Senior
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/budgets/[id].tsx
@store: src/stores/budget-store.ts
@calculo: src/lib/budget-math.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Dueño de empresa contratista o estimador senior
QUIERO: Armar presupuestos organizados en capítulos y partidas, insertando insumos desde el catálogo con cantidades y márgenes
PARA: Presentar una oferta estructurada al cliente y controlar la rentabilidad neta del proyecto.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Acordeón de Capítulos:
    - Tarjetas colapsables por capítulo con indicador de partidas y botón `+ Partida`.
2.2 Modal de Inserción desde Catálogo:
    - Píldoras horizontales de selección rápida de insumos.
    - Campos de entrada para `Cantidad`, `Unidad`, `Costo Interno` y `% Margen`.
2.3 Panel de Totales Flotante:
    - Desglose de Costo Directo, Subtotal de Venta, Impuestos y Gran Total.
    - Protección de margen: si el rol activo es `resident`, los valores financieros quedan enmascarados con escudo de privacidad.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el contratista edita un presupuesto con esquema IVA en "src/app/budgets/[id].tsx"
Cuando agrega la partida "Pintura Vinilo Tipo 1" con cantidad 50 m2, costo $12,500 y margen 25%
Entonces el precio de venta unitario se calcula en $15,625
Y el subtotal de venta para esa partida se fija en $781,250
Y la tarjeta resumen actualiza el costo directo y precio total en tiempo real.

Dado que el presupuesto usa el esquema AIU (predeterminado)
Cuando agrega la misma partida
Entonces el margen por partida no se aplica y la partida se presenta a $12,500 por unidad ($625,000)
Y la ganancia se liquida con Administración, Imprevistos y Utilidad sobre el costo directo (HU-07).
```
