#!/usr/bin/env node
/**
 * Snapshot catálogo Cejatel (Woo Store API).
 * npm run catalogo:snapshot-cejatel
 */
import { ensureDir, fabricanteDir, metaPath, readJson, snapshotPath, writeJson, indicePath } from '../lib/catalogoPaths.mjs';
import { FABRICANTE, buildSnapshot, fetchAllProdutos } from '../lib/cejatelSnapshot.mjs';

const dryRun = process.argv.includes('--dry-run');

async function main() {
  process.stderr.write('Cejatel: a buscar catálogo (Woo)…\n');
  let done = 0;
  const raw = await fetchAllProdutos({
    onProgress: (n, total) => {
      if (n !== done) {
        done = n;
        process.stderr.write(`  ${n}/${total}\r`);
      }
    },
  });
  process.stderr.write('\n');
  const snapshot = buildSnapshot(raw);
  const meta = {
    fabricante: FABRICANTE.slug,
    exportedAt: snapshot.exportedAt,
    count: snapshot.count,
    source: snapshot.source,
    formatos: Object.keys(snapshot.por_formato).sort(),
    marcas: Object.keys(snapshot.por_marca || {}).sort(),
    grupo: FABRICANTE.grupo,
  };

  if (dryRun) {
    console.log(JSON.stringify({ meta, amostra: snapshot.produtos.slice(0, 2) }, null, 2));
    return;
  }

  const dir = fabricanteDir(FABRICANTE.slug);
  ensureDir(dir);
  writeJson(snapshotPath(FABRICANTE.slug), snapshot);
  writeJson(metaPath(FABRICANTE.slug), meta);

  const indice = readJson(indicePath(), { categoria: 'revestimentos', updatedAt: null, fabricantes: {} });
  indice.updatedAt = new Date().toISOString();
  indice.fabricantes[FABRICANTE.slug] = {
    nome: FABRICANTE.nome,
    grupo: FABRICANTE.grupo,
    site: FABRICANTE.site,
    categoria: FABRICANTE.categoria,
    snapshot: 'cejatel/snapshot.json',
    count: meta.count,
    exportedAt: meta.exportedAt,
  };
  writeJson(indicePath(), indice);

  console.log(JSON.stringify({ ok: true, meta }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});