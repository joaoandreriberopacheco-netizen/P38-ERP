/**
 * Tipologia Formigres (API produto.php) → hints para classificarPagLeve.
 */
import { fetchProdutoDetalhe } from './formigresCatalog.mjs';

const detalheCache = new Map();

export function formigresIdFromUrl(url = '') {
  const m = String(url).match(/formigres\.com\.br\/produto\/(\d+)/i);
  return m?.[1] || '';
}

export function formigresAcabamentoLabel(acabamento = '') {
  const u = String(acabamento || '').toUpperCase();
  if (!u) return '';
  if (/POLIDO/.test(u)) return 'Polido';
  if (/PROTETIVA\s*ADERENTE|ADERENTE/.test(u)) return 'Protetiva aderente';
  if (/GRANILHAD/.test(u)) return 'Granilhado';
  if (/ACETINAD/.test(u)) return 'Acetinado';
  if (/\bMATE\b/.test(u)) return 'Mate';
  if (/BRILHANTE/.test(u)) return 'Brilhante';
  if (/GOTEJAD/.test(u)) return 'Gotejado';
  if (/ESMALT/.test(u)) return 'Esmaltado';
  return acabamento.charAt(0).toUpperCase() + acabamento.slice(1).toLowerCase();
}

export function formigresSiteHintsFromDetalhe(prod) {
  if (!prod) return null;
  const tipoRaw = String(prod.tipo || '').toUpperCase();
  let tipo = '';
  if (/RETIFICAD/.test(tipoRaw)) tipo = 'RETIFICADO';
  else if (/BOLD/.test(tipoRaw)) tipo = 'BOLD';
  else if (/POLID/.test(tipoRaw)) tipo = '';

  const acabUpper = String(prod.acabamento || '').toUpperCase().trim();
  const textura = formigresAcabamentoLabel(prod.acabamento);

  return {
    tipo,
    acabamento: acabUpper,
    textura_site: textura,
    tipo_borda_site: tipo === 'RETIFICADO' ? 'retificada' : tipo === 'BOLD' ? 'bold' : '',
    titulo_site: String(prod.titulo || '').trim(),
    formigres_id: String(prod.id || ''),
    fonte: 'formigres_api_produto',
  };
}

async function fetchWithRetry(id, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const prod = await fetchProdutoDetalhe(id);
      return prod;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  console.warn(`[formigres] detalhe ${id} falhou após ${tries} tentativas:`, lastErr?.message || lastErr);
  return null;
}

export async function loadFormigresDetalhe(id) {
  const key = String(id || '');
  if (!key) return null;
  if (detalheCache.has(key)) return detalheCache.get(key);
  const prod = await fetchWithRetry(key);
  detalheCache.set(key, prod);
  return prod;
}

/** @param {object} row CSV row */
export async function enrichRowFormigresSite(row, descricaoErp = '') {
  const grupo = String(row.fabricante_grupo || '');
  const url = String(row.evidencia_url || '');
  if (!url.includes('formigres.com.br/produto/') && grupo !== 'Grupo Formigres') return row;
  const id = formigresIdFromUrl(url);
  if (!id) return row;
  const prod = await loadFormigresDetalhe(id);
  const hints = formigresSiteHintsFromDetalhe(prod);
  if (!hints) return row;

  const next = { ...row };
  if (hints.textura_site) {
    next.textura_site = hints.textura_site;
    next.site_acabamento_label = hints.textura_site;
  }
  if (hints.tipo_borda_site) next.tipo_borda_site = hints.tipo_borda_site;
  if (hints.titulo_site && (!next.descricao_no_site || /^[A-Z0-9].*·\s*\d+x\d+$/i.test(next.descricao_no_site))) {
    const fmt = String(next.formato || '').toLowerCase();
    const linha = hints.tipo === 'RETIFICADO' ? 'RETIFICADO' : hints.tipo === 'BOLD' ? 'BOLD' : '';
    const parts = [hints.titulo_site, fmt, linha, hints.textura_site].filter(Boolean);
    next.descricao_no_site = parts.join(' · ');
  }
  next.observacao = [
    row.observacao,
    `formigres_site:${hints.formigres_id}`,
    hints.textura_site ? `textura_site:${hints.fonte}` : '',
  ]
    .filter(Boolean)
    .join('; ');
  return next;
}