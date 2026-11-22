# SPECIFICATION: HU-16
# Cronograma Táctil de Hitos de Obra (Línea de Tiempo Móvil)

@modulo: Módulo 4 - Cronograma y Bitácora
@id: HU-16
@rol: Residente de Obra / Contratista
@prioridad: Should Have (P1)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/schedule.tsx
@store: src/stores/task-schedule-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Residente de obra o contratista
QUIERO: Una línea de tiempo vertical táctil de tareas e hitos asociados a capítulos de obra con fechas y estados de avance
PARA: Coordinar a los maestros y cuadrillas sin la complejidad excesiva de diagramas de Gantt pesados de escritorio.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Línea de Tiempo Vertical Nativa:
    - Nodos conectores con estado: *Pendiente* (borde gris), *En Progreso* (naranja), *Completada* (verde con check).
    - Fechas de inicio y entrega claramente legibles.
2.2 Actualización Rápida en 1 Toque:
    - Píldoras de avance instantáneo: `[0%] [25%] [50%] [75%] [100%]`.
    - Al tocar 100%, la tarea pasa automáticamente a estado `completed`.
2.3 Barra de Avance Global:
    - Porcentaje consolidado de ejecución de la obra activa en cabecera.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el residente consulta el cronograma de la obra activa
Cuando pulsa el chip "75%" en la tarea "Estructuración de Drywall"
Entonces la barra de progreso se actualiza de inmediato al 75%
Y el estado pasa a "En Progreso"
Y el indicador de avance general de la obra recalcula su promedio.
```
