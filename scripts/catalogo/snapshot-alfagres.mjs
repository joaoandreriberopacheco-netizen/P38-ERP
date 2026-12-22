#!/usr/bin/env node
/**
 * Snapshot portal Alfagrês → docs/imports-local/catalogo/revestimentos/alfagres/
 * npm run catalogo:snapshot-alfagres
 * npm run catalogo:snapshot-alfagres -- --limit=20 --dry-run
 */
import {
  ensureDir,
  fabricanteDir,
  metaPath,
  snapshotPath,
  writeJson,
} from '../lib/catalogoPaths.mjs';
import { FABRICANTE, buildSnapshot, fetchAllProdutos } from '../lib/alfagresSnapshot.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : 0;

async function main() {
  process.stderr.write('Alfagrês: a buscar slugs e fichas no portal…\n');
  let done = 0;
  const produtos = await fetchAllProdutos({
    limit,
    onProgress: (n, total) => {
      if (n !== done) {
        done = n;
        process.stderr.write(`  fichas ${n}/${total}\r`);
      }
    },
  });
  const snapshot = buildSnapshot(produtos);
  const meta = {
    fabricante: FABRICANTE.slug,
    exportedAt: snapshot.exportedAt,
    count: snapshot.count,
    formatos: Object.keys(snapshot.por_formato || {}).length,
    linhas: Object.keys(snapshot.por_linha || {}).length,
  };

  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, ...meta, amostra: produtos.slice(0, 2) }, null, 2));
    return;
  }

  ensureDir(fabricanteDir(FABRICANTE.slug));
  writeJson(snapshotPath(FABRICANTE.slug), snapshot);
  writeJson(metaPath(FABRICANTE.slug), meta);
  console.log(JSON.stringify({ ok: true, ...meta }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});