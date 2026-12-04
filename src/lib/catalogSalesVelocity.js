import {
  isCatalogEstoqueVirtualAtivo,
  resolveCatalogEstoqueExibicao,
} from '@/lib/catalogEstoqueVirtual';
import {
  formatEstoqueApresentacao,
  formatQuantidadeCatalogoApresentacao,
  resolveCommercialDisplay,
} from '@/lib/productUnits';

const DIAS_MEDIA = 30;

/** Mesma regra de elegibilidade do catálogo ABCD (sem importar calcularIepProdutos). */
function pedidoElegivelVendas(pedido) {
  const status = String(pedido?.status ?? '');
  if (status === 'Cancelado') return false;
  const tipo = String(pedido?.tipo ?? 'PDV').trim().toUpperCase();
  if (tipo === 'PEDIDO') return true;
  if (tipo === 'PDV' || tipo.startsWith('PDV ')) return true;
  return false;
}

function lineQuantityBaseVendas(item) {
  const qtyBase = Number(item?.quantidade_base);
  if (Number.isFinite(qtyBase) && qtyBase > 0) return qtyBase;

  const qCom = Number(item?.quantidade_comercial ?? item?.quantidade ?? item?.qtd) || 0;
  const fator = Number(item?.fator_conversao ?? item?.fator_aplicado) || 1;
  if (qCom > 0) return qCom * fator;

  if (Number.isFinite(qtyBase) && qtyBase !== 0) return qtyBase;
  return 0;
}

function parsePedidoVendaDate(pedido) {
  const rawDate = pedido?.created_date ?? pedido?.created_at;
  if (!rawDate) return null;
  const saleDate = new Date(rawDate);
  if (Number.isNaN(saleDate.getTime())) return null;
  return saleDate;
}

function vendaItemDedupeKey(item, pedidoId = '') {
  const lineId = item?.id ?? item?.pedido_venda_item_id;
  if (lineId != null && String(lineId).trim()) return `line:${lineId}`;
  const pid = String(item?.produto_id ?? item?.produtoId ?? '').trim();
  const pvid = String(item?.pedido_venda_id ?? pedidoId ?? '').trim();
  const qb = Number(item?.quantidade_base);
  const qc = Number(item?.quantidade_comercial ?? item?.quantidade);
  return `fallback:${pvid}:${pid}:${qb}:${qc}`;
}

function accumulateVelocityForItem(map, prodId, product, item, saleDate, cut30, cut60, countedKeys) {
  if (!product) return;
  const in60 = saleDate >= cut60;
  if (!in60) return;
  const in30 = saleDate >= cut30;

  const qtyBase = lineQuantityBaseVendas(item);
  if (qtyBase <= 0) return;

  if (countedKeys) {
    const key = vendaItemDedupeKey(item, item?.pedido_venda_id);
    if (countedKeys.has(key)) return;
    countedKeys.add(key);
  }

  const resolved = resolveCommercialDisplay(
    product,
    qtyBase,
    item.unidade_medida || item.unidade_sigla || product.unidade_principal || 'UN',
  );

  if (!map[prodId]) {
    map[prodId] = emptyVelocity(product);
  }

  map[prodId].qtd60 += resolved.quantidade || 0;
  if (in30) map[prodId].qtd30 += resolved.quantidade || 0;
  map[prodId].unidade = resolved.unidade || map[prodId].unidade;
}

function resolveSkuUnidade(produto) {
  const apresent = formatEstoqueApresentacao(produto);
  if (apresent?.sigla) return apresent.sigla;
  return String(produto?.unidade_principal || 'UN').trim().toUpperCase() || 'UN';
}

function emptyVelocity(produto) {
  return {
    qtd30: 0,
    qtd60: 0,
    unidade: resolveSkuUnidade(produto),
  };
}

/**
 * Agrega quantidades vendidas por SKU em janelas de 30 e 60 dias.
 * Usa unidade comercial (mesma regra do Relatório de Margem).
 */
/**
 * @param {object[]} produtos
 * @param {object[]} pedidos
 * @param {{ itensPorProduto?: Record<string, object[]> }} [opts]
 */
