#!/usr/bin/env node
/** npm run catalogo:publicar-rocha */
import { spawnSync } from 'node:child_process';

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: false });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run('node', ['scripts/catalogo/snapshot-rocha.mjs']);
run('node', ['scripts/catalogo/classificar-rocha-completo.mjs']);
run('node', ['scripts/catalogo/gerar-html-rocha-catalogo.mjs']);