#!/usr/bin/env node
/**
 * Auditoria m²/caixa: descrição ERP vs JSON do catálogo PagLeve.
 * npm run catalogo:auditar-pagleve-m2-caixa
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseCsvFile } from '../lib/pagleveCsvIO.mjs';
import { parseM2CaixaFromDescricao } from '../lib/pagleveM2Caixa.mjs';
import { resolveEmbalagemFormigres } from '../lib/formigresEmbalagem.mjs';

const ROOT = process.cwd();
const CSV = process.env.PAGLEVE_CSV || path.join(ROOT, 'files', 'pagleve', 'pagleve-catalogo-ativo.csv');
const JSON_PATH = process.env.PAGLEVE_JSON || path.join(
  ROOT,
  'files',
  'pagleve',
  'classificacao',
  `pagleve-estoque-${new Date().toISOString().slice(0, 10)}.json`,
);

function main() {
  const { rows } = parseCsvFile(CSV);
  const byCodigoCsv = new Map(rows.map((r) => [String(r.codigo).trim(), r]));
  const catalog = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  const divergencias = [];
  const semM2 = [];
  const ok = [];

  for (const item of catalog.itens) {
    const cod = String(item.codigo_tintao || '').trim();
    const csvRow = byCodigoCsv.get(cod);
    const desc = csvRow?.descricao_erp || item.descricao_erp || '';
    const esperado = parseM2CaixaFromDescricao(desc);
    const atual = item.m2_por_caixa != null ? Number(item.m2_por_caixa) : null;

    if (esperado == null) {
      const fmt = String(item.formato || csvRow?.formato || '').replace(/×/g, 'x');
      const emb = fmt ? resolveEmbalagemFormigres({ formato: fmt }) : null;
      if (!atual && emb?.m2_por_caixa) {
        semM2.push({ codigo: cod, motivo: 'erp_sem_parenteses', formato: fmt, sugestao: emb.m2_por_caixa, desc: desc.slice(0, 55) });
      } else if (atual == null) {
        semM2.push({ codigo: cod, motivo: 'sem_dado', desc: desc.slice(0, 55) });
      } else {
        ok.push(cod);
      }
      continue;
    }
    if (atual == null) {
      semM2.push({ codigo: cod, motivo: 'falta_no_catalogo', esperado, desc: desc.slice(0, 55) });
    } else if (Math.abs(esperado - atual) > 0.011) {
      divergencias.push({ codigo: cod, esperado, atual, desc: desc.slice(0, 70) });
    } else {
      ok.push(cod);
    }
  }

  const out = path.join(ROOT, 'files', 'pagleve', `pagleve-auditoria-m2-caixa-${new Date().toISOString().slice(0, 10)}.json`);
  const payload = {
    geradoEm: new Date().toISOString(),
    csv: CSV,
    json: JSON_PATH,
    total: catalog.itens.length,
    ok: ok.length,
    divergencias: divergencias.length,
    pendencias: semM2.length,
    itens: { divergencias, semM2 },
  };
  fs.writeFileSync(out, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, ...payload, jsonOut: out }, null, 2));
}

main();