// Permisos agrupados como los ve la persona: por módulo del menú y con tres niveles.
export type AccessLevel = 'none' | 'view' | 'manage';

export interface RoleModule {
  id: string;
  name: string;
  view: string[];
  manage: string[];
  /** Permisos sensibles del módulo: solo se marcan en el detalle. */
  extra?: string[];
  /** Permisos de otro módulo sin los cuales este no aparece en el menú. */
  requires?: string[];
  labels?: { view: string; manage: string };
}

const pair = (id: string, name: string, key: string): RoleModule => ({ id, name, view: [`${key}.view`], manage: [`${key}.manage`] });

export const ROLE_MODULES: RoleModule[] = [
  {
    id: 'crm',
    name: 'CRM',
    view: ['crm.deals.view', 'crm.activities.view', 'crm.quotes.view', 'crm.surveys.view'],
    manage: ['crm.deals.manage', 'crm.activities.manage', 'crm.quotes.manage', 'crm.surveys.manage'],
  },
  pair('clients', 'Clientes', 'crm.clients'),
  { id: 'projects', name: 'Proyectos', view: ['projects.view'], manage: ['projects.create', 'projects.manage'], extra: ['projects.view_all'] },
  pair('designs', 'Diseño', 'designs'),
  pair('catalog', 'Catálogo', 'catalog'),
  pair('suppliers', 'Proveedores', 'suppliers'),
  { ...pair('budgets', 'Presupuestos', 'budgets'), extra: ['budgets.margins.view'] },
  { ...pair('payments', 'Cobros', 'payments'), extra: ['treasury.manage'] },
  { id: 'schedule', name: 'Cronograma', view: ['schedule.view'], manage: ['schedule.progress', 'schedule.manage'], requires: ['projects.view'] },
  { ...pair('dailylogs', 'Bitácora', 'dailylogs'), requires: ['projects.view'] },
  { id: 'timeclock', name: 'Horas', view: ['timeclock.clock'], manage: ['timeclock.approve'], extra: ['timeclock.costs.view'], labels: { view: 'Marcar', manage: 'Aprobar' } },
  { ...pair('costing', 'Costos', 'costing'), requires: ['projects.view'] },
  { id: 'company', name: 'Empresa y sedes', view: ['tenant.view', 'branches.view'], manage: ['tenant.manage', 'branches.manage'] },
  { id: 'team', name: 'Equipo y roles', view: ['members.view', 'roles.view'], manage: ['members.invite', 'members.update_role', 'members.remove', 'roles.manage'] },
];

export const moduleKeys = (m: RoleModule) => [...m.view, ...m.manage, ...(m.extra ?? [])];

/** `custom`: tiene una combinación que no es ninguno de los tres niveles. */
export function levelOf(m: RoleModule, selected: ReadonlySet<string>): AccessLevel | 'custom' {
  const manage = m.manage.filter((k) => selected.has(k)).length;
  if (manage === m.manage.length && m.view.some((k) => selected.has(k))) return 'manage';
  if (manage > 0) return 'custom';
  return m.view.some((k) => selected.has(k)) ? 'view' : 'none';
}

export function withLevel(m: RoleModule, level: AccessLevel, selected: string[]): string[] {
  const own = new Set(level === 'none' ? moduleKeys(m) : [...m.view, ...m.manage]);
  const next = selected.filter((k) => !own.has(k));
  if (level === 'none') return next;
  const added = [...m.view, ...(level === 'manage' ? m.manage : []), ...(m.requires ?? [])];
  return [...new Set([...next, ...added])];
}

/** Módulos que aparecerán en el menú; mismas reglas que `NavigationSidebar`. */
export function visibleModules(permissions: string[]): string[] {
  const has = (k: string) => permissions.includes(k);
  const project = (k: string) => has('projects.view') && has(k);
  const menu: [string, boolean][] = [
    ['CRM', has('crm.deals.view') || has('crm.activities.view')],
    ['Clientes', has('crm.clients.view')],
    ['Proyectos', has('projects.view')],
    ['Diseño', has('designs.view')],
    ['Catálogos', has('catalog.view') || has('designs.view')],
    ['Presupuestos', has('budgets.view')],
    ['Tesorería', has('payments.view') || has('treasury.manage')],
    ['Cronograma', project('schedule.view')],
    ['Bitácora', project('dailylogs.view')],
    ['Horas', has('timeclock.clock') || has('timeclock.approve')],
    ['Costos', project('costing.view')],
    ['Admin', ['members.view', 'members.invite', 'members.update_role', 'members.remove', 'roles.view', 'roles.manage'].some(has)],
  ];
  return menu.filter(([, visible]) => visible).map(([name]) => name);
}
