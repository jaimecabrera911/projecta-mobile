# SPECIFICATION: HU-20
# Registro de Anticipos y Emisión de Estado de Cuenta PDF

@modulo: Módulo 5 - Portal del Cliente y Cobros
@id: HU-20
@rol: Administrador / Dueño / Contratista General
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/portal/[id].tsx
@servicio_pdf: src/lib/pdf-service.ts
@hardware: expo-print, expo-sharing

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general o administrador
QUIERO: Registrar los anticipos o abonos bancarios recibidos del cliente y generar un estado de cuenta en PDF para compartirlo por WhatsApp
PARA: Mantener claridad contable, evitar controversias sobre pagos y cobrar oportunamente los hitos de entrega.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Registro Rápido de Pagos:
    - Modal de registro con monto monetario, fecha y método de pago (Transferencia, Consignación, Efectivo).
    - Recálculo inmediato del saldo pendiente en pantalla.
2.2 Estado de Cuenta Oficial en PDF:
    - Generación nativa con `expo-print` (`exportAccountStatementPdf`).
    - Hoja membretada con total contratado, abonos históricos con fecha y saldo por pagar.
    - Compartición nativa con `expo-sharing` para enviar directamente por WhatsApp al cliente.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado un proyecto con un saldo pendiente de $7,850,000 COP
Cuando el contratista registra un abono de $3,500,000 por Transferencia Bancaria
Entonces el saldo pendiente se reduce inmediatamente a $4,350,000 COP
Y al pulsar "Descargar Estado de Cuenta (PDF)"
Entonces se compila el PDF oficial y se abre el menú nativo para compartirlo con el cliente.
```
