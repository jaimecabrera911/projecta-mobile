const { build } = require('esbuild');
const { writeFileSync } = require('node:fs');
const path = require('node:path');

async function main() {
  const root = process.cwd();
  const result = await build({
    entryPoints: [path.join(root, 'scripts/description-entry.js')],
    bundle: true,
    write: false,
    outfile: path.join(root, 'description-bundle.js'),
    platform: 'browser',
    format: 'iife',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const js = result.outputFiles.find((file) => file.path.endsWith('.js'));
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'));
  if (!js || !css) throw new Error('No se generaron los recursos del editor de descripción');
  const output = `export const descriptionScript = ${JSON.stringify(js.text)};\nexport const descriptionCss = ${JSON.stringify(css.text)};\n`;
  // Dos copias del editor conviven (components/schedule y features/schedule): se mantienen idénticas.
  for (const dir of ['src/components/schedule', 'src/features/schedule/components']) {
    writeFileSync(path.join(root, dir, 'description-bundle.ts'), output);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
