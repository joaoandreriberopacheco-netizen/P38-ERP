/**
 * Local de uso indicado — tabela Carmelo Fior (LA…LE).
 * @see https://www.carmelofior.com.br/ — ficha do produto, atributo «Local de uso».
 */

export const CARMELO_LOCAL_USO_CODES = ['LA', 'LB', 'LC', 'LD', 'LE'];

/** Texto longo para tooltip / title no quadradinho do card. */
export const CARMELO_LOCAL_USO_LABELS = {
  LA: 'LA — Paredes: indicado exclusivamente para paredes internas e externas cobertas, sem intempéries diretas.',
  LB: 'LB — Residencial interno: ambientes internos, sem umidade excessiva nem variação térmica forte. Não indicado para varandas, garagens ou churrasqueira.',
  LC: 'LC — Residencial e comercial interno: internos, garagens, varandas, churrasqueira e comércio interno.',
  LD: 'LD — Residencial e comercial: internos e externos em uso normal. Não indicado para calçadas com tráfego pesado.',
  LE: 'LE — Uso externo: áreas externas planas, uso mais severo. Não indicado para ambientes internos.',
};

export function carmeloLocalUsoCodeFromText(raw = '') {
  const u = String(raw || '').trim().toUpperCase();
  if (!u) return '';
  const word = u.match(/\b(LA|LB|LC|LD|LE)\b/);
  if (word) return word[1];
  if (/^L[A-E]$/.test(u)) return u;
  return '';
}

/** Extrai código do atributo Carmelo (id_attribute 6 na API). */
export function carmeloLocalUsoFromAttributes(attributes = []) {
  const list = Array.isArray(attributes) ? attributes : [];
  const attr = list.find((a) => {
    const id = Number(a?.id_attribute ?? a?.id);
    const title = String(a?.title || a?.attribute_title || '').toLowerCase();
    return id === 6 || title.includes('local de uso');
  });
  if (!attr) return '';
  const opt = attr.option_title || attr.text || attr.title || '';
  return carmeloLocalUsoCodeFromText(opt);
}