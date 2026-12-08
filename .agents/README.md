# Catálogo del Equipo de Agentes (.agents)
## ObraFlow Mobile — Plataforma de Gestión de Obras y Presupuestos (Expo SDK 58)

Este directorio contiene las definiciones formales y responsabilidades del equipo de subagentes especializados que operan sobre la aplicación móvil:

| Agente | Archivo de Especificación | Rol Principal en Expo |
| :--- | :--- | :--- |
| **Desarrollador** | [developer-agent.md](developer-agent.md) | Implementación de pantallas en Expo Router, componentes UI con [Tamagui](https://tamagui.dev/docs/intro/introduction), estado con Zustand + AsyncStorage y módulos nativos. |
| **Pruebas / QA** | [qa-tester-agent.md](qa-tester-agent.md) | Validación sistemática de los criterios de aceptación Gherkin (`.specs/*.spec.md`), edge cases, compresión de fotos y `testID`. |
| **Auditor UX/UI** | [ux-ui-reviewer-agent.md](ux-ui-reviewer-agent.md) | Auditoría de diseño con la skill `impeccable`, Operate Mode móvil, Thumb Zone y ergonomía de obra bajo luz solar. |

---

## Flujo de Trabajo Colaborativo (Tríada de Desarrollo Móvil)
1. **Fase 1 - Implementación (Developer):** `developer-agent` construye la funcionalidad o pantalla siguiendo la especificación técnica en `.specs/HU-XX_*.spec.md` y los estándares de Expo Router.
2. **Fase 2 - Aseguramiento de Calidad (QA):** `qa-tester-agent` somete la implementación a pruebas funcionales, verifica `testID`, valida la compresión de imágenes ($<800\text{ KB}$) y comprueba los tipos con `npx tsc --noEmit`.
3. **Fase 3 - Auditoría de Diseño Impeccable (UX/UI):** `ux-ui-reviewer-agent` audita el cumplimiento de la directiva *Operate Mode*, áreas táctiles $\ge 48\times 48\text{ dp}$, contraste solar y fidelidad de tokens de [DESIGN.md](../DESIGN.md).
