# SPECIFICATION: HU-19
# Portal Móvil Consolidado del Cliente sin Contraseña

@modulo: Módulo 5 - Portal del Cliente y Cobros
@id: HU-19
@rol: Cliente Final
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/portal/[id].tsx
@store: src/stores/project-store.ts, src/stores/costing-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Propietario del inmueble en remodelación (cliente final)
QUIERO: Abrir un enlace directo seguro en mi celular sin crear contraseñas para ver mi saldo, aprobar trabajos adicionales y consultar fotos de avance
PARA: Estar informado con total transparencia del progreso de mi obra.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Acceso Directo por Enlace:
    - Vista móvil limpia sin login obligatorio.
2.2 Navegación en 3 Pestañas Claras:
    - 💳 **Finanzas:** Estado de cuenta, total contratado, valor abonado y saldo pendiente.
    - 📝 **Documentos:** Contrato y Órdenes de Cambio pendientes con botón de firma en 1 toque.
    - 📸 **Avance:** Galería cronológica de fotos autorizadas de la bitácora.
2.3 Banner de Alerta de Adicionales:
    - Si existen adicionales pendientes, se muestra una alerta superior en color ámbar para guiar la aprobación.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el cliente abre el enlace de su portal en su celular
Cuando navega a la pestaña "Finanzas"
Entonces visualiza en tipografía grande el saldo pendiente por pagar
Y al tocar la pestaña "Avance" observa las fotos autorizadas de la obra
Y al tocar "Firmar y Aprobar" en una orden de cambio, el adicional queda formalizado.
```
