#!/usr/bin/env node
/**
 * Snapshot → classificar → HTML por marca → hub Carmelo Fior.
 * npm run catalogo:publicar-carmelo-fior
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { CARMELO_FIOR_MARCAS } from '../lib/carmeloFiorMarcas.mjs';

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
  try {
    await runNode('scripts/catalogo/fetch-carmelo-fior-logos.mjs');
  } catch {
    console.error('Aviso: logos não atualizados (rede ou ficheiro em falta). A usar cache local.');
  }
  await runNode('scripts/catalogo/snapshot-arielle.mjs');
  await runNode('scripts/catalogo/classificar-arielle-completo.mjs');
  for (const marca of CARMELO_FIOR_MARCAS) {
    console.error(`\n— HTML ${marca.label} (${marca.slug}) —`);
    await runNode('scripts/catalogo/gerar-html-arielle-catalogo.mjs', [
      '--marca-slug',
      marca.slug,
    ]);
  }
  await runNode('scripts/catalogo/gerar-hub-carmelo-fior.mjs');
  console.log(JSON.stringify({ ok: true, marcas: CARMELO_FIOR_MARCAS.map((m) => m.slug) }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});