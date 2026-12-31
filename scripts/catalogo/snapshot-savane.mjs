#!/usr/bin/env node
/**
 * Snapshot catálogo Savane → docs/imports-local/catalogo/revestimentos/savane/
 *
 * npm run catalogo:snapshot-savane
 */
import {
  ensureDir,
  fabricanteDir,
  indicePath,
  metaPath,
  readJson,
  snapshotPath,
  writeJson,
} from '../lib/catalogoPaths.mjs';
import {
  FABRICANTE,
  buildSnapshot,
  fetchAllProdutos,
} from '../lib/savaneSnapshot.mjs';
import { enrichSavaneProdutosAmbients } from '../lib/savaneCatalog.mjs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const skipAmbientEnrich = args.includes('--skip-ambient-enrich');

function upsertIndice(meta) {
  const indice = readJson(indicePath(), {
    categoria: 'revestimentos',
    updatedAt: null,
    fabricantes: {},
  });

  indice.updatedAt = new Date().toISOString();
  indice.fabricantes[FABRICANTE.slug] = {
    nome: FABRICANTE.nome,
    site: FABRICANTE.site,
    categoria: FABRICANTE.categoria,
    pais: FABRICANTE.pais,
    snapshot: 'savane/snapshot.json',
    count: meta.count,
    exportedAt: meta.exportedAt,
    portfolio: true,
    nota: FABRICANTE.nota,
    match: {
      roteamento: meta.formatos,
      nota: 'Portfolio P38 — API pública savane.com.br',
    },
  };

  return indice;
}

async function main() {
  process.stderr.write('Savane: a buscar catálogo…\n');
  let done = 0;
  let raw = await fetchAllProdutos({
    onProgress: (n, total) => {
      if (n !== done) {
        done = n;
        process.stderr.write(`  ${n}/${total}\r`);
      }
    },
  });

  let ambientFilled = 0;
  if (!skipAmbientEnrich && raw.length) {
    process.stderr.write('\nSavane: a completar fotos de ambiente (show)…\n');
    try {
      const enriched = await enrichSavaneProdutosAmbients(raw, {
        onProgress: (n, total) => process.stderr.write(`  ambiente ${n}/${total}\r`),
      });
      raw = enriched.produtos;
      ambientFilled = enriched.filled;
      process.stderr.write(`\n  ambientes novos: ${ambientFilled}\n`);
    } catch (err) {
      process.stderr.write(
        `\nSavane: enrich ambiente interrompido (${err?.message || err}); a gravar snapshot da listagem.\n`,
      );
    }
  }

  const snapshot = buildSnapshot(raw);
  const outDir = fabricanteDir(FABRICANTE.slug);
  const snapFile = snapshotPath(FABRICANTE.slug);
  const meta = {
    fabricante: FABRICANTE.slug,
    exportedAt: snapshot.exportedAt,
    count: snapshot.count,
    formatos: Object.keys(snapshot.por_formato || {}).length,
    ambientFilled,
  };

  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, ...meta }, null, 2));
    return;
  }

  ensureDir(outDir);
  writeJson(snapFile, snapshot);
  writeJson(metaPath(FABRICANTE.slug), meta);
  writeJson(indicePath(), upsertIndice(meta));

  console.log(JSON.stringify({ ok: true, ...meta, snapFile }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});