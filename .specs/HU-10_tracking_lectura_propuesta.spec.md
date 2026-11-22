# SPECIFICATION: HU-10
# Tracking de Lectura de la Propuesta

@modulo: Módulo 2 - Propuestas Comerciales y Firma
@id: HU-10
@rol: Dueño / Asesor Comercial
@prioridad: Should Have (P1)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/(tabs)/index.tsx
@store: src/stores/budget-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Dueño de constructora o asesor de ventas
QUIERO: Saber cuándo la propuesta ha sido enviada, abierta o firmada por el cliente
PARA: Hacer seguimiento comercial en el momento oportuno e impulsar el cierre del contrato.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Estados de la Propuesta:
    - `draft`: En elaboración por el contratista.
    - `sent`: Enviada al cliente vía enlace seguro.
    - `approved`: Firmada electrónicamente por el cliente.
2.2 Indicadores en CRM:
    - Insignias de estado con colores semánticos (*Borrador*, *Enviada*, *Aprobada*).

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado un presupuesto vinculado a un cliente en etapa "Propuesta Enviada"
Cuando el cliente accede y firma la propuesta
Entonces el estado del presupuesto cambia a "approved"
Y la tarjeta en el CRM actualiza su estado con insignia de éxito verde.
```
