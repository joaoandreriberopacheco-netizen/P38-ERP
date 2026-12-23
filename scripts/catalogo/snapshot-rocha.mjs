#!/usr/bin/env node
/**
 * Snapshot Portal Grupo Rocha → docs/imports-local/catalogo/revestimentos/rocha/
 * npm run catalogo:snapshot-rocha
 * npm run catalogo:snapshot-rocha -- --limit=40
 */
import {
  ensureDir,
  fabricanteDir,
  metaPath,
  readJson,
  snapshotPath,
  writeJson,
} from '../lib/catalogoPaths.mjs';
import { FABRICANTE, buildSnapshot, fetchAllProdutos } from '../lib/rochaSnapshot.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : 0;

async function main() {
  process.stderr.write('Grupo Rocha: a buscar catálogo no portal…\n');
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
  const porMat = { ceramica: 0, porcelanato: 0 };
  for (const p of produtos) {
    const k = p.material_portal === 'porcelanato' ? 'porcelanato' : 'ceramica';
    porMat[k] += 1;
  }
  const meta = {
    fabricante: FABRICANTE.slug,
    exportedAt: snapshot.exportedAt,
    count: snapshot.count,
    formatos: Object.keys(snapshot.por_formato || {}).length,
    por_material: porMat,
  };

  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, ...meta }, null, 2));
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