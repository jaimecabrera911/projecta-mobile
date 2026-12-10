const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { transformSync } = require('esbuild');

const root = process.cwd();
const source = readFileSync(path.join(root, 'src/lib/project-selector.ts'), 'utf8');
const compiled = transformSync(source, { loader: 'ts', format: 'cjs' }).code;
const moduleShim = { exports: {} };
new Function('module', 'exports', compiled)(moduleShim, moduleShim.exports);
const { buildProjectSelector } = moduleShim.exports;

const make = (id, name, createdAt) => ({ id, name, created_at: createdAt });

const projects = [
  make('p1', 'Torre Norte', '2026-01-01'),
  make('p6', 'Bodega Sur', '2025-01-01'),
  make('p2', 'Torre Centro', '2026-03-01'),
  make('p7', 'Edificio Aurora', '2024-06-01'),
  make('p3', 'Casa Aurora', '2026-05-01'),
  make('p8', 'Parque Aurora', '2024-02-01'),
  make('p4', 'Local Aurora', '2026-06-01'),
  make('p5', 'Plaza Aurora', '2026-07-01'),
];

const base = buildProjectSelector(projects, '');
assert.equal(base.sorted.length, 8);
assert.deepEqual(
  base.sorted.map((p) => p.id),
  ['p5', 'p4', 'p3', 'p2', 'p1', 'p6', 'p7', 'p8']
);
assert.equal(base.matches.length, 8);
assert.equal(base.dropdown.length, 5);
assert.deepEqual(base.dropdown.map((p) => p.id), ['p5', 'p4', 'p3', 'p2', 'p1']);

const older = buildProjectSelector(projects, 'Aurora');
assert.deepEqual(older.matches.map((p) => p.id), ['p5', 'p4', 'p3', 'p7', 'p8']);
assert.equal(older.dropdown.length, 5);
assert.ok(older.matches.some((p) => p.id === 'p7' && !base.dropdown.some((d) => d.id === 'p7')));

const single = buildProjectSelector(projects, 'Bodega Sur');
assert.deepEqual(single.dropdown.map((p) => p.id), ['p6']);

const none = buildProjectSelector(projects, 'NoExiste');
assert.equal(none.matches.length, 0);
assert.equal(none.dropdown.length, 0);

assert.equal(buildProjectSelector(projects, '', 3).dropdown.length, 3);

const tolerant = buildProjectSelector(projects, '  aurora  ');
assert.deepEqual(tolerant.matches.map((p) => p.id), ['p5', 'p4', 'p3', 'p7', 'p8']);

console.log('test-project-selector: OK');
