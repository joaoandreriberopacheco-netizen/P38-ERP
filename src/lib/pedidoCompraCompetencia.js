import { dataHoje, toLocalDateKey } from '@/components/utils/dateUtils';

const COMPETENCIA_MES_RE = /^\d{4}-\d{2}$/;

/** Normaliza YYYY-MM ou devolve string vazia. */
export function normalizarCompetenciaPedidoCompra(raw) {
  const v = String(raw ?? '').trim().slice(0, 7);
  if (!COMPETENCIA_MES_RE.test(v)) return '';
  const [, m] = v.split('-').map(Number);
  if (!m || m < 1 || m > 12) return '';
  return v;
}

/**
 * Competência efetiva do pedido para filtro/listagem (coluna SQL ou derivada).
 * Ordem: competencia gravada → mês civil de created_date → data_emissao.
 */
export function competenciaEfetivaPedidoCompra(pedido) {
  const col = normalizarCompetenciaPedidoCompra(pedido?.competencia);
  if (col) return col;

  const created = pedido?.created_date || pedido?.created_at;
  if (created) {
    const dia = toLocalDateKey(new Date(created));
    if (dia) return dia.slice(0, 7);
  }

  const emissao = pedido?.data_emissao ? String(pedido.data_emissao).slice(0, 10) : '';
  if (emissao) return emissao.slice(0, 7);

  return '';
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

export function competenciaPedidoCompraDefault() {
  return dataHoje().slice(0, 7);
}