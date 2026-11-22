# SPECIFICATION: HU-15
# Cotización y Firma de Órdenes de Cambio (Adicionales)

@modulo: Módulo 3 - Control de Costos y Órdenes de Cambio
@id: HU-15
@rol: Contratista / Cliente
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/change-orders/new.tsx
@regla_negocio: RN-002

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general
QUIERO: Crear órdenes de cambio con su justificación técnica, costo interno y precio al cliente cuando se solicite un trabajo adicional en obra
PARA: Blindar legalmente el cobro de todos los adicionales y evitar discusiones al liquidar el proyecto.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Formulario de Creación de Adicional:
    - Título del trabajo adicional.
    - Justificación y alcance técnico.
    - Capítulo afectado del presupuesto.
    - Costo interno vs. Precio de venta al cliente.
2.2 Estado y Aprobación:
    - Se crea con estado `pending_signature`.
    - Al aprobarse en el portal del cliente, incrementa automáticamente el valor total contratado y el presupuesto vigente del capítulo.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado un proyecto en ejecución
Cuando el contratista crea una orden de cambio por $680,000 COP
Entonces queda registrada con estado "Pendiente Firma"
Y al ser aprobada por el cliente
Entonces el valor total del proyecto se incrementa automáticamente
Y el presupuesto del capítulo asociado se expande por el costo del adicional.
```
