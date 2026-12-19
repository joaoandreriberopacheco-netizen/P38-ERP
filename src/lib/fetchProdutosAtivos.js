import { base44 } from '@/api/base44Client';
import { buildCffpVendasContextFromProdutos, isProdutoEstoqueCffp } from '@/lib/produtoEstoqueCffpFlags';
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabaseBrowserClient';
import { coletarProdutoIdsDosPedidos } from '@/lib/fetchPedidoVendaItens';

const PRODUTO_IDS_CHUNK = 80;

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

function mergeProdutosPorId(batches = []) {
  const byId = new Map();
  for (const list of batches) {
    for (const p of list || []) {
      if (!p?.id) continue;
      const id = String(p.id);
      const prev = byId.get(id) || {};
      const merged = { ...prev, ...p };
      if (isProdutoEstoqueCffp(p) || isProdutoEstoqueCffp(prev)) {
        merged.estoque_cffp = true;
      }
      byId.set(id, merged);
    }
  }
  return [...byId.values()];
}

function mergeCatalogoComCffpSupabase(catalogo = [], cffpRows = []) {
  return mergeProdutosPorId([catalogo, cffpRows.map((p) => ({ ...p, estoque_cffp: true }))]);
}

/** Flags frescas só dos produtos que aparecem nas vendas (id → estoque_cffp no Postgres). */
export async function fetchProdutosByIdsForCffp(produtoIds = []) {
  const unique = [...new Set((produtoIds || []).map((id) => String(id).trim()).filter(Boolean))];
  if (!unique.length) return [];

  const rows = [];
  if (isSupabaseBrowserConfigured()) {
    try {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        for (let i = 0; i < unique.length; i += PRODUTO_IDS_CHUNK) {
          const chunk = unique.slice(i, i + PRODUTO_IDS_CHUNK);
          const { data, error } = await sb
            .from('produto')
            .select('id,nome,estoque_cffp,dados')
            .in('id', chunk);
          if (!error && data?.length) rows.push(...data);
        }
      }
    } catch {
      /* fallback base44 */
    }
  }

  const found = new Set(rows.map((r) => String(r.id)));
  const missing = unique.filter((id) => !found.has(id));
  if (missing.length && base44?.entities?.Produto?.filter) {
    for (let i = 0; i < missing.length; i += 40) {
      const chunk = missing.slice(i, i + 40);
      try {
        const batch = await base44.entities.Produto.filter({ id: { $in: chunk } });
        const list = Array.isArray(batch) ? batch : batch?.data ?? [];
        if (list.length) rows.push(...list);
      } catch {
        await Promise.all(
          chunk.map((id) => base44.entities.Produto.get(id).catch(() => null)),
        ).then((gets) => {
          gets.filter(Boolean).forEach((p) => rows.push(p));
        });
      }
    }
  }

  return rows;
}

/**
 * Contexto CFFP olhando item a item: para cada linha de venda, carrega o cadastro do produto
 * e usa `estoque_cffp` (e nome legado) antes de somar.
 */
export async function fetchCffpVendasContextForPedidos(pedidos = []) {
  const idsNasVendas = coletarProdutoIdsDosPedidos(pedidos);
  const [cffpRows, vendidos] = await Promise.all([
    fetchProdutosEstoqueCffpSupabase().catch(() => []),
    fetchProdutosByIdsForCffp(idsNasVendas).catch(() => []),
  ]);
  const merged = mergeProdutosPorId([cffpRows, vendidos]);
  const ctx = buildCffpVendasContextFromProdutos(merged);
  const temCatalogoCffp = merged.some(isProdutoEstoqueCffp) || cffpRows.length > 0;
  return { ...ctx, temCatalogoCffp };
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
