# SPECIFICATION: HU-14
# Registro Rápido de Gastos de Obra con Cámara Nativa

@modulo: Módulo 3 - Control de Costos y Órdenes de Cambio
@id: HU-14
@rol: Residente de Obra / Maestro de Obra
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/expenses/new.tsx
@hardware: expo-image-picker, expo-image-manipulator
@reglas_negocio: RN-003, RN-006

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Residente o maestro de obra en campo
QUIERO: Registrar una compra de materiales o pago de jornal tomándole foto a la factura física desde mi celular e ingresando el monto en 3 toques
PARA: Mantener la contabilidad de costos al día sin acumular recibos de papel en obra.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Flujo Táctil Rápido:
    - Botón de disparo directo a la cámara nativa con `expo-image-picker`.
    - Soporte obligatorio de foto de recibo (RN-003): no se permite registrar un gasto sin foto.
    - Compresión automática forzada $<800\text{ KB}$ (RN-006) para optimizar almacenamiento y red móvil.
2.2 Imputación por Capítulo:
    - Selector táctil de capítulo del presupuesto para asociar el egreso.
2.3 Aislamiento de Margen:
    - El residente solo ve nombres técnicos de capítulos, nunca precios de venta al cliente.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el residente está en la ferretería
Cuando pulsa "Tomar Foto con Cámara" y captura el recibo de compra
Entonces la foto se optimiza a menos de 800 KB
Y al ingresar el monto de $150,000, concepto y capítulo "Mampostería"
Y pulsar "Imputar Gasto a Obra"
Entonces el gasto queda registrado en la base local del teléfono
Y se incrementa el gasto acumulado del capítulo correspondiente.
```
