# SPECIFICATION: HU-05
# Catálogo Maestro de Insumos con Búsqueda y Filtros

@modulo: Módulo 1 - Presupuestos y Catálogo
@id: HU-05
@rol: Estimador / Dueño / Contratista General
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/budgets.tsx (Pestaña Catálogo)
@store: src/stores/catalog-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Estimador o contratista general
QUIERO: Un banco reutilizable de materiales, mano de obra, equipos y subcontratos con sus costos unitarios base, con buscador en vivo y filtros por categoría
PARA: No escribir desde cero cada actividad e insertar partidas en segundos en los presupuestos.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Buscador y Filtros:
    - Barra de búsqueda predictiva con icono de limpieza en 1 toque.
    - Chips de categorías: *Todos*, *Materiales*, *Mano de Obra*, *Equipos*, *Subcontratos*.
2.2 Control de Acceso (RN-001):
    - Si el rol activo es `admin`, se visualiza el costo unitario interno y proveedor sugerido.
    - Si el rol activo es `resident`, los costos unitarios se ocultan para proteger la confidencialidad.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el usuario accede al Catálogo Maestro en la app móvil
Cuando escribe "cemento" en el buscador
Entonces la lista filtra en tiempo real los insumos coincidentes
Y muestra el código ("M-01"), nombre, unidad ("un") y costo unitario
Y al cambiar de rol a "Residente", el costo monetario desaparece de la interfaz.
```
