import { pedidoVendaItemToLegacyMirror } from '@/lib/pedidoVendaItemContract';
import { getSupabaseBrowserClient, isSupabaseBrowserConfigured } from '@/lib/supabaseBrowserClient';
import { normalizeMargemPedidoVendaItem } from '@/lib/margemKpiNormalize';

const CHUNK_SIZE = 40;

async function fetchRowsByCampoIn(entity, field, ids = []) {
  const unique = [...new Set((ids || []).filter(Boolean))];
  if (!unique.length || !entity?.filter) return [];

  const allRows = [];
  for (let i = 0; i < unique.length; i += CHUNK_SIZE) {
    const chunk = unique.slice(i, i + CHUNK_SIZE);
    try {
      const rows = await entity.filter({ [field]: { $in: chunk } });
      if (Array.isArray(rows) && rows.length > 0) {
        allRows.push(...rows);
        continue;
      }
    } catch {
      /* fallback abaixo */
    }
    const batches = await Promise.all(
      chunk.map((id) => entity.filter({ [field]: id }).catch(() => [])),
    );
    batches.flat().forEach((row) => allRows.push(row));
  }
  return allRows;
}

/**
 * Busca linhas canónicas PedidoVendaItem para vários pedidos.
 * @returns {Map<string, object[]>} pedido_venda_id → linhas ordenadas
 */
export async function fetchPedidoVendaItensPorPedidos(base44, pedidoIds = []) {
  const ids = [...new Set((pedidoIds || []).filter(Boolean))];
  const byPedido = new Map();
  if (!ids.length) return byPedido;

  const pvi = base44?.entities?.PedidoVendaItem;
  if (!pvi?.filter) return byPedido;

  const allRows = await fetchRowsByCampoIn(pvi, 'pedido_venda_id', ids);

  for (const row of allRows) {
    const pid = String(row?.pedido_venda_id ?? '').trim();
    if (!pid) continue;
    if (!byPedido.has(pid)) byPedido.set(pid, []);
    byPedido.get(pid).push(row);
  }

  for (const rows of byPedido.values()) {
    rows.sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
  }

  return byPedido;
}

/** IDs de produto nas linhas hidratadas (para consultar estoque_cffp item a item). */
export function coletarProdutoIdsDosPedidos(pedidos = []) {
  const ids = new Set();
  for (const pedido of pedidos || []) {
    if (!Array.isArray(pedido?.itens)) continue;
    for (const item of pedido.itens) {
      if (!item || typeof item !== 'object') continue;
      const id = String(
        item.produto_id
          || item.produtoId
          || item.dados?.produto_id
          || '',
      ).trim();
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

export function linhasPedidoVendaToLegacyItens(linhas = []) {
  return (linhas || []).map(pedidoVendaItemToLegacyMirror).filter(
    (item) => item?.produto_id || String(item?.produto_nome || '').trim(),
  );
}

async function fetchPedidoVendaItensPorPedidosSupabase(pedidoIds = []) {
  const ids = [...new Set((pedidoIds || []).filter(Boolean))];
  const byPedido = new Map();
  if (!ids.length || !isSupabaseBrowserConfigured()) return byPedido;

  const sb = getSupabaseBrowserClient();
  if (!sb) return byPedido;

  const CHUNK = 60;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    try {
      const { data, error } = await sb
        .from('pedido_venda_item')
        .select(
          'id,pedido_venda_id,produto_id,produto_nome,ordem,quantidade_comercial,quantidade_base,'
          + 'total,preco_unitario_fator1,preco_unitario_comercial,unidade_sigla,fator_aplicado,'
          + 'desconto_unitario_fator1,produto_unidade_id',
        )
        .in('pedido_venda_id', chunk);
      if (error || !data?.length) continue;
      for (const row of data) {
        const pid = String(row?.pedido_venda_id ?? '').trim();
        if (!pid) continue;
        if (!byPedido.has(pid)) byPedido.set(pid, []);
        byPedido.get(pid).push(normalizeMargemPedidoVendaItem(row));
      }
    } catch {
      /* fallback silencioso */
    }
  }

  for (const rows of byPedido.values()) {
    rows.sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
  }
  return byPedido;
}

function attachItensPedido(pedido, itens, fonte) {
  const { itens: _i, _itens_fonte: _f, ...rest } = pedido || {};
  return {
    ...rest,
    itens,
    _itens_fonte: fonte,
  };
}

function readLegacyItensEspelho(pedido = {}) {
  if (Array.isArray(pedido?.itens) && pedido.itens.length > 0) {
    return pedido.itens;
  }
  const dadosItens = pedido?.dados?.itens;
  if (Array.isArray(dadosItens) && dadosItens.length > 0) {
    return dadosItens;
  }
  return [];
}

/** Hidrata um pedido antes de devolução/troca (itens em PedidoVendaItem SQL). */
export async function hydratePedidoVendaParaDevolucao(base44, pedido) {
  if (!pedido?.id) return pedido;
  const [hydrated] = await hydratePedidosVendaItensFromSql(base44, [pedido]);
  return hydrated || pedido;
}

/** Hidrata `itens`: SQL (PedidoVendaItem) primeiro; fallback JSON legado só na leitura. */
export async function hydratePedidosVendaItensFromSql(base44, pedidos = []) {
  if (!Array.isArray(pedidos) || !pedidos.length) return pedidos || [];

  const pedidoIds = pedidos.map((p) => p.id).filter(Boolean);
  const byPedido = await fetchPedidoVendaItensPorPedidos(base44, pedidoIds);
  const missingIds = pedidoIds.filter((id) => !byPedido.get(String(id))?.length);
  if (missingIds.length) {
    const supa = await fetchPedidoVendaItensPorPedidosSupabase(missingIds);
    for (const [pid, rows] of supa.entries()) {
      if (rows?.length) byPedido.set(pid, rows);
    }
  }

  return pedidos.map((pedido) => {
    const pid = String(pedido?.id ?? '').trim();
    const sqlRows = byPedido.get(pid);
    if (sqlRows?.length) {
      return attachItensPedido(pedido, linhasPedidoVendaToLegacyItens(sqlRows), 'sql');
    }
    const legado = readLegacyItensEspelho(pedido);
    if (legado.length) {
      return attachItensPedido(pedido, legado, 'json-legado');
    }
    return attachItensPedido(pedido, [], 'vazio');
  });
}
