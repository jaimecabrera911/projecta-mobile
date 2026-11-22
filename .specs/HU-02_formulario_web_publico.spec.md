# SPECIFICATION: HU-02
# Formulario de Captación y Enlace de Prospectos

@modulo: Módulo 0 - CRM Comercial y Pre-Venta
@id: HU-02
@rol: Dueño / Cliente Web
@prioridad: Should Have (P1)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/index.tsx
@store: src/stores/lead-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Dueño de empresa constructora
QUIERO: Que los prospectos entrantes desde enlaces de redes sociales o formularios públicos se integren de forma inmediata al CRM móvil
PARA: Gestionar oportunidades sin tener que transcribir datos de WhatsApp o correos.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Visualización en CRM:
    - Tarjeta de prospecto con distintivo de origen (`Badge` secundario).
    - Conteo de fotos adjuntas cargadas por el prospecto.
2.2 Acciones Inmediatas:
    - Botón de 1 toque para abrir WhatsApp (`Linking.openURL`) con mensaje de bienvenida prellenado.
    - Botón de llamada telefónica directa.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que un prospecto envía su solicitud desde un canal digital
Cuando el contratista abre la app Expo en la pestaña "CRM / Leads"
Entonces la tarjeta aparece en la columna "Nuevo Lead"
Y muestra el número de teléfono con botón directo a WhatsApp
Y al presionar "WhatsApp", se abre la aplicación de mensajería con el contacto listo para chatear.
```