export function buildCatalogSalesVelocityMap(produtos = [], pedidos = [], opts = {}) {
  const itensPorProduto = opts?.itensPorProduto || null;
  const prodMap = Object.fromEntries(
    (produtos || [])
      .filter((p) => p?.id != null)
      .map((p) => [String(p.id), p]),
  );
  const map = {};

  const now = new Date();
  const cut30 = new Date(now);
  cut30.setDate(cut30.getDate() - 30);
  const cut60 = new Date(now);
  cut60.setDate(cut60.getDate() - 60);

  const pedidoById = Object.fromEntries(
    (pedidos || [])
      .filter((p) => p?.id != null)
      .map((p) => [String(p.id), p]),
  );
  const countedKeys = new Set();

  for (const pedido of pedidos || []) {
    if (!pedidoElegivelVendas(pedido)) continue;
    const saleDate = parsePedidoVendaDate(pedido);
    if (!saleDate || saleDate < cut60) continue;

    for (const item of pedido.itens || []) {
      const prodId = String(item?.produto_id ?? item?.produtoId ?? '').trim();
      if (!prodId) continue;
      accumulateVelocityForItem(
        map,
        prodId,
        prodMap[prodId],
        item,
        saleDate,
        cut30,
        cut60,
        countedKeys,
      );
    }
  }

  if (itensPorProduto && typeof itensPorProduto === 'object') {
    for (const [prodIdRaw, linhas] of Object.entries(itensPorProduto)) {
      const prodId = String(prodIdRaw).trim();
      const product = prodMap[prodId];
      if (!product || !Array.isArray(linhas)) continue;

      for (const item of linhas) {
        const pvid = String(item?.pedido_venda_id ?? '').trim();
        if (!pvid) continue;

        const pedido = pedidoById[pvid];
        if (!pedido || !pedidoElegivelVendas(pedido)) continue;
        const saleDate = parsePedidoVendaDate(pedido);
        if (!saleDate || saleDate < cut60) continue;

        accumulateVelocityForItem(
          map,
          prodId,
          product,
          item,
          saleDate,
          cut30,
          cut60,
          countedKeys,
        );
      }
    }
  }

  for (const produto of produtos || []) {
    const id = String(produto?.id ?? '');
    if (!id) continue;
    if (!map[id]) map[id] = emptyVelocity(produto);
  }

  return map;
}

/** Soma velocidade de vendas para linhas de grupo (mesma unidade ou travessão). */
export function aggregateCatalogSalesVelocity(skus = [], velocityMap = {}) {
  if (!skus?.length) {
    return { qtd30: 0, qtd60: 0, unidade: null };
  }

  let qtd30 = 0;
  let qtd60 = 0;
  const units = new Set();

  for (const sku of skus) {
    const v = velocityMap[String(sku?.id)] || emptyVelocity(sku);
    qtd30 += v.qtd30 || 0;
    qtd60 += v.qtd60 || 0;
    if (v.unidade) units.add(String(v.unidade).trim().toUpperCase());
  }

  return {
    qtd30,
    qtd60,
    unidade: units.size === 1 ? [...units][0] : null,
  };
}

export { DIAS_MEDIA };

/** Fator do estoque mínimo / ponto de pedido: 0,5 × lead time (com velocidade de venda). */
export const ESTOQUE_MINIMO_LT_FATOR = 0.5;

/** Projeção de 30 dias a partir da média diária dos últimos 60 dias: (qtd60 / 60) × 30. */
export function getCatalogMedia30dFrom60d(velocity) {
  const qtd60 = Number(velocity?.qtd60) || 0;
  return qtd60 / 2;
}

export function formatCatalogSalesQuantity(qty, unidade, { tilde = false, dashIfZero = true } = {}) {
  const n = Number(qty) || 0;
  if (dashIfZero && n <= 0) return null;
  const formatted = n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const prefix = tilde ? '~' : '';
  if (unidade) return `${prefix}${formatted} ${unidade}`;
  return `${prefix}${formatted}`;
}

/** Texto da coluna «Média 30d» (média dos últimos 60d projetada em 30d). */
export function formatCatalogMedia30d(velocity, options = {}) {
  return formatCatalogSalesQuantity(
    getCatalogMedia30dFrom60d(velocity),
    velocity?.unidade,
    options,
  );
}

/** Estoque na mesma unidade exibida na coluna «Estoque» do catálogo. */
export function getCatalogEstoqueExibicaoQuantidade(produto, catalogStockContext = null) {
  if (isCatalogEstoqueVirtualAtivo(catalogStockContext)) {
    return resolveCatalogEstoqueExibicao(produto, catalogStockContext);
  }
  const apresent = formatEstoqueApresentacao(produto);
  if (apresent) {
    return { quantidade: Number(apresent.quantidade) || 0, unidade: apresent.sigla };
  }
  const unidade = String(produto?.unidade_principal || 'UN').trim().toUpperCase() || 'UN';
  return { quantidade: Number(produto?.estoque_atual) || 0, unidade };
}

