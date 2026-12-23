/**
 * Classificação B2B Alfagrês — textura (= linha do portal), uso = classe máxima 1–5.
 */
import { alfagresLinhaLabel } from './alfagresLinha.mjs';

export function alfagresParseClasses(localUso = '') {
  const raw = String(localUso || '').trim();
  const nums = [];
  for (const m of raw.matchAll(/\b([1-5])\b/g)) nums.push(Number(m[1]));
  return [...new Set(nums)].sort((a, b) => a - b);
}

/** «Quem pode mais, pode menos» — uma classe P38 = o máximo citado na ficha. */
export function alfagresMaxClasse(localUso = '') {
  const classes = alfagresParseClasses(localUso);
  if (!classes.length) return '';
  return String(Math.max(...classes));
}

export function classificarAlfagres(prod = {}) {
  const linhaSlug = String(prod.linha_slug || '').trim().toLowerCase();
  const texturaLabel = alfagresLinhaLabel(linhaSlug || prod.linha_slug || 'outro');
  const classe = alfagresMaxClasse(prod.local_uso || prod.pei_uso);
  const acabamento = String(prod.acabamento || prod.tipologia || '').trim() || '—';

  return {
    linha: 'catalogo',
    linha_colecao: linhaSlug || 'outro',
    linha_label: texturaLabel,
    linha_rt: 'bold',
    subtipo: 'lisa',
    variante_lisa: /mate/i.test(acabamento) ? 'mate' : null,
    rotulo: `${texturaLabel} · Cerâmica · ${acabamento}`,
    acabamento_label: acabamento,
    textura_label: texturaLabel,
    pei_uso: classe,
    local_uso_resumo: classe ? `Classe ${classe}` : '',
    confianca: linhaSlug ? 'alta' : 'media',
    motivo: `portal:linha:${linhaSlug || '?'};classe:${classe || '?'}`,
  };
}

export function resumirClassificacoesAlfagres(rows) {
  const porTextura = {};
  const porClasse = {};
  const porFormato = {};
  for (const r of rows) {
    const tk = r.linha_colecao || r.textura_label || '?';
    porTextura[tk] = (porTextura[tk] || 0) + 1;
    const c = r.pei_uso || '?';
    porClasse[c] = (porClasse[c] || 0) + 1;
    porFormato[r.formato || '?'] = (porFormato[r.formato || '?'] || 0) + 1;
  }
  return { porTextura, porClasse, porFormato, total: rows.length };
}