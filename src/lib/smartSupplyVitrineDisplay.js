/**
 * Apresentação SMART SUPPLY na mesma linguagem do Catálogo (unidade de vitrine).
 */
import {
  aggregateCatalogSalesVelocity,
  formatCatalogMetaQuantidade,
  formatCatalogPontoFuturoQuantidade,
  formatCatalogSalesQuantity,
  getCatalogMedia30dFrom60d,
} from '@/lib/catalogSalesVelocity';
import {
  buildSnapshotExibicaoComercial,
  formatQuantidadeCatalogoApresentacao,
} from '@/lib/productUnits';

/** Soma quantidades base dos SKUs em vitrine quando o grupo é homogéneo (como metas no catálogo). */
export function aggregateSmartSupplyQuantidadeVitrine(skus, getBaseQty) {
  if (!skus?.length) return { mode: 'empty', quantidade: 0 };
  const rows = skus.map((p) => {
    const base = Number(getBaseQty(p)) || 0;
    return {
      ap: formatQuantidadeCatalogoApresentacao(p, base),
      base,
    };
  });
  const allDisp = rows.every((x) => x.ap);
  if (allDisp) {
    const s0 = rows[0].ap.sigla;
    if (rows.every((x) => x.ap.sigla === s0)) {
      const quantidade = rows.reduce((s, x) => s + (Number(x.ap.quantidade) || 0), 0);
      return { mode: 'display', quantidade, sigla: s0 };
    }
  }
  const quantidade = rows.reduce((s, x) => s + x.base, 0);
  return {
    mode: 'mixed',
    quantidade,
    sigla: String(skus[0]?.unidade_principal || 'UN').trim().toUpperCase() || 'UN',
  };
}

export function formatSmartSupplyPontoFuturoVitrine(produto, pontoFuturoBase) {
  const qty = Number(pontoFuturoBase);
  if (!Number.isFinite(qty)) return '—';
  const snap = buildSnapshotExibicaoComercial(produto);
  const ap = formatQuantidadeCatalogoApresentacao(snap, Math.abs(qty));
  const formatted = formatCatalogSalesQuantity(ap.quantidade, ap.sigla, { dashIfZero: false });
  if (!formatted) {
    if (qty === 0 && ap.sigla) return `0 ${ap.sigla}`;
    return '—';
  }
  if (qty < 0) return `−${formatted.replace(/^~/, '')}`;
  return formatted;
}

/** Média/dia na unidade de vitrine (mesma regra que metas no catálogo). */
export function formatSmartSupplyMediaDiaVitrine(produto, mediaDiaBase, salesVelocityMap = null) {
  const m = Number(mediaDiaBase) || 0;
  if (!(m > 0)) return '—';
  const fromMeta = formatCatalogMetaQuantidade(produto, m, { dashIfZero: false });
  if (fromMeta) return fromMeta;
  const vel = salesVelocityMap?.[String(produto?.id)];
  if (vel && (Number(vel.qtd60) || 0) > 0 && vel.unidade) {
    const mediaDia = getCatalogMedia30dFrom60d(vel) / 30;
    return formatCatalogSalesQuantity(mediaDia, vel.unidade, { dashIfZero: false }) || '—';
  }
  const ap = formatQuantidadeCatalogoApresentacao(produto, m);
  const q = Number(ap.quantidade);
  if (Number.isFinite(q) && q > 0) {
    return formatCatalogSalesQuantity(q, ap.sigla, { dashIfZero: false }) || '—';
  }
  const un = String(ap.sigla || produto?.unidade_principal || 'UN').trim();
  return `${m.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${un}`;
}

export function rollupGroupMediaDiaVitrine(skus, salesVelocityMap) {
  const velAgg = aggregateCatalogSalesVelocity(skus, salesVelocityMap || {});
  const media30 = getCatalogMedia30dFrom60d(velAgg);
  if (media30 > 0 && velAgg.unidade) {
    return { mode: 'display', quantidade: media30 / 30, sigla: velAgg.unidade };
  }
  return aggregateSmartSupplyQuantidadeVitrine(skus, (p) => p._smartSupply?.mediaDia || 0);
}

