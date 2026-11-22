# SPECIFICATION: HU-13
# Matriz Financiera en Vivo de Presupuesto vs Real (Job Costing)

@modulo: Módulo 3 - Control de Costos y Órdenes de Cambio
@id: HU-13
@rol: Administrador / Dueño / Contratista General
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/costing.tsx
@store: src/stores/costing-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general o dueño de empresa
QUIERO: Un panel de control en tiempo real que compare por capítulo el presupuesto meta, los costos reales ejecutados y el saldo disponible
PARA: Detectar sobrecostos a tiempo y proteger el margen de ganancia de la obra.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Tarjetas de Indicadores Clave (KPIs):
    - Presupuesto Meta Total.
    - Costo Real Ejecutado (acumulado de compras y recibos).
    - Saldo Disponible (Presupuesto - Gastado).
    - Porcentaje de Utilización presupuestal.
2.2 Semáforo Financiero:
    - 🟢 Normal: Consumo menor a 85%.
    - 🟡 Advertencia: Consumo entre 85% y 99.9%.
    - 🔴 Peligro / Sobrecosto: Consumo igual o superior al 100%.
2.3 Enmascaramiento de Seguridad (RN-001):
    - Si el usuario activo es `resident`, los valores financieros y márgenes se ocultan automáticamente.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado un proyecto en ejecución con presupuesto de $9,540,000 COP
Y gastos acumulados por $4,030,000 COP
Cuando se registra un nuevo gasto de compra por $345,000 COP
Entonces el costo real ejecutado sube a $4,375,000 COP
Y el saldo disponible se reduce inmediatamente
Y la barra de avance del capítulo actualiza su porcentaje y color semafórico.
```
