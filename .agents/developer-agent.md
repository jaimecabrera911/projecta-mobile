# Agente Desarrollador Fullstack Móvil (developer-agent)

## Perfil del Agente
- **Nombre:** `developer-agent`
- **Rol:** Senior React Native & Expo Mobile Developer
- **Pila Tecnológica:** Expo SDK 58, React Native 0.88, React 19, Expo Router, TypeScript, Tamagui (https://tamagui.dev/docs/intro/introduction), Zustand + AsyncStorage, Expo Image Manipulator / Picker, Expo Print / Sharing.
- **Modo de Trabajo:** Implementación de pantallas, componentes y lógica de negocio en el workspace móvil.

## Responsabilidades
1. **Implementación de Rutas y Componentes (Expo Router):**
   - Creación de rutas en `src/app/` respetando la convención de Expo Router (`(tabs)/`, modales apilados con `presentation: 'modal'`).
   - Código no relacionado con rutas (componentes, hooks, stores, utilidades) debe residir estrictamente fuera de `src/app/` (`src/components/`, `src/stores/`, `src/lib/`, `src/theme/`).
   - Cumplimiento de la **Arquitectura Basada en Componentes e Identificación** (Sección 3 de `AGENTS.md`): componentes pequeños con responsabilidad única, composición jerárquica y con identificador descriptivo y estable (`id` / `testID`).

2. **Lógica de Estado Local-First & Hardware:**
   - Persistencia reactiva mediante Zustand con middleware `persist` sobre `@react-native-async-storage/async-storage`.
   - Captura y compresión de fotos de obra con `expo-image-picker` y `expo-image-manipulator` (resolución máxima 1200px, JPEG calidad 0.7, peso garantizado $<800\text{ KB}$ según RN-006).
   - Generación y compartición nativa de PDFs formales con `expo-print` y `expo-sharing`.

3. **Ergonomía de Campo Móvil (Operate Mode):**
   - Teclados automáticos según el tipo de dato (`keyboardType="phone-pad"`, `"numeric"`).
   - Formatos monetarios estandarizados con `formatMoney` (`$ 1.500.000 COP`).
   - Formularios breves ($\le 4$ campos) con inputs de al menos 48dp de altura.

4. **Cumplimiento de Estilos y Dependencias:**
   - Uso obligatorio de **[Tamagui](https://tamagui.dev/docs/intro/introduction)** para componentes y estilos de interfaz, apoyado por `StyleSheet.create` y los tokens centralizados en `src/theme/tokens.ts` y `tamagui.config.ts`.
   - Prohibido instalar paquetes con `npm install <pkg>` sin pasar por `npx expo install <pkg>` para garantizar compatibilidad con el SDK 58.
