# SPECIFICATION: HU-07
# Selector de Esquema Fiscal Transparente (IVA vs AIU LATAM)

@modulo: Módulo 1 - Presupuestos y Catálogo
@id: HU-07
@rol: Contratista / Estimador
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/budgets/[id].tsx
@motor_tributario: src/lib/budget-math.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista en Colombia y Latinoamérica
QUIERO: Alternar en un solo toque entre el régimen general de IVA o el esquema AIU (Administración, Imprevistos, Utilidad con IVA sobre Utilidad)
PARA: Cotizar de forma legal y matemáticamente correcta los contratos civiles de obra.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Selector de Esquema:
    - Selector táctil de chips: *Esquema AIU* vs *Régimen IVA General*.
2.2 Parámetros AIU Predeterminados:
    - Administración: 10%
    - Imprevistos: 5%
    - Utilidad: 5%
    - IVA sobre Utilidad: 19%
2.3 Desglose Didáctico:
    - Caja informativa que muestra el cálculo: en AIU el IVA aplica única y exclusivamente sobre el renglón de Utilidad.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado un presupuesto con Costo Directo de $10,000,000 COP
Cuando el contratista selecciona el esquema "AIU" (Admin 10%, Imprevistos 5%, Utilidad 5%, IVA 19%)
Entonces la Administración se liquida en $1,000,000
Y los Imprevistos en $500,000
Y la Utilidad en $500,000
Y el IVA sobre Utilidad se calcula en $95,000
Y el valor total del contrato se liquida exactamente en $12,095,000 COP.
```
