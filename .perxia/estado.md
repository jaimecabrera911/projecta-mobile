# Estado

Implementado Kanban SVAR predeterminado con Gantt alternativo, subtareas y orden persistido. La API de cronograma y la migración 0020 se actualizaron; 0020 se aplicó a neondb de pruebas con respaldo previo de la estructura y tabla vacía.

El Kanban del cronograma usa encabezados por estado con icono y contador, tarjetas amplias y estados vacíos inspirados en el referente visual aprobado; al abrirlas se gestionan las subtareas con el padre fijado. El backend que estaba activo en el puerto 3000 corresponde a una versión anterior que aún exige capítulo; debe reiniciarse con el código actual.

El avance de una tarea con subtareas es el promedio redondeado de ellas al consultar; sin subtareas conserva su avance manual. El resumen promedia tareas raíz. Se retiró el panel de movimiento sin arrastrar; los movimientos siguen siendo optimistas y se confirman con el servidor. Las tarjetas se pueden arrastrar entre columnas en Web; se retiró el control inferior «Cambiar estado». El formulario de alta/edición incluye TinyMCE local en modo inline para descripción, con la barra fija dentro del editor y la misma cabecera visual del detalle Kanban; las subtareas mantienen fijo su padre. En móvil (<720 px) las columnas se apilan, sin scroll horizontal ni columnas vacías laterales. Reiniciar el backend para activar el cálculo.

Pendiente: verificar CRUD, cálculo y movimientos con PostgreSQL y sesión autenticada, y en Android/iOS. La prueba aislada contra el pooler no pasó por search_path. El gate global sigue bloqueado por el error preexistente del portal y deriva de Expo.
