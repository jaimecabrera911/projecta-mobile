const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const { buildSync } = require('esbuild');

const root = process.cwd();

function loadModule(relativePath) {
  const bundled = buildSync({
    entryPoints: [path.join(root, relativePath)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    logLevel: 'silent',
    tsconfig: path.join(root, 'tsconfig.json'),
  });
  const module = { exports: {} };
  vm.runInNewContext(bundled.outputFiles[0].text, { module, exports: module.exports, require });
  return module.exports;
}

const { overallProgress, hasSubtasks, resolveDetailReturn } = loadModule('src/components/schedule/kanban-detail-nav.ts');
const { moveTaskOptimistically } = loadModule('src/stores/task-schedule-move.ts');
const projectId = '33333333-3333-3333-3333-333333333333';
const sessionKey = 'tenant:user';
const rootTask = { id: '11111111-1111-1111-1111-111111111111', projectId, parentId: null, progressPct: 40 };
const childA = { id: '22222222-2222-2222-2222-222222222222', projectId, parentId: rootTask.id, progressPct: 20 };
const childB = { id: '44444444-4444-4444-4444-444444444444', projectId, parentId: rootTask.id, progressPct: 80 };

assert.equal(overallProgress([rootTask, childA, childB]), 40);
assert.equal(overallProgress([{ ...rootTask, progressPct: 10 }, { ...childA, progressPct: 25 }, { ...childB, progressPct: 26 }]), 10);
assert.equal(hasSubtasks([rootTask, childA], rootTask.id), true);
assert.equal(hasSubtasks([rootTask], rootTask.id), false);
const secondRoot = { id: '55555555-5555-5555-5555-555555555555', projectId, parentId: null, status: 'pending', position: 1 };
const optimistic = moveTaskOptimistically([rootTask, secondRoot, childA], rootTask.id, 'pending', secondRoot.id);
assert.deepEqual(
  optimistic.map((item) => [item.id, item.status, item.position]),
  [[rootTask.id, 'pending', 0], [secondRoot.id, 'pending', 1], [childA.id, undefined, undefined]],
  'el movimiento optimista actualiza estado y posición antes de esperar al servidor'
);
assert.equal(resolveDetailReturn({ projectId, sessionKey, detailTaskId: rootTask.id }, projectId, true, { projectId, sessionKey, tasks: [rootTask] }).action, 'detail');
assert.equal(resolveDetailReturn({ projectId, sessionKey, detailTaskId: rootTask.id }, projectId, true, { projectId, sessionKey, tasks: [] }).action, 'close');

const store = require('node:fs').readFileSync(path.join(root, 'src/stores/task-schedule-store.ts'), 'utf8');
const screen = require('node:fs').readFileSync(path.join(root, 'src/app/(tabs)/schedule.tsx'), 'utf8');
const api = require('node:fs').readFileSync(path.join(root, 'src/lib/crm-api.ts'), 'utf8');
assert.match(store, /if \(input\.parentId \|\| task\.parentId\) \{/);
assert.match(store, /const response = await crmApi\.getProjectSchedule\(projectId\);/);
assert.match(store, /deletedTask\.parentId/);
assert.match(screen, /parentHasSubtasks/);
assert.match(screen, /schedule-root-progress-hint/);
assert.match(screen, /overallProgress\(tasks\)/);
assert.match(screen, /TaskDescriptionEditor/);
assert.match(screen, /description: form\.description\.trim\(\) \|\| null/);
assert.match(api, /description\?: string \| null;/);
const dailyLogs = require('node:fs').readFileSync(path.join(root, 'src/app/(tabs)/daily-logs.tsx'), 'utf8');
assert.match(dailyLogs, /daily-log-project-search/);
assert.match(dailyLogs, /daily-log-project-dropdown/);
assert.match(dailyLogs, /setActiveProjectId\(project\.id\)/);
assert.match(dailyLogs, /void fetchProjects\(\)/);

console.log('Schedule progress logic checks OK');
