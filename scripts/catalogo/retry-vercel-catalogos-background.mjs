#!/usr/bin/env node
/**
 * Loop local: tenta `vercel deploy --prod` nos catálogos até um passar.
 * Uso (2ª plano): node scripts/catalogo/retry-vercel-catalogos-background.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const INTERVAL_MS = 45 * 60 * 1000;
const LOG = path.join(ROOT, 'docs', 'imports-local', 'catalogo-vercel-retry.log');

const TARGETS = [
  { label: 'Savane', dir: 'deploy/catalogo-savane', project: 'prj_5FnYYBxTOWRIHkF6QNux8A7v5Ykg', entry: 'index.html' },
  { label: 'Formigres', dir: 'deploy/catalogo-formigres', project: 'prj_FIL3vda5AshbjOZJOX39d9sQWs3b', entry: 'catalogo.html' },
  { label: 'Carmelo Fior', dir: 'deploy/catalogo-carmelo-fior', project: 'prj_CqmhkxAr7jG438YBk77f1KB2Koxl', entry: 'index.html' },
  { label: 'Cejatel', dir: 'deploy/catalogo-cejatel', project: 'prj_yEaTA3PbTeRhniWAcTGQKOKgNgKQ', entry: 'catalogo.html' },
];

function log(line) {
  const row = `[${new Date().toISOString()}] ${line}\n`;
  fs.mkdirSync(path.dirname(LOG), { recursive: true });
  fs.appendFileSync(LOG, row);
  console.log(row.trimEnd());
}

function deployOne(target) {
  const abs = path.join(ROOT, target.dir);
  if (!fs.existsSync(path.join(abs, target.entry))) {
    log(`${target.label}: SKIP (sem ${target.entry})`);
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const child = spawn(
      'npx',
      ['--yes', 'vercel@latest', 'deploy', '--prod', '--yes', '--project', target.project],
      { cwd: abs, shell: true, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '';
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('close', (code) => {
      if (code === 0) {
        log(`${target.label}: OK ${out.trim().slice(-120)}`);
        resolve(true);
      } else {
        log(`${target.label}: falhou (${code}) ${out.includes('api-deployments-free-per-day') ? 'quota' : ''}`);
        resolve(false);
      }
    });
  });
}

async function cycle() {
  log('ciclo iniciado');
  for (const t of TARGETS) {
    await deployOne(t);
  }
  log(`próximo ciclo em ${Math.round(INTERVAL_MS / 60000)} min`);
}

async function main() {
  if (!process.env.VERCEL_TOKEN) {
    console.error('VERCEL_TOKEN em falta — só GitHub Actions ou login local na CLI.');
    process.exit(1);
  }
  await cycle();
  setInterval(cycle, INTERVAL_MS);
}

main();