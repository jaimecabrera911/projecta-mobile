# SPECIFICATION: HU-08
# Biblioteca y Gestión de Plantillas de Presupuestos

@modulo: Módulo 1 - Presupuestos y Catálogo
@id: HU-08
@rol: Contratista General / Estimador
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/budgets.tsx
@store: src/stores/budget-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general o estimador senior
QUIERO: Guardar y reutilizar plantillas de presupuestos para proyectos típicos (remodelación de baño, cocina integral, pintura)
PARA: Generar cotizaciones completas en menos de 5 minutos sin volver a crear capítulos ni partidas.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Presupuestos y Plantillas Base:
    - Cada presupuesto aprobado puede servir como base para nuevos prospectos.
    - Conservación del esquema impositivo (IVA o AIU) y los márgenes predeterminados.
2.2 Acciones Rápidas:
    - Duplicación de presupuesto para un nuevo cliente.
    - Edición de cantidades sobre las partidas heredadas.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el contratista tiene un presupuesto base "Remodelación Apto 502 Chicó"
Cuando crea un nuevo presupuesto heredando los capítulos de la plantilla
Entonces se generan identificadores únicos de partidas
Y se mantienen las configuraciones tributarias (AIU) y los márgenes comerciales
Y el contratista puede personalizar inmediatamente las cantidades para el nuevo cliente.
```
