# Implementación

- Progreso de tareas raíz: la API devuelve el promedio redondeado de las subtareas o el valor manual si no tiene hijas; el cliente recarga tras mutaciones de subtareas y bloquea la edición manual de un padre con hijas. El resumen usa solo raíces; el estado Kanban no cambia automáticamente.
- Formularios del cronograma: alta y edición incorporan el editor TinyMCE local para `description` y envían el campo en POST/PATCH. La creación de subtareas usa el mismo formulario, con el padre bloqueado y sin selector de tipo ni posibilidad de anidar otra subtarea.
- Kanban web: las tarjetas raíz son arrastrables entre columnas; soltar una tarjeta llama al movimiento optimista existente. Se retiró la acción inferior «Cambiar estado» y su hoja asociada.
- Corrección TinyMCE: el editor de descripción usa modo inline sobre un `div` dentro del iframe sandbox, evitando el acceso al documento de un frame interno que generaba `SecurityError` y bloqueaba la escritura. La barra queda persistente dentro del contenedor `#description-toolbar`, en vez de flotar sobre la superficie. El alta ahora muestra cabecera con icono, título y subtítulo como el detalle Kanban.
- Se retiró el panel «Mover o reordenar sin arrastrar». El arrastre se conserva; esta eliminación retira la alternativa accesible de orden manual sin arrastrar.
- Pruebas focalizadas del store y fórmula global pasan; la prueba SQL de integración requiere PostgreSQL de pruebas y no se ejecutó.

- Kanban del cronograma: se actualizó el estilo visual de las cuatro columnas para reflejar el referente aprobado: encabezados con icono, contador por estado, tarjetas amplias con metadatos y progreso, y estados vacíos por columna. Se conserva el arrastre y el bridge de persistencia existentes. Archivos fuente: `scripts/kanban-entry.jsx`, `scripts/kanban.css`; bundle regenerado en `src/components/schedule/kanban-bundle.ts`. El alto de los frames web/nativo subió a 620 para acomodar la nueva composición.
- Movimiento Kanban optimista: `moveTask` aplica localmente el estado y posición antes de esperar el `PATCH`; una respuesta exitosa reemplaza con la respuesta canónica del servidor y un fallo restaura el snapshot previo. Se eliminó la recarga posterior al fallo en la pantalla. La cobertura focalizada comprueba cambio previo a respuesta y rollback.
- Responsive Kanban: bajo 720 px se ocultan los encabezados duplicados, las columnas se apilan verticalmente y se elimina el desplazamiento horizontal. El encabezado nativo de cada columna sigue visible.

- Kanban SVAR local en WebView/iframe para el cronograma; Gantt se conserva como alternativa.
- Contrato ScheduleTask sin `chapterName`, con `position` y movimiento persistido por estado/`beforeId`.
- Puente aislado: iframe web sandbox con verificación de source/origin; WebView nativa sin navegación, red, archivos ni tokens. El host valida mensaje, IDs, proyecto, sesión y permisos antes de mutar.
- Movimientos se confirman con respuesta canónica del servidor; ante fallo se recarga y se informa el error, incluyendo posible migración de cronograma ausente.
- El detalle de una tarjeta raíz muestra sus subtareas y permite agregarlas, editarlas o eliminarlas; el editor conserva fijo el padre al crear desde ese detalle. Detalle, edición y confirmación comparten un modal para no depender de `onDismiss` en Android/web.
- El selector de fechas admite presentación embebida para este modal; la visita de leads conserva la presentación independiente.
- Tarjetas Kanban compactas inspiradas en Trello: toda la tarjeta abre el detalle; edición, eliminación y creación de subtareas permanecen en el detalle. Los estilos del bundle ahora se generan desde `scripts/kanban.css`.
- Prueba focalizada: `npm run test:kanban` valida bundle local, CSP, escape, esquema del puente y reglas de retorno al detalle. Captura sintética web y móvil verificadas; falta comprobar arrastre y flujo autenticado en dispositivos.
