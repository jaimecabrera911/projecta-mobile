// Responsables de demostracion para el cronograma.
// TODO(responsable): ScheduleTask aun no expone el responsable. Cuando el API lo entregue,
// reemplazar resolveAssigneeName por el nombre real y devolver null si no hay responsable
// (la tarjeta y el detalle ocultan el bloque en ese caso).

const DEMO_RESPONSIBLES = ['Juan Pérez', 'María López', 'Carlos Méndez', 'Ana Ríos'];

export function resolveAssigneeName(taskId: string): string | null {
  let hash = 0;
  for (const char of taskId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return DEMO_RESPONSIBLES[hash % DEMO_RESPONSIBLES.length];
}

export function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}