/** Soma `mediaDia` já calculada em cada SKU — mesma base da linha do SKU. */
export function rollupGroupMediaDiaFromSkus(skus) {
  return aggregateSmartSupplyQuantidadeVitrine(skus, (p) => p._smartSupply?.mediaDia || 0);
}

/** Soma `pontoFuturoBase` por SKU (não estoque_agregado − média_agregada). */
export function rollupGroupPontoFuturoFromSkus(skus) {
  const disp = aggregateSmartSupplyQuantidadeVitrine(
    skus,
    (p) => Number(p._smartSupply?.pontoFuturoBase) || 0,
  );
  if (!disp || disp.mode === 'empty') return { mode: 'empty', quantidade: 0 };
  const q = Number(disp.quantidade);
  return { ...disp, neg: Number.isFinite(q) && q < 0 };
}

/** Soma `sugestaoCompraBase` por SKU. */
export function rollupGroupSugestaoFromSkus(skus) {
  return aggregateSmartSupplyQuantidadeVitrine(
    skus,
    (p) => p._smartSupply?.sugestaoCompraBase || 0,
  );
}

/** Texto ou bloco { main, hint } para célula de média/dia em grupo. */
export function formatGroupMediaDiaCell(mediaDisplay) {
  if (!mediaDisplay || mediaDisplay.mode === 'empty') return '—';
  const q = Number(mediaDisplay.quantidade) || 0;
  if (!(q > 0)) return '—';
  if (mediaDisplay.mode === 'mixed') {
    const cell = formatVitrineQuantidadeCell(mediaDisplay);
    return cell === '—' || typeof cell === 'string' ? cell : cell;
  }
  return (
    formatCatalogSalesQuantity(mediaDisplay.quantidade, mediaDisplay.sigla, {
      tilde: true,
      dashIfZero: false,
    }) || '—'
  );
}

/** Ponto futuro do grupo: estoque vitrine − consumo 30d vitrine (mesma ideia do catálogo). */
export function rollupGroupPontoFuturoVitrine(estoqueDisplay, media30Display) {
  if (!estoqueDisplay || estoqueDisplay.mode === 'empty') return { mode: 'empty', quantidade: 0 };
  if (estoqueDisplay.mode === 'mixed' || media30Display?.mode === 'mixed') {
    return { mode: 'mixed', quantidade: 0 };
  }
  const media30 = Number(media30Display?.quantidade) || 0;
  const ponto = Number(estoqueDisplay.quantidade) - media30;
  const sigla = estoqueDisplay.sigla || media30Display?.sigla || null;
  return { mode: 'display', quantidade: ponto, sigla, neg: ponto < 0 };
}

export function formatVitrineQuantidadeCell(disp, { maximumFractionDigits = 2 } = {}) {
  if (!disp || disp.mode === 'empty') return '—';
  const q = Number(disp.quantidade).toLocaleString('pt-BR', { maximumFractionDigits });
  if (disp.mode === 'mixed') return { main: q, hint: 'un. base (mistura)' };
  const sigla = disp.sigla ? ` ${disp.sigla}` : '';
  return { main: `${q}${sigla}`, hint: null };
}

export function formatGroupPontoFuturoCell(pfDisp) {
  if (!pfDisp || pfDisp.mode === 'empty') return { main: '—', hint: null, neg: false };
  if (pfDisp.mode === 'mixed') return { main: '—', hint: 'un. base (mistura)', neg: false };
  const text = formatCatalogPontoFuturoQuantidade(pfDisp.quantidade, pfDisp.sigla, { tilde: true });
  return { main: text || '—', hint: null, neg: pfDisp.quantidade < 0 };
}