#!/usr/bin/env node
/**
 * Conta produtos ativos “indefinidos” na árvore: comp1≈comp2≈comp3 ou só uma palavra
 * repetida, em famílias com 2+ SKUs (ex. vários RALO iguais).
 *
 *   node scripts/auditar-produtos-descricao-generica.mjs
 *   node scripts/auditar-produtos-descricao-generica.mjs --csv /tmp/genericos.csv
 */
import fs from 'node:fs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';

loadDotEnvFiles();

const PRODUTO_SELECT =
  'id,codigo_interno,nome,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,ativo';

function norm(s) {
  return String(s ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

function isPlaceholder(s) {
  const n = norm(s);
  return !n || n === '—' || n === '-' || /^\(SEM /i.test(String(s ?? '').trim());
}

function dedupeConsecutive(parts) {
  const out = [];
  for (const p of parts) {
    if (!p) continue;
    if (out.length === 0 || out[out.length - 1] !== p) out.push(p);
  }
  return out;
}

/** Partes distintas da composição (H1–H3). */
function discriminadorComposicao(p) {
  const raw = [
    isPlaceholder(p.campo_hierarquico_1) ? '' : norm(p.campo_hierarquico_1),
    isPlaceholder(p.campo_hierarquico_2) ? '' : norm(p.campo_hierarquico_2),
    isPlaceholder(p.campo_hierarquico_3) ? '' : norm(p.campo_hierarquico_3),
  ].filter(Boolean);
  return dedupeConsecutive(raw);
}

/** Rótulo que a lista costuma mostrar quando a migração “colapsou” a descrição. */
function nomeComposicaoConcatenado(p) {
  const parts = discriminadorComposicao(p);
  if (parts.length) return parts.join(' ');
  return norm(p.nome);
}

function camadasRedundantes(p) {
  const h1 = isPlaceholder(p.campo_hierarquico_1) ? '' : norm(p.campo_hierarquico_1);
  const h2 = isPlaceholder(p.campo_hierarquico_2) ? '' : norm(p.campo_hierarquico_2);
  const h3 = isPlaceholder(p.campo_hierarquico_3) ? '' : norm(p.campo_hierarquico_3);
  if (!h1) return false;
  const set = new Set([h1, h2, h3].filter(Boolean));
  return set.size === 1 && [h1, h2, h3].filter(Boolean).length >= 2;
}

/** SKU sem atributo que diferencie do produto compra (só H1 útil). */
function somenteProdutoCompra(p) {
  const h1 = isPlaceholder(p.campo_hierarquico_1) ? '' : norm(p.campo_hierarquico_1);
  if (!h1) return false;
  const h2 = isPlaceholder(p.campo_hierarquico_2) ? '' : norm(p.campo_hierarquico_2);
  const h3 = isPlaceholder(p.campo_hierarquico_3) ? '' : norm(p.campo_hierarquico_3);
  if (!h2 && !h3) return true;
  if (h2 === h1 && !h3) return true;
  if (h1 === h2 && h1 === h3) return true;
  return discriminadorComposicao(p).length <= 1;
}

function nomeColapsadoEmH1(p) {
  const h1 = isPlaceholder(p.campo_hierarquico_1) ? '' : norm(p.campo_hierarquico_1);
  const nome = norm(p.nome);
  if (!h1 || !nome) return false;
  return nome === h1;
}

async function fetchActiveProdutos(supabase) {
  const rows = [];
  const pageSize = 500;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('produto')
      .select(PRODUTO_SELECT)
      .eq('ativo', true)
      .not('codigo_interno', 'is', null)
      .order('codigo_interno', { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`produto: ${error.message}`);
    const batch = data || [];
    rows.push(...batch.filter((p) => String(p.codigo_interno ?? '').trim()));
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

async function main() {
  const csvPath = process.argv.includes('--csv')
    ? process.argv[process.argv.indexOf('--csv') + 1]
  : '';

  const supabase = requireP38SupabaseAdmin();
  const produtos = await fetchActiveProdutos(supabase);

  const byH1 = new Map();
  for (const p of produtos) {
    const h1 = isPlaceholder(p.campo_hierarquico_1) ? '' : norm(p.campo_hierarquico_1);
    const key = h1 || `(sem H1) ${norm(p.nome).slice(0, 40)}`;
    if (!byH1.has(key)) byH1.set(key, []);
    byH1.get(key).push(p);
  }

  const flagged = [];
  let gruposAfetados = 0;

  for (const [h1Key, membros] of byH1) {
    if (membros.length < 2) continue;

    const indefinidosNoGrupo = membros.filter(
      (p) =>
        somenteProdutoCompra(p)
        || camadasRedundantes(p)
        || nomeColapsadoEmH1(p),
    );

    if (indefinidosNoGrupo.length < 2) continue;

    const porRotulo = new Map();
    for (const p of indefinidosNoGrupo) {
      const rot = nomeComposicaoConcatenado(p);
      if (!porRotulo.has(rot)) porRotulo.set(rot, []);
      porRotulo.get(rot).push(p);
    }

    let grupoConta = false;
    for (const [rotulo, skus] of porRotulo) {
      if (skus.length < 2) continue;
      grupoConta = true;
      for (const p of skus) {
        flagged.push({
          codigo: p.codigo_interno,
          h1: p.campo_hierarquico_1,
          h2: p.campo_hierarquico_2,
          h3: p.campo_hierarquico_3,
          nome: p.nome,
          rotulo_lista: rotulo,
          familia_h1: h1Key,
          motivo: camadasRedundantes(p)
            ? 'camadas_repetidas'
            : nomeColapsadoEmH1(p)
              ? 'nome_igual_h1'
              : 'sem_atributos',
          colegas_mesmo_rotulo: skus.length,
          colegas_familia_h1: membros.length,
        });
      }
    }
    if (grupoConta) gruposAfetados += 1;
  }

  const uniqIds = new Set(flagged.map((f) => f.codigo));
  const topFamilias = [...byH1.entries()]
    .map(([k, arr]) => {
      const indef = arr.filter((p) => somenteProdutoCompra(p) || camadasRedundantes(p));
      return { familia: k, total: arr.length, indefinidos: indef.length };
    })
    .filter((x) => x.total >= 2 && x.indefinidos >= 2)
    .sort((a, b) => b.indefinidos - a.indefinidos)
    .slice(0, 25);

  console.log('=== Auditoria: descrição genérica / repetida (produtos ativos) ===');
  console.log(`Total SKUs ativos com código: ${produtos.length}`);
  console.log(`SKUs na situação “indefinida” (família 2+, rótulo repetido): ${uniqIds.size}`);
  console.log(`Famílias produto-compra (H1) com 2+ SKUs indefinidos: ${gruposAfetados}`);
  console.log('');
  console.log('Critério: mesmo H1 com 2+ SKUs sem comp2/comp3 úteis (ou H1=H2=H3 / nome=H1),');
  console.log('e pelo menos 2 SKUs com o mesmo rótulo na lista. Famílias com 1 SKU (ex. um CIMENTO) ficam de fora.');
  console.log('');
  console.log('Top famílias (H1) com mais SKUs “colapsados”:');
  for (const row of topFamilias) {
    console.log(`  ${row.indefinidos}/${row.total}  ${row.familia}`);
  }

  if (csvPath) {
    const header =
      'codigo_interno;familia_h1;rotulo_lista;h1;h2;h3;nome;motivo;colegas_mesmo_rotulo;colegas_familia_h1\n';
    const body = flagged
      .sort((a, b) => a.familia_h1.localeCompare(b.familia_h1) || a.codigo.localeCompare(b.codigo))
      .map((f) =>
        [
          f.codigo,
          f.familia_h1,
          f.rotulo_lista,
          f.h1,
          f.h2,
          f.h3,
          f.nome,
          f.motivo,
          f.colegas_mesmo_rotulo,
          f.colegas_familia_h1,
        ]
          .map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`)
          .join(';'),
      )
      .join('\n');
    fs.writeFileSync(csvPath, `\uFEFF${header}${body}\n`, 'utf8');
    console.log(`\nCSV: ${csvPath} (${flagged.length} linhas)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});