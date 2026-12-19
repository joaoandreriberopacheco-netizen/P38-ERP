import { base44 } from '@/api/base44Client';
import { buildCffpVendasContextFromProdutos, isProdutoEstoqueCffp } from '@/lib/produtoEstoqueCffpFlags';
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabaseBrowserClient';

export function isProdutoAtivoCompra(produto) {
  if (!produto || typeof produto !== 'object') return false;
  if (produto.ativo === false) return false;
  if (produto.tipo === 'Serviço') return false;
  return true;
}

function rowsFromProdutoList(batch) {
  return Array.isArray(batch) ? batch : batch?.data ?? [];
}

/**
 * Lista todos os produtos ativos do catálogo (paginado com deduplicação).
 * Evita loop infinito quando a API ignora `skip` e repete a mesma página.
 */
export async function fetchProdutosAtivos(options = {}) {
  const { provided, pageSize = 500, maxPages = 40 } = options;

  if (Array.isArray(provided) && provided.length > 0) {
    return provided.filter(isProdutoAtivoCompra);
  }

  const byId = new Map();
  let skip = 0;

  for (let page = 0; page < maxPages; page += 1) {
    const batch = await base44.entities.Produto.list('-created_date', pageSize, skip);
    const rows = rowsFromProdutoList(batch);
    if (!rows.length) break;

    let novos = 0;
    for (const row of rows) {
      const id = row?.id;
      if (!id || byId.has(id)) continue;
      if (!isProdutoAtivoCompra(row)) continue;
      byId.set(id, row);
      novos += 1;
    }

    if (rows.length < pageSize) break;
    if (novos === 0) break;
    skip += pageSize;
  }

  return [...byId.values()];
}

/**
 * Lista todo o catálogo (paginado), incluindo inativos — necessário para margem bater com consulta de vendas.
 */
export async function fetchAllProdutosCatalogo(options = {}) {
  const { pageSize = 500, maxPages = 40 } = options;
  const byId = new Map();
  let skip = 0;

  for (let page = 0; page < maxPages; page += 1) {
    const batch = await base44.entities.Produto.list('-created_date', pageSize, skip);
    const rows = rowsFromProdutoList(batch);
    if (!rows.length) break;

    let novos = 0;
    for (const row of rows) {
      const id = row?.id;
      if (!id || byId.has(id)) continue;
      byId.set(id, row);
      novos += 1;
    }

    if (rows.length < pageSize) break;
    if (novos === 0) break;
    skip += pageSize;
  }

  return [...byId.values()];
}

/** Produtos com `estoque_cffp` direto no Postgres (garante flag mesmo se o list API omitir coluna). */
async function fetchProdutosEstoqueCffpSupabase() {
  if (!isSupabaseBrowserConfigured()) return [];
  try {
    const sb = getSupabaseBrowserClient();
    const { data, error } = await sb
      .from('produto')
      .select('id,nome,estoque_cffp,dados')
      .eq('estoque_cffp', true);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: row.id,
      nome: row.nome,
      estoque_cffp: true,
      dados: row.dados,
    }));
  } catch {
    return [];
  }
}

function mergeCatalogoComCffpSupabase(catalogo = [], cffpRows = []) {
  const byId = new Map();
  for (const p of catalogo) {
    if (p?.id) byId.set(String(p.id), p);
  }
  for (const p of cffpRows) {
    if (!p?.id) continue;
    const id = String(p.id);
    const prev = byId.get(id) || {};
    byId.set(id, { ...prev, ...p, estoque_cffp: true });
  }
  return [...byId.values()];
}

/** Catálogo + mapa CFFP (id e nome) para totais de venda. */
export async function fetchCffpVendasContext() {
  const [catalogo, cffpRows] = await Promise.all([
    fetchAllProdutosCatalogo().catch(() => []),
    fetchProdutosEstoqueCffpSupabase(),
  ]);
  const merged = mergeCatalogoComCffpSupabase(catalogo, cffpRows);
  const ctx = buildCffpVendasContextFromProdutos(merged);
  const temCatalogoCffp = merged.some(isProdutoEstoqueCffp) || cffpRows.length > 0;
  return { ...ctx, temCatalogoCffp };
}

export async function fetchTemCatalogoCffp() {
  const ctx = await fetchCffpVendasContext().catch(() => null);
  return Boolean(ctx?.temCatalogoCffp || ctx?.nomesCffp?.size > 0);
}
