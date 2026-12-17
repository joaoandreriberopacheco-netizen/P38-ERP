#!/usr/bin/env node
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { classificarCejatel } from '../lib/classificarCejatel.mjs';
import { loadSnapshotFromFile } from '../lib/cejatelSnapshot.mjs';
import { resolvePrecoCejatel, TABELA_CEJATEL_META } from '../lib/cejatelTabelaPrecos.mjs';

const snapshot = loadSnapshotFromFile(readJson(snapshotPath('cejatel')));
if (!snapshot?.produtos?.length) {
  console.error('Snapshot Cejatel ausente — correr npm run catalogo:snapshot-cejatel');
  process.exit(1);
}

const byFaixa = {};
let semPreco = 0;
const byMarca = {};
const samples = [];

for (const p of snapshot.produtos) {
  const classif = classificarCejatel(p);
  const { preco, faixa } = resolvePrecoCejatel(p, classif, { marcaNome: p.marca_nome });
  const mk = p.marca_nome || '?';
  if (!byMarca[mk]) byMarca[mk] = { com: 0, sem: 0 };
  if (preco == null) {
    semPreco += 1;
    byMarca[mk].sem += 1;
  } else {
    byFaixa[faixa || '?'] = (byFaixa[faixa || '?'] || 0) + 1;
    byMarca[mk].com += 1;
    if (samples.length < 6) {
      samples.push({
        titulo: p.titulo,
        marca: p.marca_nome,
        formato: p.formato,
        preco,
        faixa,
      });
    }
  }
}

const total = snapshot.produtos.length;
const comPreco = total - semPreco;
const ok =
  comPreco >= 120
  && semPreco <= 35
  && (TABELA_CEJATEL_META.tipo.includes('exportadora') || TABELA_CEJATEL_META.tipo.includes('ficticio'))
  && TABELA_CEJATEL_META.markupCatalogoPct === 16.25;

console.log(
  JSON.stringify(
    {
      ok,
      tabela: TABELA_CEJATEL_META.tipo,
      aviso: TABELA_CEJATEL_META.aviso,
      total,
      comPreco,
      semPreco,
      porFaixa: byFaixa,
      porMarca: byMarca,
      amostra: samples,
    },
    null,
    2,
  ),
);
process.exit(ok ? 0 : 1);