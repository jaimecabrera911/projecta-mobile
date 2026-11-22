# SPECIFICATION: HU-01
# Captura Rápida de Lead en Campo (< 15 Segundos)

@modulo: Módulo 0 - CRM Comercial y Pre-Venta
@id: HU-01
@rol: Administrador / Dueño / Contratista General
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/leads/new.tsx
@store: src/stores/lead-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Contratista general o dueño de empresa de remodelación
QUIERO: Un botón flotante accesible con el pulgar para registrar un prospecto entrante ingresando únicamente 4 datos básicos
PARA: No perder llamadas ni mensajes de WhatsApp mientras estoy conduciendo o supervisando una obra.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL (OPERATE MODE)
--------------------------------------------------------------------------------
2.1 Disparador:
    - Botón de Acción Flotante (FAB) fijo en esquina inferior derecha (`position: 'absolute', bottom: 20, right: 16`).
    - Dimensiones mínimas: 56x56 dp (área táctil >= 48x48 dp).
    - Icono: `add` (Ionicons), fondo Naranja Seguridad `#F97316`, texto e icono Blanco.

2.2 Modal de Navegación:
    - Presentación en Expo Router: Modal tipo hoja (`presentation: 'modal'`).
    - Foco automático en el primer campo (`Nombre del Cliente`).

2.3 Campos Estrictos (4):
    1. `Nombre del Cliente *`: `autoCapitalize="words"`, obligatorio.
    2. `Teléfono / WhatsApp *`: `keyboardType="phone-pad"`, prefijo `+57` por defecto.
    3. `Dirección o Sector`: Texto libre rápido.
    4. `Tipo de Proyecto`: Selector horizontal de chips táctiles:
       [Remodelación Total] [Cocina] [Baño] [Pintura] [Comercial] [Otro].

2.4 Microinteracciones y Persistencia:
    - Botón "Guardar Prospecto": Spinner durante el guardado.
    - Persistencia en Zustand persistido con `@react-native-async-storage/async-storage`.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el contratista está en cualquier pantalla del CRM
Cuando presiona el botón "+" de captura rápida
Entonces se abre el modal enfocando automáticamente el campo "Nombre"
Y tras completar los datos requeridos y presionar "Guardar Prospecto"
Entonces el registro se crea en menos de 1 segundo en la etapa "Nuevo Lead"
Y el modal se cierra regresando a la pantalla anterior sin recargar.
```
