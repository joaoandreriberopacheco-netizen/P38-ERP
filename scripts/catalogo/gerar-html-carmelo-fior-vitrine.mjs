#!/usr/bin/env node
/**
 * HTML vitrine — todas as marcas Carmelo Fior.
 * npm run catalogo:html-carmelo-fior-vitrine
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { CARMELO_FIOR_MARCAS } from '../lib/carmeloFiorMarcas.mjs';

const ROOT = process.cwd();

function runNode(scriptRel, extraArgs = []) {
  const script = path.join(ROOT, scriptRel);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...extraArgs], {
      cwd: ROOT,
      stdio: 'inherit',
      env: process.env,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`vitrine exit ${code}`));
    });
  });
}

async function main() {
  for (const marca of CARMELO_FIOR_MARCAS) {
    console.error(`\n— Vitrine ${marca.label} (${marca.slug}) —`);
    await runNode('scripts/catalogo/gerar-html-vitrine-catalogo.mjs', [
      '--modo',
      'arielle',
      '--marca-slug',
      marca.slug,
    ]);
  }
  await runNode('scripts/catalogo/gerar-hub-carmelo-fior.mjs', ['--vitrine']);
  console.log(JSON.stringify({ ok: true, vitrine: true, marcas: CARMELO_FIOR_MARCAS.map((m) => m.slug) }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});