# SPECIFICATION: HU-17
# Bitácora Diaria de Obra con Fotos y Clima (Daily Logs)

@modulo: Módulo 4 - Cronograma y Bitácora
@id: HU-17
@rol: Residente de Obra en Campo
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/daily-logs.tsx
@hardware: expo-image-picker, expo-image-manipulator

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Residente de obra en el sitio
QUIERO: Publicar entradas diarias documentando el clima, personal activo (oficiales + ayudantes), horas de paro y fotografías de avance
PARA: Mantener una memoria histórica irrefutable de la ejecución del proyecto y proteger a la empresa ante controversias.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Selector de Clima en 1 Toque:
    - Chips grandes: ☀️ *Soleado*, 🌧️ *Lluvioso*, ☁️ *Nublado*.
    - Si se marca lluvioso, solicita registrar horas de paro y causa de la interrupción.
2.2 Conteo de Cuadrilla:
    - Entradas numéricas para `Oficiales` y `Ayudantes` con suma automática del total de trabajadores.
2.3 Galería de Fotos y Lightbox:
    - Captura con cámara nativa o selección de galería con compresión $<800\text{ KB}$.
    - Vista previa ampliable a pantalla completa con visor lightbox.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el residente finaliza la jornada laboral en la obra
Cuando selecciona clima "Soleado", registra 3 oficiales y 2 ayudantes y adjunta 2 fotos
Y presiona "Guardar Entrada en Bitácora"
Entonces la entrada se publica en el feed cronológico con la fecha actual
Y muestra el desglose de cuadrilla y las imágenes optimizadas.
```
