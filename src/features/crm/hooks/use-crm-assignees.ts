// src/features/crm/hooks/use-crm-assignees.ts
// Miembros activos que pueden ser responsables de un trato (ventas y administrativa), vía GET /members/assignable.
import { useEffect, useState } from 'react';
import { platformApi, type AssignableMember } from '@/features/platform/api';

export function useCrmAssignees(enabled = true) {
  const [assignees, setAssignees] = useState<AssignableMember[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    platformApi
      .listCrmAssignees()
      .then((res) => {
        if (active) setAssignees(res.data);
      })
      // Sin permiso (sin crm.deals.view) o sin red: el selector simplemente no se muestra.
      .catch(() => {
        if (active) setAssignees([]);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return { assignees };
}
