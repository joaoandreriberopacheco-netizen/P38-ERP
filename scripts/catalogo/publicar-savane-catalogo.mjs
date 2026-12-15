#!/usr/bin/env node
/**
 * Pipeline completo catálogo Savane (portfolio P38).
 * npm run catalogo:publicar-savane
 */
import { spawnSync } from 'node:child_process';

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: false });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run('node', ['scripts/catalogo/snapshot-savane.mjs']);
run('node', ['scripts/catalogo/classificar-savane-completo.mjs']);
run('node', ['scripts/catalogo/fetch-savane-logo.mjs']);
run('node', ['scripts/catalogo/gerar-html-savane-catalogo.mjs']);