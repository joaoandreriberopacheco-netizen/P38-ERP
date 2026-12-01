import { dataHoje, toLocalDateKey } from '@/components/utils/dateUtils';

const COMPETENCIA_MES_RE = /^\d{4}-\d{2}$/;
const DATA_DIA_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Normaliza YYYY-MM ou devolve string vazia. */
export function normalizarCompetenciaPedidoCompra(raw) {
  const v = String(raw ?? '').trim().slice(0, 7);
  if (!COMPETENCIA_MES_RE.test(v)) return '';
  const [, m] = v.split('-').map(Number);
  if (!m || m < 1 || m > 12) return '';
  return v;
}

/** YYYY-MM a partir de data_emissao (date / ISO) quando válida. */
export function competenciaMesDeDataEmissao(dataEmissao) {
  const dia = String(dataEmissao ?? '').trim().slice(0, 10);
  if (!DATA_DIA_RE.test(dia)) return '';
  return normalizarCompetenciaPedidoCompra(dia.slice(0, 7));
}

/** YYYY-MM a partir de created_at / created_date (dia civil Tabatinga via toLocalDateKey). */
export function competenciaMesDeCreatedAt(created) {
  if (!created) return '';
  const dia = toLocalDateKey(new Date(created));
  if (!dia || !DATA_DIA_RE.test(dia)) return '';
  return normalizarCompetenciaPedidoCompra(dia.slice(0, 7));
}

/**
 * Deriva competência sem coluna SQL: data_emissao (formulário) → created_at (sistema).
 */
export function derivarCompetenciaMesPedidoCompra({ data_emissao, created_at, created_date } = {}) {
  const deEmissao = competenciaMesDeDataEmissao(data_emissao);
  if (deEmissao) return deEmissao;
  return competenciaMesDeCreatedAt(created_date || created_at);
}

/**
 * Competência efetiva do pedido para filtro/listagem (coluna SQL ou derivada).
 * Ordem: competencia gravada → data_emissao → created_at.
 */
export function competenciaEfetivaPedidoCompra(pedido) {
  const col = normalizarCompetenciaPedidoCompra(pedido?.competencia);
  if (col) return col;
  return derivarCompetenciaMesPedidoCompra(pedido);
}

/** Filtro multi-mês: lista vazia = sem filtro. */
export function pedidoPassaFiltroCompetencia(pedido, competenciasSel = []) {
  const sel = (competenciasSel || [])
    .map(normalizarCompetenciaPedidoCompra)
    .filter(Boolean);
  if (!sel.length) return true;
  const efetiva = competenciaEfetivaPedidoCompra(pedido);
  if (!efetiva) return false;
  return sel.includes(efetiva);
}

/** Mês civil de hoje — uso em pickers de filtro, não como default de coluna SQL. */
export function competenciaPedidoCompraDefault() {
  return dataHoje().slice(0, 7);
}