# SPECIFICATION: HU-11
# Firma Electrónica Táctil sin Contraseña para el Cliente

@modulo: Módulo 2 - Propuestas Comerciales y Firma
@id: HU-11
@rol: Cliente Final / Contratista
@prioridad: Must Have (P0)
@plataforma: Expo SDK 58 (React Native)
@ruta_expo: src/app/proposals/[id].tsx
@store: src/stores/budget-store.ts

--------------------------------------------------------------------------------
## 1. NARRATIVA DE USUARIO
--------------------------------------------------------------------------------
COMO: Cliente final o contratista en obra
QUIERO: Revisar la propuesta comercial y firmar con mi dedo en la pantalla del celular
PARA: Aprobar formalmente el contrato de obra sin necesidad de imprimir ni escanear documentos.

--------------------------------------------------------------------------------
## 2. ESPECIFICACIÓN UX/UI Y ERGONOMÍA MÓVIL
--------------------------------------------------------------------------------
2.1 Lienzo de Firma Táctil:
    - Recuadro táctil demarcado con borde punteado y guía de trazo.
    - Confirmación visual de firma con botón para reiniciar ("Borrar y volver a firmar").
2.2 Datos de Certificación Legal:
    - Campo de Nombre Completo del firmante.
    - Campo de Cédula o Documento de Identidad (Cédula de Ciudadanía / NIT).
    - Checkbox de aceptación de términos y especificaciones.
2.3 Sello Digital Criptográfico:
    - Registro de timestamp UTC certificado, datos del firmante y estado inmutable.

--------------------------------------------------------------------------------
## 3. CRITERIOS DE ACEPTACIÓN (GHERKIN)
--------------------------------------------------------------------------------
```gherkin
Dado que el cliente está en la pantalla de propuesta en su teléfono móvil
Cuando ingresa su nombre, número de documento, traza su firma y acepta los términos
Y presiona "Firmar y Aprobar Propuesta"
Entonces la propuesta pasa al estado "approved"
Y se genera el sello conmemorativo de firma con la fecha y hora
Y el presupuesto queda congelado como Línea Base Contractual.
```
