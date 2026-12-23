/**
 * Classificação B2B Grupo Rocha — lista única; filtro «Linha» = Cimento, Mármore, … (portal).
 */
import { ROCHA_LINHA_LABELS, rochaMaterialLabel } from './rochaPortalPagina.mjs';

function norm(s) {
  return String(s || '').trim().toUpperCase();
}

export function classificarRocha(prod = {}) {
  const material = prod.material_portal === 'porcelanato' ? 'porcelanato' : 'ceramica';
  const linha_colecao = String(prod.linha_colecao || 'outro').toLowerCase() || 'outro';
  const linha_label =
    String(prod.linha_label || '').trim() ||
    ROCHA_LINHA_LABELS[linha_colecao] ||
    (linha_colecao === 'outro' ? 'Outros' : linha_colecao);

  const sup = norm(prod.superficie || prod.acabamento || prod.tipologia);
  const titulo = norm(prod.titulo);
  const isRetificada =
    prod.retificada_hint || /\bRT\b|RETIFICAD/.test(titulo) || material === 'porcelanato';
  const isPolida = /POLID/.test(sup) || /POLID/.test(titulo);

  let linha_rt = 'bold';
  if (isPolida && isRetificada) linha_rt = 'retificada';
  else if (isRetificada) linha_rt = 'retificada';

  let acabamento_label = prod.tipologia || 'Acetinado';
  if (/POLID/.test(sup)) acabamento_label = 'Polida';
  else if (/MATE/.test(sup)) acabamento_label = 'Mate';
  else if (/ACETIN/.test(sup)) acabamento_label = 'Acetinado';
  else if (/GRANILH/.test(sup)) acabamento_label = 'Granilhado';
  else if (prod.tipologia) acabamento_label = prod.tipologia;

  const subtipo = isPolida ? 'polida' : 'lisa';
  const materialLabel = rochaMaterialLabel(material);

  return {
    linha: 'catalogo',
    linha_colecao,
    linha_label,
    material_portal: material,
    linha_rt,
    subtipo,
    variante_lisa: /MATE|ACETIN/.test(sup) ? 'mate' : null,
    rotulo: `${linha_label} · ${materialLabel} · ${linha_rt === 'retificada' ? (isPolida ? 'Retificada Polida' : 'Retificada') : 'Bold'}`,
    acabamento_label,
    textura_label: acabamento_label,
    confianca: linha_colecao === 'outro' ? 'media' : 'alta',
    motivo: `portal:linha:${linha_colecao}`,
  };
}

export function resumirClassificacoesRocha(rows) {
  const porLinha = {};
  const porMaterial = {};
  const porFormato = {};
  for (const r of rows) {
    const lk = r.linha_colecao || r.linha || '?';
    porLinha[lk] = (porLinha[lk] || 0) + 1;
    const mat = r.material_portal || '?';
    porMaterial[mat] = (porMaterial[mat] || 0) + 1;
    porFormato[r.formato || '?'] = (porFormato[r.formato || '?'] || 0) + 1;
  }
  return { porLinha, porMaterial, porFormato, total: rows.length };
}