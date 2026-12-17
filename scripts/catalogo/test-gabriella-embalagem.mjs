#!/usr/bin/env node
import { resolveEmbalagemGabriella } from '../lib/gabriellaEmbalagem.mjs';

const cases = [
  { formato: '7.5x30.5', m2_por_caixa: 1.12 },
  { formato: '7x22', m2_por_caixa: 0.96 },
  { formato: '45x45', m2_por_caixa: 1.45 },
  { formato: '60X60' },
];

const results = cases.map((prod) => {
  const emb = resolveEmbalagemGabriella(prod);
  return {
    formato: prod.formato,
    caixas_por_palete: emb.caixas_por_palete,
    m2_por_palete: emb.m2_por_palete,
    ok: emb.caixas_por_palete != null && emb.m2_por_palete != null,
  };
});

const ok = results.every((r) => r.ok);
console.log(JSON.stringify({ ok, results }, null, 2));
process.exit(ok ? 0 : 1);