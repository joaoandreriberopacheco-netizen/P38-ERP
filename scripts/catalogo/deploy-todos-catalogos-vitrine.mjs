#!/usr/bin/env node
/**
 * Deploy produção Vercel — todas as pastas vitrine.
 * npm run catalogo:deploy-todos-vitrine
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

/** @type {{ label: string, dir: string, project: string, entry: string }[]} */
const TARGETS = [
  { label: 'Savane vitrine', dir: 'deploy/catalogo-savane-vitrine', project: 'catalogo-savane-vitrine-p38', entry: 'index.html' },
  { label: 'Alfagrês vitrine', dir: 'deploy/catalogo-alfagres-vitrine', project: 'catalogo-alfagres-vitrine-p38', entry: 'index.html' },
  { label: 'Grupo Rocha vitrine', dir: 'deploy/catalogo-rocha-vitrine', project: 'catalogo-rocha-vitrine-p38', entry: 'index.html' },
  { label: 'Formigres vitrine', dir: 'deploy/catalogo-formigres-vitrine', project: 'catalogo-formigres-vitrine-p38', entry: 'catalogo.html' },
  { label: 'Gabriella vitrine', dir: 'deploy/catalogo-gabriella-vitrine', project: 'catalogo-gabriella-vitrine-p38', entry: 'index.html' },
  { label: 'Cejatel vitrine', dir: 'deploy/catalogo-cejatel-vitrine', project: 'catalogo-cejatel-vitrine-p38', entry: 'catalogo.html' },
  {
    label: 'Carmelo Fior vitrine',
    dir: 'deploy/catalogo-carmelo-fior-vitrine',
    project: 'catalogo-carmelo-fior-vitrine-p38',
    entry: 'marcas/arielle/index.html',
  },
];

function runVercel(args, cwd) {
  return new Promise((resolve) => {
    const child = spawn('npx', ['--yes', 'vercel@latest', ...args], {
      cwd,
      shell: false,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code, out }));
  });
}

async function ensureVercelProject(project) {
  const { code, out } = await runVercel(['project', 'add', project], ROOT);
  if (code === 0 || /already exists|Success!/i.test(out)) return true;
  return /added/i.test(out);
}

function deployOne(target) {
  const cwd = path.join(ROOT, target.dir);
  const entryPath = path.join(cwd, target.entry);
  if (!fs.existsSync(entryPath)) {
    return Promise.resolve({ label: target.label, ok: false, detail: `sem ${target.entry}` });
  }
  return new Promise((resolve) => {
    const child = spawn(
      'npx',
      ['--yes', 'vercel@latest', 'deploy', '--prod', '--yes', '--archive=tgz', '--project', target.project],
      { cwd, shell: false, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '';
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('close', (code) => {
      const aliased = out.match(/Aliased\s+(\S+)/);
      resolve({
        label: target.label,
        ok: code === 0,
        url: aliased?.[1] || '',
        detail: code === 0 ? '' : out.slice(-800),
      });
    });
  });
}

async function main() {
  if (!process.env.VERCEL_TOKEN) {
    console.error('VERCEL_TOKEN em falta.');
    process.exit(1);
  }
  const results = [];
  for (const t of TARGETS) {
    console.error(`\n▶ Deploy ${t.label} (${t.project})…`);
    await ensureVercelProject(t.project);
    const r = await deployOne(t);
    results.push(r);
    if (r.ok) console.error(`  ✓ ${r.url || 'OK'}`);
    else console.error(`  ✗ ${r.detail || 'falhou'}`);
  }
  const failed = results.filter((r) => !r.ok);
  console.log(JSON.stringify({ ok: failed.length === 0, results }, null, 2));
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});