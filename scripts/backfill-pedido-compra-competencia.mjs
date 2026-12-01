#!/usr/bin/env node
/**
 * Análise e backfill da coluna competencia em pedido_compra (YYYY-MM: data_emissao, senão created_at Tabatinga).
 *
 *   node scripts/backfill-pedido-compra-competencia.mjs
 *   node scripts/backfill-pedido-compra-competencia.mjs --apply
 *   node scripts/backfill-pedido-compra-competencia.mjs --apply --only-empty
 */
import { loadDotEnvFiles } from './base44-env.mjs';
import { resolveP38Secrets } from './p38-secrets.mjs';
import { connectPg } from './lib/pg-connect-ipv4.mjs';

loadDotEnvFiles();
resolveP38Secrets();

const apply = process.argv.includes('--apply');
const onlyEmpty = process.argv.includes('--only-empty');

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL em falta.');
  process.exit(1);
}

const client = await connectPg(databaseUrl);

const colExists = await client.query(`
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'pedido_compra' and column_name = 'competencia'
  ) as ok
`);

if (!colExists.rows[0]?.ok) {
  console.log(JSON.stringify({
    fase: 'analise',
    coluna_existe: false,
    mensagem: 'Aplicar migration 099_pedido_compra_competencia.sql antes do backfill.',
  }, null, 2));
  await client.end();
  process.exit(apply ? 1 : 0);
}

const impacto = await client.query(`
  with base as (
    select
      id,
      numero,
      competencia,
      created_at,
      data_emissao,
      coalesce(
        case when data_emissao is not null then to_char(data_emissao, 'YYYY-MM') else null end,
        to_char(coalesce(created_at, now()) at time zone 'America/Rio_Branco', 'YYYY-MM')
      ) as competencia_derivada,
      case when data_emissao is not null
        then to_char(data_emissao::timestamp at time zone 'America/Rio_Branco', 'YYYY-MM')
        else null end as mes_data_emissao,
      nullif(trim(dados->>'competencia'), '') as competencia_json
    from public.pedido_compra
  )
  select
    count(*)::int as total,
    count(*) filter (where created_at is null)::int as sem_created_at,
    count(*) filter (where competencia is null or trim(competencia) = '')::int as sem_competencia_coluna,
    count(*) filter (where competencia is not null and trim(competencia) <> '')::int as com_competencia_coluna,
    count(*) filter (where competencia_json is not null)::int as com_competencia_json,
    count(*) filter (
      where data_emissao is not null
        and created_at is not null
        and mes_data_emissao is distinct from competencia_derivada
    )::int as mes_emissao_difere_criacao,
    count(*) filter (
      where competencia is not null
        and competencia_derivada is not null
        and competencia <> competencia_derivada
    )::int as coluna_difere_derivada_criacao
  from base
`);

const amostraConflitos = await client.query(`
  select numero, competencia, competencia_derivada, mes_data_emissao, competencia_json
  from (
    select
      numero,
      competencia,
      coalesce(
        case when data_emissao is not null then to_char(data_emissao, 'YYYY-MM') else null end,
        to_char(coalesce(created_at, now()) at time zone 'America/Rio_Branco', 'YYYY-MM')
      ) as competencia_derivada,
      case when data_emissao is not null
        then to_char(data_emissao::timestamp at time zone 'America/Rio_Branco', 'YYYY-MM')
        else null end as mes_data_emissao,
      nullif(trim(dados->>'competencia'), '') as competencia_json
    from public.pedido_compra
  ) t
  where (mes_data_emissao is not null and mes_data_emissao is distinct from competencia_derivada)
     or (competencia_json is not null)
  order by numero
  limit 15
`);

const alvo = await client.query(`
  select count(*)::int as n
  from public.pedido_compra
  where ${
    onlyEmpty
      ? `(competencia is null or trim(competencia) = '')`
      : `true`
  }
    and created_at is not null
`);

const plano = {
  fase: apply ? 'apply' : 'analise',
  coluna_existe: true,
  only_empty: onlyEmpty,
  impacto: impacto.rows[0],
  pedidos_a_atualizar: alvo.rows[0]?.n ?? 0,
  amostra_conflitos: amostraConflitos.rows,
  plano_seguro: [
    '1. Deploy migration 099 (coluna + índice + default INSERT).',
    '2. Correr este script sem --apply e validar contagens.',
    '3. Backfill com --apply --only-empty (só NULL; não sobrescreve edições).',
    '4. Pedidos sem data_emissao nem created_at: preencher competencia manualmente na UI.',
  ],
};

console.log(JSON.stringify(plano, null, 2));

if (!apply) {
  console.log('\nDry-run. Use --apply [--only-empty] para gravar competencia (data_emissao, senão created_at).');
  await client.end();
  process.exit(0);
}

const upd = await client.query(`
  update public.pedido_compra pc
  set competencia = coalesce(
    case when pc.data_emissao is not null then to_char(pc.data_emissao, 'YYYY-MM') else null end,
    case when pc.created_at is not null
      then to_char(pc.created_at at time zone 'America/Rio_Branco', 'YYYY-MM')
      else null end
  )
  where (
    pc.data_emissao is not null
    or pc.created_at is not null
  )
    and (${
      onlyEmpty
        ? `(pc.competencia is null or trim(pc.competencia) = '')`
        : `true`
    })
`);

console.log(JSON.stringify({ atualizados: upd.rowCount }, null, 2));
await client.end();