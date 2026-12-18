/**
 * Classificação B2B Grupo Rocha — agrupamento como no portal (Cerâmica / Porcelanato).
 */
import { rochaMaterialLabel } from './rochaPortalPagina.mjs';

function norm(s) {
  return String(s || '').trim().toUpperCase();
}

export function classificarRocha(prod = {}) {
  const material = prod.material_portal === 'porcelanato' ? 'porcelanato' : 'ceramica';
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
  const linhaLabel = rochaMaterialLabel(material);

  return {
    linha: material,
    linha_rt,
    subtipo,
    variante_lisa: /MATE|ACETIN/.test(sup) ? 'mate' : null,
    rotulo: `${linhaLabel} · ${linha_rt === 'retificada' ? (isPolida ? 'Retificada Polida' : 'Retificada') : 'Bold'}`,
    acabamento_label,
    textura_label: acabamento_label,
    confianca: 'alta',
    motivo: `portal:${material}`,
  };
}

export function resumirClassificacoesRocha(rows) {
  const porMaterial = {};
  const porFormato = {};
  for (const r of rows) {
    porMaterial[r.linha || '?'] = (porMaterial[r.linha || '?'] || 0) + 1;
    porFormato[r.formato || '?'] = (porFormato[r.formato || '?'] || 0) + 1;
  }
  return { porMaterial, porFormato, total: rows.length };
}