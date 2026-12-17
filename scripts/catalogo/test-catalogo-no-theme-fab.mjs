#!/usr/bin/env node
/**
 * Todos os HTML em deploy/catalogo* não devem ter FAB de tema escuro (descontinuado).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DEPLOY = path.join(ROOT, 'deploy');

function listCatalogHtmlFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (!name.startsWith('catalogo')) continue;
    const base = path.join(dir, name);
    const walk = (d) => {
      for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, ent.name);
        if (ent.isDirectory()) walk(p);
        else if (ent.isFile() && ent.name.endsWith('.html')) out.push(p);
      }
    };
    walk(base);
  }
  return out.sort();
}

const files = listCatalogHtmlFiles(DEPLOY);
const results = files.map((file) => {
  const html = fs.readFileSync(file, 'utf8');
  const hasToggle = html.includes('id="theme-toggle"');
  const rel = path.relative(ROOT, file);
  return { file: rel, ok: !hasToggle };
});

const ok = results.every((r) => r.ok);
const bad = results.filter((r) => !r.ok);
console.log(JSON.stringify({ ok, total: results.length, bad }, null, 2));
process.exit(ok ? 0 : 1);