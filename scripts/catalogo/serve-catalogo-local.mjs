#!/usr/bin/env node
/**
 * Abre o HTML estático do catálogo no browser — sem Vercel.
 *
 * npm run catalogo:preview-savane
 * npm run catalogo:preview-formigres
 * npm run catalogo:preview-fiorano
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const slug = (process.argv[2] || 'savane').toLowerCase();

const CATALOGS = {
  savane: {
    dir: 'deploy/catalogo-savane',
    port: 5190,
    urlPath: '/',
    entry: 'index.html',
    label: 'Savane',
  },
  formigres: {
    dir: 'deploy/catalogo-formigres',
    port: 5191,
    urlPath: '/catalogo.html',
    entry: 'catalogo.html',
    label: 'Formigres',
  },
  carmelo: {
    dir: 'deploy/catalogo-carmelo-fior',
    port: 5192,
    urlPath: '/',
    entry: 'index.html',
    label: 'Carmelo Fior (hub)',
  },
  fiorano: {
    dir: 'deploy/catalogo-carmelo-fior/marcas/fiorano',
    port: 5193,
    urlPath: '/',
    entry: 'index.html',
    label: 'Fiorano',
  },
  arielle: {
    dir: 'deploy/catalogo-carmelo-fior/marcas/arielle',
    port: 5194,
    urlPath: '/',
    entry: 'index.html',
    label: 'Arielle',
  },
};

const cfg = CATALOGS[slug];
if (!cfg) {
  console.error(
    'Uso: npm run catalogo:preview-local -- <savane|formigres|fiorano|arielle|carmelo>',
  );
  process.exit(1);
}

const abs = path.join(ROOT, cfg.dir);
const entryPath = path.join(abs, cfg.entry);
if (!fs.existsSync(entryPath)) {
  console.error(
    `Ficheiro em falta: ${entryPath}\nRegenerar: npm run catalogo:html-savane (ou formigres / publicar-carmelo-fior)`,
  );
  process.exit(1);
}

const url = `http://127.0.0.1:${cfg.port}${cfg.urlPath}`;
console.log(`[catálogo ${cfg.label}] ${url}`);
console.log(`Pasta servida: ${abs}`);
console.log('Abra esse link no browser — não abra o .html com duplo-clique (file:// fica tela preta).');
console.log('Ctrl+C para parar.\n');

spawn('npx', ['--yes', 'serve', abs, '-l', String(cfg.port), '--no-clipboard'], {
  cwd: ROOT,
  stdio: 'inherit',
  shell: true,
});