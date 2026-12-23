#!/usr/bin/env node
/**
 * Gera HTML vitrine para todos os catálogos B2B facet (com JSON de classificação local).
 * npm run catalogo:html-todos-vitrine
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();

const JOBS = [
  { label: 'Savane', args: ['--modo', 'savane'] },
  { label: 'Alfagrês', args: ['--modo', 'alfagres'] },
  { label: 'Grupo Rocha', args: ['--modo', 'rocha'] },
  { label: 'Formigres', args: ['--modo', 'formigres'] },
  { label: 'Gabriella', args: ['--modo', 'gabriela'] },
  { label: 'Cejatel', args: ['--modo', 'cejatel'] },
];

function run(scriptRel, extraArgs = []) {
  const script = path.join(ROOT, scriptRel);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...extraArgs], {
      cwd: ROOT,
      stdio: 'inherit',
      env: process.env,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${scriptRel} exit ${code}`));
    });
  });
}

async function main() {
  for (const job of JOBS) {
    console.error(`\n======== Vitrine: ${job.label} ========`);
    await run('scripts/catalogo/gerar-html-vitrine-catalogo.mjs', job.args);
  }
  console.error('\n======== Vitrine: Carmelo Fior (marcas) ========');
  await run('scripts/catalogo/gerar-html-carmelo-fior-vitrine.mjs');
  console.log(JSON.stringify({ ok: true, jobs: JOBS.map((j) => j.label).concat(['Carmelo Fior']) }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});