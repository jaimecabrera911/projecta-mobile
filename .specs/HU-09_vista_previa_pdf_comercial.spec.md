# SPECIFICATION: HU-09
# Vista Previa y PDF Comercial con Protección de Márgenes

@modulo: Módulo 2 - Propuestas Comerciales y Firma
@id: HU-09
@rol: Contratista / Cliente
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/proposals/[id].tsx
@servicio_pdf: src/lib/pdf-service.ts
@hardware: expo-print, expo-sharing

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general
QUIERO: Generar un documento formal en PDF que presente el alcance técnico y precios de venta al cliente, ocultando rigurosamente mis costos directos internos y márgenes
PARA: Compartir una cotización transparente y profesional por WhatsApp o correo sin filtrar información confidencial.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Generación Determinista de PDF:
    - Renderizado HTML/CSS determinista con `expo-print` (`printToFileAsync`).
    - Hoja formal ejecutiva con encabezado de la constructora, desglose por capítulos y términos de pago.
2.2 Compartición Nativa:
    - Apertura del selector nativo de compartir (`expo-sharing`) para enviar por WhatsApp, AirDrop o correo.
2.3 Blindaje de Datos:
    - En ninguna parte del documento generado se incluyen las columnas `unit_cost_internal` ni `margin_percentage`.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el usuario pulsa "Descargar Propuesta Comercial (PDF Formal)"
Cuando el servicio de PDF procesa el documento
Entonces se genera el archivo PDF en el almacenamiento local del dispositivo
Y el documento contiene únicamente las columnas "Ítem", "Cantidad", "Unidad", "Precio Unitario" y "Total"
Y se abre el menú nativo para compartir el PDF por WhatsApp o guardarlo en el teléfono.
```
