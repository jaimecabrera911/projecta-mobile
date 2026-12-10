const assert = require('node:assert/strict');
const { build } = require('esbuild');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const projectId = 'project-a';
const otherProject = 'project-b';
const sessionKey = 'tenant:user';
const rootTask = { id: 'root', projectId, parentId: null, title: 'Raíz', startDate: '2026-12-01', endDate: '2026-12-10', progressPct: 70, status: 'pending', position: 1 };
const childTask = { ...rootTask, id: 'child', title: 'Hija', parentId: 'root', progressPct: 20, position: 2 };
const input = { title: 'Hija', startDate: childTask.startDate, endDate: childTask.endDate, progressPct: 20, status: 'pending' };
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
};
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function makeStore(api) {
  const compiled = await build({
    entryPoints: [path.join(root, 'src/stores/task-schedule-store.ts')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['zustand'],
    logLevel: 'silent',
    tsconfig: path.join(root, 'tsconfig.json'),
    plugins: [{
      name: 'crm-mock',
      setup(build) {
        build.onResolve({ filter: /^@\/lib\/(crm-api|api-client)$/ }, (args) => ({ path: args.path, namespace: 'mock' }));
        build.onLoad({ filter: /.*/, namespace: 'mock' }, (args) => ({
          contents: args.path.endsWith('crm-api') ? 'module.exports = { crmApi: globalThis.mockApi };' : 'module.exports = { ApiError: class ApiError extends Error {} };',
          loader: 'js',
        }));
      },
    }],
  });
  const module = { exports: {} };
  vm.runInNewContext(compiled.outputFiles[0].text, { module, exports: module.exports, require, mockApi: api });
  return module.exports.useTaskScheduleStore;
}

async function setup(api, items = [rootTask, childTask]) {
  api.getProjectSchedule = async () => ({ projectId, items });
  const store = await makeStore(api);
  await store.getState().load(projectId, sessionKey);
  return store;
}

async function run() {
  {
    const gate = deferred();
    const api = { createProjectScheduleTask: async () => childTask };
    const store = await setup(api, [rootTask]);
    api.getProjectSchedule = () => gate.promise;
    const saving = store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id });
    await tick();
    assert.equal(store.getState().isSaving, true);
    assert.deepEqual(store.getState().tasks.map((task) => task.id), ['root']);
    await assert.rejects(store.getState().deleteTask(projectId, sessionKey, 'child'), /no está disponible/);
    gate.resolve({ projectId, items: [{ ...rootTask, progressPct: 20 }, childTask] });
    assert.equal((await saving).id, 'child');
    assert.equal(store.getState().tasks[0].progressPct, 20);
    assert.equal(store.getState().isSaving, false);
  }
  {
    const api = { updateProjectScheduleTask: async () => ({ ...childTask, progressPct: 80 }) };
    const previousChange = { ...rootTask, title: 'Cambio anterior', position: 9 };
    const store = await setup(api, [previousChange, childTask]);
    const gate = deferred();
    api.getProjectSchedule = () => gate.promise;
    const saving = store.getState().updateTask(projectId, sessionKey, 'child', { ...input, progressPct: 80 });
    await tick();
    assert.equal(store.getState().isSaving, true);
    assert.equal(store.getState().tasks[0].progressPct, 70);
    assert.equal(store.getState().tasks[1].progressPct, 20);
    gate.resolve({ projectId, items: [{ ...previousChange, progressPct: 80 }, { ...childTask, progressPct: 80 }] });
    await saving;
    assert.equal(store.getState().tasks[0].progressPct, 80);
    assert.equal(store.getState().tasks[0].title, 'Cambio anterior');
    assert.equal(store.getState().tasks[0].position, 9);
    assert.equal(store.getState().tasks[1].progressPct, 80);
  }
  {
    const api = { deleteProjectScheduleTask: async () => {} };
    const store = await setup(api);
    const gate = deferred();
    api.getProjectSchedule = () => gate.promise;
    const deleting = store.getState().deleteTask(projectId, sessionKey, 'child');
    await tick();
    assert.equal(store.getState().isSaving, true);
    assert.equal(store.getState().tasks.length, 2);
    gate.resolve({ projectId, items: [{ ...rootTask, progressPct: 70 }] });
    await deleting;
    assert.deepEqual(store.getState().tasks.map((task) => task.id), ['root']);
    assert.equal(store.getState().tasks[0].progressPct, 70);
    assert.equal(store.getState().isSaving, false);
  }
  {
    const api = { updateProjectScheduleTask: async () => ({ ...rootTask, title: 'Editada', progressPct: 70 }) };
    const store = await setup(api, [rootTask]);
    api.getProjectSchedule = async () => { throw new Error('No debe refrescar una raíz sin hijos'); };
    await store.getState().updateTask(projectId, sessionKey, 'root', { ...input, title: 'Editada' });
    assert.equal(store.getState().tasks[0].title, 'Editada');
    assert.equal(store.getState().mutationError, null);
  }
  {
    const api = { updateProjectScheduleTask: async () => ({ ...rootTask, title: 'Editada', progressPct: 20 }) };
    const store = await setup(api);
    api.getProjectSchedule = async () => ({ projectId, items: [{ ...rootTask, title: 'Editada', progressPct: 20 }, childTask] });
    await store.getState().updateTask(projectId, sessionKey, 'root', { title: 'Editada', startDate: rootTask.startDate, endDate: rootTask.endDate, status: 'pending' });
    assert.equal(store.getState().tasks[0].progressPct, 20);
    assert.equal(store.getState().tasks[1].id, 'child');
  }
  for (const operation of ['create', 'update', 'delete']) {
    for (const invalidResponse of [false, true]) {
      const api = {
        createProjectScheduleTask: async () => childTask,
        updateProjectScheduleTask: async () => ({ ...childTask, progressPct: 80 }),
        deleteProjectScheduleTask: async () => {},
      };
      const store = await setup(api, operation === 'create' ? [rootTask] : [rootTask, childTask]);
      api.getProjectSchedule = invalidResponse
        ? async () => ({ projectId: otherProject, items: [{ ...rootTask, progressPct: 99 }] })
        : async () => { throw new Error('red caída'); };
      if (operation === 'create') assert.equal((await store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id })).id, 'child');
      if (operation === 'update') assert.equal((await store.getState().updateTask(projectId, sessionKey, 'child', { ...input, progressPct: 80 })).progressPct, 80);
      if (operation === 'delete') await store.getState().deleteTask(projectId, sessionKey, 'child');
      assert.equal(store.getState().isSaving, false);
      assert.equal(store.getState().tasks.length, 0);
      assert.match(store.getState().error, new RegExp(`Tarea ${operation === 'create' ? 'creada' : operation === 'update' ? 'guardada' : 'eliminada'}, pero no se pudo actualizar.*Recarga`));
      assert.equal(store.getState().mutationError, store.getState().error);
      await assert.rejects(store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id }), /no está disponible/);
    }
  }
  {
    const gate = deferred();
    const api = { createProjectScheduleTask: async () => childTask };
    const store = await setup(api, [rootTask]);
    api.getProjectSchedule = () => gate.promise;
    const saving = store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id });
    await tick();
    api.getProjectSchedule = async () => ({ projectId: otherProject, items: [{ ...rootTask, projectId: otherProject, progressPct: 5 }] });
    await store.getState().load(otherProject, 'other:session');
    gate.resolve({ projectId, items: [{ ...rootTask, progressPct: 20 }, childTask] });
    await saving;
    assert.equal(store.getState().projectId, otherProject);
    assert.equal(store.getState().sessionKey, 'other:session');
    assert.equal(store.getState().isSaving, false);
    assert.equal(store.getState().tasks.length, 1);
    assert.equal(store.getState().tasks[0].projectId, otherProject);
    assert.equal(store.getState().tasks[0].progressPct, 5);
  }
  {
    const gate = deferred();
    const api = { updateProjectScheduleTask: async () => ({ ...childTask, progressPct: 80 }) };
    const store = await setup(api);
    api.getProjectSchedule = () => gate.promise;
    const saving = store.getState().updateTask(projectId, sessionKey, 'child', { ...input, progressPct: 80 });
    await tick();
    api.getProjectSchedule = async () => ({ projectId: otherProject, items: [] });
    await store.getState().load(otherProject, 'other:session');
    gate.reject(new Error('red caída'));
    await saving;
    assert.equal(store.getState().projectId, otherProject);
    assert.equal(store.getState().mutationError, null);
  }
  {
    const gate = deferred();
    const api = { deleteProjectScheduleTask: async () => {} };
    const store = await setup(api);
    api.getProjectSchedule = () => gate.promise;
    const deleting = store.getState().deleteTask(projectId, sessionKey, 'child');
    await tick();
    store.getState().clear();
    gate.resolve({ projectId, items: [rootTask] });
    await deleting;
    assert.equal(store.getState().projectId, '');
    assert.equal(store.getState().sessionKey, '');
    assert.equal(store.getState().tasks.length, 0);
    assert.equal(store.getState().mutationError, null);
  }
  {
    const gate = deferred();
    const api = { createProjectScheduleTask: async () => childTask };
    const store = await setup(api, [rootTask]);
    api.getProjectSchedule = () => gate.promise;
    const saving = store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id });
    await tick();
    api.getProjectSchedule = async () => ({ projectId, items: [{ ...rootTask, progressPct: 90 }] });
    await store.getState().load(projectId, sessionKey);
    gate.resolve({ projectId, items: [{ ...rootTask, progressPct: 20 }, childTask] });
    await saving;
    assert.equal(store.getState().tasks.length, 1);
    assert.equal(store.getState().tasks[0].progressPct, 90);
  }
  {
    const gate = deferred();
    const api = { deleteProjectScheduleTask: async () => {} };
    const store = await setup(api);
    api.getProjectSchedule = () => gate.promise;
    const deleting = store.getState().deleteTask(projectId, sessionKey, 'child');
    await tick();
    api.getProjectSchedule = async () => ({ projectId: otherProject, items: [] });
    await store.getState().load(otherProject, 'other:session');
    gate.resolve({ projectId, items: [rootTask] });
    await deleting;
    assert.equal(store.getState().projectId, otherProject);
    assert.equal(store.getState().error, null);
    assert.equal(store.getState().tasks.length, 0);
  }
  {
    const gate = deferred();
    const secondRoot = { ...rootTask, id: 'root-2', title: 'Segunda raíz', position: 2 };
    const api = { moveProjectScheduleTask: () => gate.promise };
    const store = await setup(api, [rootTask, secondRoot, childTask]);
    const moving = store.getState().moveTask(projectId, sessionKey, 'root', { status: 'completed', beforeId: null });
    await tick();
    assert.equal(store.getState().tasks.find((task) => task.id === 'root').status, 'completed', 'la tarjeta cambia antes de la respuesta');
    assert.equal(store.getState().isSaving, true);
    gate.reject(new Error('PATCH falló'));
    await assert.rejects(moving, /PATCH falló/);
    assert.equal(store.getState().tasks.find((task) => task.id === 'root').status, 'pending', 'un fallo restaura la tarjeta a su estado original');
    assert.equal(store.getState().tasks.find((task) => task.id === 'root').position, 1, 'un fallo restaura la posición original');
    assert.equal(store.getState().isSaving, false);
  }
  {
    const api = { createProjectScheduleTask: async () => { throw new Error('POST falló'); } };
    const store = await setup(api, [rootTask]);
    await assert.rejects(store.getState().createTask(projectId, sessionKey, { ...input, parentId: rootTask.id }), /POST falló/);
    assert.equal(store.getState().isSaving, false);
    assert.match(store.getState().mutationError, /No se pudo crear la tarea/);
    assert.equal(store.getState().error, null);
  }
  console.log('Schedule store mutation and refresh checks OK');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
