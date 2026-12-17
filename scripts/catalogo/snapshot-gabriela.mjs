#!/usr/bin/env node
/**
 * Snapshot catálogo Gabriella (Gabcer Woo + fichas técnicas HTML).
 * npm run catalogo:snapshot-gabriela
 */
import { ensureDir, fabricanteDir, metaPath, readJson, snapshotPath, writeJson, indicePath } from '../lib/catalogoPaths.mjs';
import { FABRICANTE, buildSnapshot, fetchAllProdutos } from '../lib/gabrielaSnapshot.mjs';

const dryRun = process.argv.includes('--dry-run');
const skipEnrich = process.argv.includes('--skip-enrich');

async function main() {
  process.stderr.write(
    skipEnrich
      ? 'Gabriella: a buscar catálogo (Woo, sem fichas)…\n'
      : 'Gabriella: a buscar catálogo + fichas técnicas…\n',
  );
  let done = 0;
  const produtos = await fetchAllProdutos({
    skipEnrich,
    onProgress: (n, total) => {
      if (n !== done) {
        done = n;
        process.stderr.write(`  ${n}/${total}\r`);
      }
    },
  });
  process.stderr.write('\n');
  const snapshot = buildSnapshot(produtos);
  const meta = {
    fabricante: FABRICANTE.slug,
    exportedAt: snapshot.exportedAt,
    count: snapshot.count,
    source: snapshot.source,
    colecoes: Object.keys(snapshot.por_colecao).sort(),
    formatos: Object.keys(snapshot.por_formato).sort(),
    materiais: Object.keys(snapshot.por_material).sort(),
    grupo: FABRICANTE.grupo,
    enrich: !skipEnrich,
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
    snapshot: 'gabriela/snapshot.json',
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