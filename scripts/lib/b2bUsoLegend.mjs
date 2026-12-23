/**
 * Textos de legenda — filtro «Local de uso» nos catálogos B2B facet.
 * Layout comum (quadrado na cor da marca + descrição); copy por fabricante.
 */

/** Savane — alinhado ao site oficial (códigos de uso). */
export const B2B_USO_LEGEND_SAVANE = {
  LA: 'Piso para áreas secas de uso residencial.',
  LB: 'Piso para áreas residenciais de médio tráfego.',
  LC: 'Revestimento para paredes cobertas. Não recomendado para piso.',
  LD: 'Piso e parede de todos os ambientes comerciais e residenciais internos.',
  LE: 'Piso para todos os ambientes comerciais internos, inclusive os de tráfego intenso.',
  LF: 'Piso e parede para ambientes externos cobertos.',
  LG: 'Piso para áreas externas descobertas, com tráfego intenso.',
  LR: 'Revestimento para paredes internas de ambientes com pouco tráfego.',
  LS: 'Piso e parede para áreas molhadas onde o nível do olhar permanece acima da superfície da água.',
  LV: 'Piso para áreas de tráfego muito intenso, inclusive comerciais.',
};

/** Grupo Carmelo Fior (porcelanato) — linguagem técnica do fabricante. */
export const B2B_USO_LEGEND_CARMELO = {
  LA: 'Indicado para áreas residenciais de baixo tráfego (PEI LA).',
  LB: 'Indicado para áreas residenciais de tráfego médio (PEI LB).',
  LC: 'Indicado para revestimento de paredes internas. Não recomendado para piso (PEI LC).',
  LD: 'Indicado para piso e parede em ambientes residenciais e comerciais internos (PEI LD).',
  LE: 'Indicado para piso em ambientes comerciais de tráfego intenso (PEI LE).',
  LCI: 'Classificação complementar de uso — consulte a ficha do produto.',
  LEI: 'Classificação complementar de uso — consulte a ficha do produto.',
};

/** Gabriella — textos do site / ficha (filtro lista todos os códigos). */
export const B2B_USO_LEGEND_GABRIELLA = {
  LA: 'Indicado para áreas residenciais de baixo tráfego (PEI LA).',
  LB: 'Indicado para áreas residenciais de tráfego médio (PEI LB).',
  LC: 'Todos os ambientes residenciais exceto garagens e ambientes comerciais sem acesso a área externa (PEI LC).',
  LD: 'Indicado para piso e parede em ambientes residenciais e comerciais internos (PEI LD).',
  LE: 'Indicado para piso em ambientes comerciais de tráfego intenso (PEI LE).',
  LF: 'Piso e parede para ambientes externos cobertos (PEI LF).',
  LG: 'Piso para áreas externas descobertas, com tráfego intenso (PEI LG).',
  LR: 'Revestimento para paredes internas de ambientes com pouco tráfego (PEI LR).',
  LS: 'Piso e parede para áreas molhadas (PEI LS).',
  LV: 'Piso para áreas de tráfego muito intenso (PEI LV).',
  LCI: 'Classificação complementar de uso — consulte a ficha do produto.',
  LEI: 'Classificação industrial — consulte a ficha do produto.',
  LP: 'Indicado para uso em piscinas.',
};

/** Formigres — referência NBR / PEI no catálogo B2B. */
/** Alfagrês — classes institucionais 1 a 5 (não PEI NBR). */
export const B2B_USO_LEGEND_ALFAGRES = {
  '1': 'Sem tráfego — só revestimento de parede interna (não piso nem parede externa).',
  '2': 'Tráfego baixo — residencial interno sem acesso a área externa; não cozinha, corredor, garagem nem área descoberta.',
  '3': 'Tráfego médio — áreas residenciais internas; não garagem nem área descoberta (inclui onde também vale a classe 2).',
  '4': 'Tráfego moderado — comercial interno baixo/médio e todo residencial; externo ou molhável só com CoF > 0,4.',
  '5': 'Tráfego alto — residencial e comercial intenso; externo/molhável só com CoF > 0,4.',
};

export const B2B_USO_LEGEND_FORMIGRES = {
  LA: 'Uso LA — áreas secas, tráfego residencial leve.',
  LB: 'Uso LB — residencial, tráfego médio.',
  LC: 'Uso LC — revestimento de parede; não indicado para piso.',
  LD: 'Uso LD — piso e parede, ambientes internos residenciais e comerciais.',
  LE: 'Uso LE — comercial, tráfego intenso.',
  LF: 'Uso LF — áreas externas cobertas.',
  LG: 'Uso LG — áreas externas descobertas.',
  LR: 'Uso LR — uso restrito (paredes, baixo tráfego).',
  LS: 'Uso LS — áreas molhadas (NBR).',
  LV: 'Uso LV — tráfego muito intenso.',
};

const NBR_CODE_RE = /^[A-Z]{2,3}$/;

export function b2bUsoLegendBadge(id = '') {
  const raw = String(id || '').trim();
  if (/^[1-5]$/.test(raw)) return raw;
  const c = raw.toUpperCase();
  return NBR_CODE_RE.test(c) ? c : c.slice(0, 3).toUpperCase() || '—';
}

/**
 * @param {{ skin?: string, marcaSlug?: string }} ctx
 * @returns {Record<string, string>}
 */
export function getB2bUsoLegendMap(ctx = {}) {
  const skin = String(ctx.skin || '').toLowerCase();
  if (skin === 'savane') return B2B_USO_LEGEND_SAVANE;
  if (skin === 'formigres') return B2B_USO_LEGEND_FORMIGRES;
  if (skin === 'gabriela') return B2B_USO_LEGEND_GABRIELLA;
  if (skin === 'alfagres') return B2B_USO_LEGEND_ALFAGRES;
  return B2B_USO_LEGEND_CARMELO;
}

/** Detalhe para um id de filtro (código NBR ou slug). */
export function resolveB2bUsoLegendDetail(id, fallbackLabel = '', ctx = {}) {
  const map = getB2bUsoLegendMap(ctx);
  const key = String(id || '').trim();
  const upper = key.toUpperCase();
  if (map[upper]) return map[upper];
  if (map[key]) return map[key];
  const fromLabel = String(fallbackLabel || '').trim();
  if (/^[A-Z]{2,3}\s*[—–-]/.test(fromLabel)) {
    const tail = fromLabel.replace(/^[A-Z]{2,3}\s*[—–-]\s*/, '').trim();
    if (tail) return tail;
  }
  return fromLabel || key;
}