/** Ponto futuro = estoque atual − média 30d (mesmas unidades da coluna Média 30d). */
export function getCatalogPontoFuturo(produto, velocity, catalogStockContext = null) {
  const { quantidade: estoque } = getCatalogEstoqueExibicaoQuantidade(produto, catalogStockContext);
  const media30 = getCatalogMedia30dFrom60d(velocity);
  return estoque - media30;
}

/** Texto da coluna «Ponto futuro» (estoque atual − média 30d). */
export function formatCatalogPontoFuturo(produto, velocity, options = {}, catalogStockContext = null) {
  const est = getCatalogEstoqueExibicaoQuantidade(produto, catalogStockContext);
  const media30 = getCatalogMedia30dFrom60d(velocity);
  if (est.quantidade === 0 && media30 <= 0) return null;
  const unidade = velocity?.unidade || est.unidade;
  return formatCatalogPontoFuturoQuantidade(
    getCatalogPontoFuturo(produto, velocity, catalogStockContext),
    unidade,
    options,
  );
}

export function formatCatalogPontoFuturoQuantidade(ponto, unidade, options = {}) {
  const qty = Number(ponto);
  if (!Number.isFinite(qty)) return null;
  const abs = Math.abs(qty);
  const text = formatCatalogSalesQuantity(abs, unidade, { ...options, dashIfZero: false });
  if (!text) {
    if (qty === 0 && unidade) return `0 ${unidade}`;
    return null;
  }
  if (qty < 0) return `−${text.replace(/^~/, '')}`;
  return text;
}

/** Lead time do produto (tempo_reposicao_dias) ou padrão. */
export function getCatalogLeadTimeDias(produto, leadTimePadrao = 20) {
  return Math.max(1, Number(produto?.tempo_reposicao_dias) || leadTimePadrao);
}

/** Ponto de pedido esperado (unidade comercial): Média 30d × 0,5 × (lead time ÷ 30). */
export function getCatalogPontoEsperadoLt(velocity, leadTimeDias = 20) {
  const media30 = getCatalogMedia30dFrom60d(velocity);
  const lt = Math.max(1, Number(leadTimeDias) || 20);
  if (media30 <= 0) return 0;
  return (media30 * lt * ESTOQUE_MINIMO_LT_FATOR) / DIAS_MEDIA;
}

export function formatCatalogPontoEsperadoLt(velocity, leadTimeDias = 20, options = {}) {
  return formatCatalogSalesQuantity(
    getCatalogPontoEsperadoLt(velocity, leadTimeDias),
    velocity?.unidade,
    options,
  );
}

/** Converte meta de estoque (unidade base) para texto comercial — alinha com Estoque e Média 30d. */
export function formatCatalogMetaQuantidade(produto, quantidadeBase, options = {}) {
  const qtyBase = Number(quantidadeBase) || 0;
  if (qtyBase <= 0 && options.dashIfZero !== false) return null;
  const ap = formatQuantidadeCatalogoApresentacao(produto, qtyBase);
  return formatCatalogSalesQuantity(ap.quantidade, ap.sigla, options);
}

/** Soma ponto esperado (LT) dos SKUs do grupo na unidade comercial quando homogénea. */
export function aggregateCatalogPontoEsperadoLt(skus = [], salesVelocityMap = {}, leadTimePadrao = 20) {
  let quantidade = 0;
  const units = new Set();

  for (const sku of skus) {
    const velocity = salesVelocityMap[String(sku?.id)];
    const lt = getCatalogLeadTimeDias(sku, leadTimePadrao);
    const ponto = getCatalogPontoEsperadoLt(velocity, lt);
    quantidade += ponto;
    if (velocity?.unidade) units.add(String(velocity.unidade).trim().toUpperCase());
  }

  return {
    quantidade,
    unidade: units.size === 1 ? [...units][0] : null,
  };
}

/**
 * Vendas 60d de um SKU (base + comercial) — mesma regra da coluna Média 30d.
 * @returns {{ qtd60Base: number, qtd60Commercial: number, unidade: string|null, teveVenda: boolean }}
 */
