// Un guardado rechazado por el servidor nunca debe quedar como exitoso en la app.
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const path = require('node:path');
const vm = require('node:vm');

const root = process.cwd();
const id = '11111111-1111-4111-8111-111111111111';
const budget = { id, title: 'Original', status: 'draft', chapters: [], created_at: '2026-12-01' };
const mocks = {
  '@/features/budgets/api': 'module.exports = { budgetApi: globalThis.mockApi };',
  '@/features/budgets/templates-api': 'module.exports = { templatesApi: globalThis.mockTemplates };',
  '@/lib/notify': 'module.exports = { notify: (m) => globalThis.notices.push(m) };',
  '@react-native-async-storage/async-storage':
    'const s = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} }; module.exports = s; module.exports.default = s;',
};

async function makeStore(api, notices) {
  const compiled = await build({
    entryPoints: [path.join(root, 'src/stores/budget-store.ts')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['zustand'],
    logLevel: 'silent',
    tsconfig: path.join(root, 'tsconfig.json'),
    plugins: [{
      name: 'mocks',
      setup(b) {
        b.onResolve({ filter: /.*/ }, (a) => (mocks[a.path] ? { path: a.path, namespace: 'mock' } : undefined));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, (a) => ({ contents: mocks[a.path], loader: 'js' }));
      },
    }],
  });
  const module = { exports: {} };
  vm.runInNewContext(compiled.outputFiles[0].text, {
    module, exports: module.exports, require, mockApi: api, notices, console: { ...console, warn: () => {} }, crypto,
    mockTemplates: api.templates ?? { list: async () => [] },
  });
  const store = module.exports.useBudgetStore;
  await store.getState().fetchBudgets();
  return store;
}

const tick = () => new Promise((resolve) => setImmediate(resolve));
const signature = { signer_name: 'Ana', signer_id_number: '1', signature_png_base64: 'x', signed_at: '2026-12-26', terms_accepted: true };

async function run() {
  {
    const notices = [];
    const store = await makeStore({
      listBudgets: async () => ({ data: [budget] }),
      updateBudget: async () => { throw new Error('rechazado'); },
    }, notices);
    await assert.rejects(store.getState().signBudget(id, signature), /rechazado/);
    assert.equal(store.getState().budgets[0].status, 'draft', 'la firma rechazada se revierte');
    assert.equal(store.getState().budgets[0].signature, undefined);
    assert.match(notices[0], /restauró/);
  }
  {
    const notices = [];
    const api = { listBudgets: async () => ({ data: [budget] }), updateBudget: async () => {} };
    const store = await makeStore(api, notices);
    store.getState().updateBudget(id, { title: 'Confirmado' });
    await tick();
    api.updateBudget = async () => { throw new Error('sin red'); };
    store.getState().updateBudget(id, { title: 'Perdido' });
    await tick();
    assert.equal(store.getState().budgets[0].title, 'Confirmado', 'vuelve a lo último confirmado');
    assert.equal(notices.length, 1);
  }
  {
    const notices = [];
    const store = await makeStore({
      listBudgets: async () => ({ data: [] }),
      createBudget: async () => { throw new Error('sin red'); },
    }, notices);
    store.getState().addBudget({ title: 'Nuevo', chapters: [] });
    await tick();
    assert.equal(store.getState().budgets.length, 0, 'no queda un presupuesto que el servidor no tiene');
    assert.equal(notices.length, 1);
  }
  {
    const notices = [];
    const store = await makeStore({
      listBudgets: async () => ({ data: [] }),
      templates: { list: async () => [], create: async () => { throw new Error('sin red'); } },
    }, notices);
    await tick();
    const before = store.getState().templates.length;
    store.getState().addTemplate({ name: 'Mía', chapters: [] });
    await tick();
    assert.equal(store.getState().templates.length, before, 'no queda una plantilla que el servidor no tiene');
    assert.equal(notices.length, 1);
  }
  console.log('Budget save failure checks OK');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
