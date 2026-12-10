const { build } = require('esbuild');
const { writeFileSync } = require('node:fs');
const path = require('node:path');

async function main() {
  const root = process.cwd();
  const result = await build({
    entryPoints: [path.join(root, 'scripts/gantt-entry.jsx')],
    bundle: true,
    write: false,
    outfile: path.join(root, 'gantt-bundle.js'),
    platform: 'browser',
    format: 'iife',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl', '.svg': 'dataurl' },
  });
  const js = result.outputFiles.find((file) => file.path.endsWith('.js'));
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'));
  if (!js || !css) throw new Error('No se generaron los recursos de Gantt');
  const localCss = css.text.replace(/@font-face\s*\{[^}]*\}/g, '');
  const output = `export const ganttScript = ${JSON.stringify(js.text)};\nexport const ganttCss = ${JSON.stringify(localCss)};\n`;
  writeFileSync(path.join(root, 'src/components/schedule/gantt-bundle.ts'), output);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
