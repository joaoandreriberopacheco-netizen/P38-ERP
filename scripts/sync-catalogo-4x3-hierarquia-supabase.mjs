#!/usr/bin/env node
/**
 * Sincroniza hierarquia (H1–H4 + nome vitrine) do mapa Excel 4×3 → Supabase.
 * Apenas SKUs presentes no JSON gerado; o resto do cadastro não é alterado.
 *
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs           # dry-run
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { loadDotEnvFiles } from './base44-env.mjs';

loadDotEnvFiles();

const APPLY = process.argv.includes('--apply');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(__dirname, '../src/data/catalogo4x3Skus.generated.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const SKU_MAP = manifest.skus || {};

function normCodigo(s) {
  return String(s || '').trim().toUpperCase();
}

function normField(s) {
  const t = String(s ?? '').trim();
  return t ? t.toUpperCase() : null;
}

function patchFromRow(row) {
  const h1 = String(row.comp1 || '').trim();
  if (!h1) return null;
  const nome = String(row.novo_sku || row.sku_atual || '').trim();
  return {
    campo_hierarquico_1: h1.toUpperCase(),
    campo_hierarquico_2: normField(row.comp2),
    campo_hierarquico_3: normField(row.comp3),
    campo_hierarquico_4: normField(row.linha),
    campo_hierarquico_5: null,
    ...(nome ? { nome: nome.toUpperCase() } : {}),
  };
}

function fieldsDiffer(existing, patch) {
  for (const key of Object.keys(patch)) {
    const a = existing[key] == null ? null : String(existing[key]).trim().toUpperCase();
    const b = patch[key] == null ? null : String(patch[key]).trim().toUpperCase();
    if (a !== b) return true;
  }
  return false;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[sync-4x3-hierarquia] DATABASE_URL em falta.');
    process.exit(1);
  }

  const codes = Object.keys(SKU_MAP).map(normCodigo).filter(Boolean);
  console.log(`Mapa Excel: ${codes.length} SKU(s) · exportedAt=${manifest.exportedAt || '?'}`);

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const { rows: produtos } = await client.query(
    `select id, codigo_interno, nome,
            campo_hierarquico_1, campo_hierarquico_2, campo_hierarquico_3,
            campo_hierarquico_4, campo_hierarquico_5, ativo
     from produto
     where upper(trim(codigo_interno)) = any($1::text[])`,
    [codes],
  );

  const byCodigo = new Map(produtos.map((p) => [normCodigo(p.codigo_interno), p]));
  const missingInDb = codes.filter((c) => !byCodigo.has(c));

  const plan = [];
  for (const cod of codes) {
    const row = SKU_MAP[cod];
    const patch = patchFromRow(row);
    if (!patch) continue;
    const existing = byCodigo.get(cod);
    if (!existing) continue;
    if (!fieldsDiffer(existing, patch)) continue;
    plan.push({ cod, id: existing.id, de: existing, para: patch });
  }

  console.log(APPLY ? '=== APLICAR ===' : '=== DRY-RUN ===');
  console.log(`Encontrados no BD: ${produtos.length} · sem cadastro: ${missingInDb.length} · a atualizar: ${plan.length}`);
  if (missingInDb.length) {
    console.log(`  (ex. sem BD: ${missingInDb.slice(0, 8).join(', ')}${missingInDb.length > 8 ? '…' : ''})`);
  }
  for (const p of plan.slice(0, 12)) {
    console.log(`\n  ${p.cod}`);
    console.log(
      `    H: ${p.de.campo_hierarquico_1 || '—'} | ${p.de.campo_hierarquico_2 || '—'} | ${p.de.campo_hierarquico_3 || '—'}`,
    );
    console.log(
      ` → H: ${p.para.campo_hierarquico_1} | ${p.para.campo_hierarquico_2 || '—'} | ${p.para.campo_hierarquico_3 || '—'}`,
    );
    if (p.para.nome && normField(p.de.nome) !== normField(p.para.nome)) {
      console.log(`    nome: ${(p.de.nome || '—').slice(0, 60)} → ${p.para.nome.slice(0, 60)}`);
    }
  }
  if (plan.length > 12) console.log(`\n  … +${plan.length - 12} produto(s)`);

  if (!APPLY) {
    console.log('\nUse --apply para gravar no Supabase.');
    await client.end();
    return;
  }

  let ok = 0;
  for (const p of plan) {
    await client.query(
      `update produto set
         campo_hierarquico_1 = $2,
         campo_hierarquico_2 = $3,
         campo_hierarquico_3 = $4,
         campo_hierarquico_4 = $5,
         campo_hierarquico_5 = $6,
         nome = coalesce($7, nome),
         updated_at = now()
       where id = $1`,
      [
        p.id,
        p.para.campo_hierarquico_1,
        p.para.campo_hierarquico_2,
        p.para.campo_hierarquico_3,
        p.para.campo_hierarquico_4,
        p.para.campo_hierarquico_5,
        p.para.nome || null,
      ],
    );
    ok += 1;
  }
  console.log(`\nGravados: ${ok} produto(s).`);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});