export function aggregateProductSalesVelocity(produto, pedidos = []) {
  if (!produto?.id) {
    return { qtd60Base: 0, qtd60Commercial: 0, unidade: null, teveVenda: false };
  }

  const prodId = String(produto.id);
  let qtd60Base = 0;
  let qtd60Commercial = 0;
  let unidade = resolveSkuUnidade(produto);

  const now = new Date();
  const cut60 = new Date(now);
  cut60.setDate(cut60.getDate() - 60);

  for (const pedido of pedidos || []) {
    if (!pedidoElegivelVendas(pedido)) continue;
    const rawDate = pedido?.created_date ?? pedido?.created_at;
    if (!rawDate) continue;
    const saleDate = new Date(rawDate);
    if (Number.isNaN(saleDate.getTime()) || saleDate < cut60) continue;

    for (const item of pedido.itens || []) {
      const itemProdId = String(item?.produto_id ?? item?.produtoId ?? '');
      if (itemProdId !== prodId) continue;

      const qtyBase = lineQuantityBaseVendas(item);
      const resolved = resolveCommercialDisplay(
        produto,
        qtyBase,
        item.unidade_medida || produto.unidade_principal || 'UN',
      );
      qtd60Base += qtyBase || 0;
      qtd60Commercial += resolved.quantidade || 0;
      if (resolved.unidade) unidade = resolved.unidade;
    }
  }

  return {
    qtd60Base,
    qtd60Commercial,
    unidade,
    teveVenda: qtd60Base > 0,
  };
}

/** Média diária (unidade base) nos últimos 60 dias corridos — alinha com a coluna Média 30d. */
export function calcularMediaDiaVendas60dCalendario(produto, pedidos = []) {
  const agg = aggregateProductSalesVelocity(produto, pedidos);
  const mediaDia = agg.qtd60Base > 0 ? agg.qtd60Base / 60 : 0;
  return {
    mediaDia,
    quantidade_limpa_60d: agg.qtd60Base,
    quantidade_comercial_60d: agg.qtd60Commercial,
    diasJanela: 60,
    teveVenda: agg.teveVenda,
    teveMedia: mediaDia > 0,
    unidade_comercial: agg.unidade,
  };
}

export const CATALOG_SALES_WINDOW_LABELS = {
  '30d': 'vendas nos últimos 30 dias',
  '60d': 'vendas nos últimos 60 dias',
};

export function normalizeCatalogSalesWindow(window) {
  return window === '30d' ? '30d' : '60d';
}

export function getCatalogSalesQty(velocity, window = '60d') {
  if (!velocity) return 0;
  const w = normalizeCatalogSalesWindow(window);
  return Number(w === '30d' ? velocity.qtd30 : velocity.qtd60) || 0;
}

/** Produto entrou no relatório só se teve quantidade vendida > 0 na janela. */
export function produtoTeveVendaNaJanela(velocity, window = '60d') {
  return getCatalogSalesQty(velocity, window) > 0;
}

export function filterProdutosComVendasNaJanela(produtos, velocityMap, window = '60d') {
  const w = normalizeCatalogSalesWindow(window);
  return (produtos || []).filter((p) => {
    if (!p?.id) return false;
    return produtoTeveVendaNaJanela(velocityMap[String(p.id)], w);
  });
}

/** Inclusão no relatório unificado 30+60d: vendeu em qualquer uma das janelas. */
export function produtoTeveVenda30ou60d(velocity) {
  return produtoTeveVendaNaJanela(velocity, '30d') || produtoTeveVendaNaJanela(velocity, '60d');
}

export function filterProdutosComVendas30ou60d(produtos, velocityMap) {
  return (produtos || []).filter((p) => {
    if (!p?.id) return false;
    return produtoTeveVenda30ou60d(velocityMap[String(p.id)]);
  });
}

/** Estoque comercial > 0 (mesma ideia do atalho «somente positivos» do catálogo). */
export function produtoTemEstoquePositivo(produto, catalogStockContext = null) {
  if (isCatalogEstoqueVirtualAtivo(catalogStockContext)) {
    return getCatalogEstoqueExibicaoQuantidade(produto, catalogStockContext).quantidade > 0;
  }
  return (Number(produto?.estoque_atual) || 0) > 0;
}

/**
 * Critério do relatório v2: entra se teve venda em 30/60d OU tem estoque > 0.
 * Os filtros do catálogo (categoria, busca, etc.) aplicam-se antes, na lista recebida.
 */
export function produtoIncluirRelatorioVendasV2(produto, velocity, catalogStockContext = null) {
  return produtoTeveVenda30ou60d(velocity) || produtoTemEstoquePositivo(produto, catalogStockContext);
}

export function filterProdutosRelatorioVendasV2(produtos, velocityMap, catalogStockContext = null) {
  return (produtos || []).filter((p) => {
    if (!p?.id) return false;
    return produtoIncluirRelatorioVendasV2(p, velocityMap[String(p.id)], catalogStockContext);
  });
}
