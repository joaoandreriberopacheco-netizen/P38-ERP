#!/usr/bin/env node
/**
 * Snapshot → classificar → HTML por marca → hub Cejatel.
 * npm run catalogo:publicar-cejatel
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { CEJATEL_MARCAS } from '../lib/cejatelMarcas.mjs';

const ROOT = process.cwd();

function runNode(relScript, extraArgs = []) {
  const script = path.join(ROOT, relScript);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...extraArgs], {
      cwd: ROOT,
      stdio: 'inherit',
      env: process.env,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${relScript} exit ${code}`));
    });
  });
}

async function main() {
  await runNode('scripts/catalogo/snapshot-cejatel.mjs');
  await runNode('scripts/catalogo/classificar-cejatel-completo.mjs');
  for (const marca of CEJATEL_MARCAS) {
    console.error(`\n— HTML ${marca.label} (${marca.slug}) —`);
    await runNode('scripts/catalogo/gerar-html-cejatel-catalogo.mjs', ['--marca-slug', marca.slug]);
  }
  await runNode('scripts/catalogo/gerar-hub-cejatel.mjs');
  console.log(JSON.stringify({ ok: true, marcas: CEJATEL_MARCAS.map((m) => m.slug) }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});