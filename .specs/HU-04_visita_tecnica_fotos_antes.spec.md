# SPECIFICATION: HU-04
# Ficha de Visita Técnica y Galería de Fotos del Antes

@modulo: Módulo 0 - CRM Comercial y Pre-Venta
@id: HU-04
@rol: Contratista / Tasador Técnico
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/leads/[id]/visit.tsx
@hardware: expo-image-picker, expo-image-manipulator

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista o estimador técnico
QUIERO: Abrir la oportunidad en el teléfono durante la inspección en el inmueble, anotar datos de acceso y tomar fotos del estado inicial antes de demoler
PARA: Fundamentar el presupuesto con evidencia gráfica y evitar disputas posteriores con el cliente.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Disparo de Cámara y Compresión Forzada:
    - Integración con `expo-image-picker` (`launchCameraAsync`).
    - Compresión obligatoria en el cliente con `expo-image-manipulator` (resolución máxima 1200px, JPEG calidad 0.7, peso garantizado $<800\text{ KB}$).
2.2 Clasificación por Áreas:
    - Chips de categorización táctil: *Cocina*, *Baño*, *Pisos*, *Fachada*, *General*.
2.3 Visualización en Cuadrícula:
    - Galería en cuadrícula 2x2 con insignia de área superpuesta.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el contratista está realizando una visita técnica en el inmueble
Cuando selecciona el área "Cocina" y pulsa "Cámara en Sitio"
Entonces se activa la cámara nativa del dispositivo
Y al confirmar la toma, la imagen se comprime automáticamente a menos de 800 KB
Y se inserta en la galería del levantamiento con la etiqueta "Cocina"
Y las notas técnicas quedan guardadas en el store del lead.
```
