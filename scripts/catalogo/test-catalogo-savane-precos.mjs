#!/usr/bin/env node
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { classificarSavane } from '../lib/savaneClassificar.mjs';
import { loadSnapshotFromFile } from '../lib/savaneSnapshot.mjs';
import { resolvePrecoSavane } from '../lib/savaneTabelaPrecos.mjs';

const snapshot = loadSnapshotFromFile(readJson(snapshotPath('savane')));
if (!snapshot) {
  console.error('Snapshot ausente');
  process.exit(1);
}

const byFaixa = {};
let semPreco = 0;
const samples = [];

for (const p of snapshot.produtos) {
  const classif = classificarSavane(p);
  const { preco, faixa, motivo } = resolvePrecoSavane(p, classif);
  if (preco == null) semPreco += 1;
  else {
    byFaixa[faixa || '?'] = (byFaixa[faixa || '?'] || 0) + 1;
    if (samples.length < 8) samples.push({ titulo: p.titulo, formato: p.formato, cat: p.categoria, preco, faixa });
  }
}

const ok = semPreco === 0 && snapshot.produtos.length >= 150;
console.log(JSON.stringify({
  ok,
  total: snapshot.produtos.length,
  comPreco: snapshot.produtos.length - semPreco,
  semPreco,
  porFaixa: byFaixa,
  amostra: samples,
}, null, 2));
process.exit(ok ? 0 : 1);