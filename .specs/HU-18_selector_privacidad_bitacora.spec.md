# SPECIFICATION: HU-18
# Selector de Privacidad en Bitácora (Visible Cliente: Sí/No)

@modulo: Módulo 4 - Cronograma y Bitácora
@id: HU-18
@rol: Contratista / Residente de Obra
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/daily-logs.tsx
@regla_negocio: RN-007

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general o residente de obra
QUIERO: Marcar con un interruptor claro si cada entrada de bitácora y sus fotos son públicas para el cliente o de uso interno confidencial
PARA: Compartir avances de calidad con el cliente sin exponer incidentes técnicos internos, disputas con proveedores o notas delicadas.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Interruptor de Privacidad (RN-007):
    - Checkbox / Toggle táctil: *"Visible para el Cliente en su Portal"*.
2.2 Distintivos Visuales en el Muro:
    - Entradas públicas: Insignia verde con icono `eye-outline` *"Visible Cliente"*.
    - Entradas privadas: Insignia azul con icono `eye-off-outline` *"Uso Interno"*.
2.3 Aislamiento en el Portal del Cliente:
    - El portal (`src/app/portal/[id].tsx`) filtra estrictamente `logs.filter(l => l.visible_to_client)`.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el residente registra una entrada de bitácora sobre una tubería rota
Cuando desmarca la opción "Visible para el Cliente"
Entonces la publicación queda guardada con la insignia "Uso Interno"
Y al consultar el Portal del Cliente, dicha entrada y sus fotos no aparecen en la galería.
```
