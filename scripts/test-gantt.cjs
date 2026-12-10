const assert = require('node:assert/strict');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const source = readFileSync(path.join(root, 'src/components/schedule/gantt-bundle.ts'), 'utf8');
const lines = source.trim().split('\n');
const script = JSON.parse(lines[0].slice('export const ganttScript = '.length, -1));
const css = JSON.parse(lines[1].slice('export const ganttCss = '.length, -1));
assert.ok(script.length > 0 && css.length > 0);
assert.doesNotMatch(css, /url\(["']?https?:\/\//);
const tasks = [
  { id: 'test-parent', projectId: 'test-project', parentId: null, title: 'Tarea principal de prueba', startDate: '2026-12-01', endDate: '2026-12-07', progressPct: 50 },
  { id: 'test-child', projectId: 'test-project', parentId: 'test-parent', title: 'Subtarea de prueba', startDate: '2026-12-02', endDate: '2026-12-04', progressPct: 25 },
];
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'"><style>html,body,#root{height:100%;width:100%;margin:0;font-family:system-ui,sans-serif}${css}</style></head><body><div id="root"></div><script>window.initialGanttTasks=${JSON.stringify(tasks)};</script><script>${script.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
mkdirSync(path.join(root, '.expo'), { recursive: true });
writeFileSync(path.join(root, '.expo/gantt-check.html'), html);
