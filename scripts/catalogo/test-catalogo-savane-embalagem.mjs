#!/usr/bin/env node
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/savaneSnapshot.mjs';
import { resolveEmbalagemSavane } from '../lib/savaneEmbalagem.mjs';

const snapshot = loadSnapshotFromFile(readJson(snapshotPath('savane')));
if (!snapshot) {
  console.error('Snapshot ausente');
  process.exit(1);
}
const withM2 = snapshot.produtos.filter((p) => resolveEmbalagemSavane(p).m2_por_caixa);
const ok = withM2.length >= 50;
console.log(JSON.stringify({ ok, total: snapshot.produtos.length, comM2Caixa: withM2.length }, null, 2));
process.exit(ok ? 0 : 1);