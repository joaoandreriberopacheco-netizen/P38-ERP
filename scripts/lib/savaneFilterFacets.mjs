/**
 * Facetas de filtro — catálogo Savane (sidebar / bottom menu).
 */

const USO_NBR_LABEL = {
  LA: 'LA — áreas secas (alto tráfego residencial)',
  LB: 'LB — residencial médio tráfego',
  LC: 'LC — residencial / comercial leve',
  LD: 'LD — comercial médio tráfego',
  LE: 'LE — comercial intenso',
  LF: 'LF — ambientes externos',
  LG: 'LG — tráfego intenso externo',
  LR: 'LR — uso restrito',
  LS: 'LS — áreas molhadas (NBR)',
  LV: 'LV — tráfego muito intenso',
};

export function savaneUsoCode(localUso = '') {
  const m = String(localUso || '').trim().toUpperCase().match(/\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV)\b/);
  return m ? m[1] : '';
}

export function savaneUsoLabel(code = '') {
  const c = String(code || '').trim().toUpperCase();
  return USO_NBR_LABEL[c] || (c ? `Uso ${c}` : '');
}

export function savaneTexturaKey(item = {}) {
  const raw = String(item.textura_label || item.acabamento_label || item.formigres_acabamento || '').trim();
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'outro';
}

export function savaneTexturaLabel(item = {}) {
  return String(item.textura_label || item.acabamento_label || 'Outro').trim() || 'Outro';
}

export function savaneLinhaKey(item = {}) {
  const l = String(item.linha || '').toLowerCase();
  if (l === 'retificada' || l === 'polida') return 'retificada';
  if (l === 'bold') return 'bold';
  return l || 'outro';
}

export function savaneLinhaLabel(key = '') {
  if (key === 'bold') return 'Bold';
  if (key === 'retificada') return 'Retificada';
  return key;
}

export function savaneFormatoKey(fmt = '') {
  const m = String(fmt || '').match(/(\d+)\s*[x×X]\s*(\d+)/i);
  return m ? `${m[1]}x${m[2]}`.toLowerCase() : String(fmt || '').toLowerCase();
}

export function savaneFormatoLabel(fmt = '') {
  const k = savaneFormatoKey(fmt);
  const m = k.match(/(\d+)x(\d+)/);
  return m ? `${m[1]}×${m[2]}` : (fmt || '—');
}

/** Metadados para UI (tags disponíveis). */
export function buildSavaneFilterMeta(itens = []) {
  const formatos = new Map();
  const linhas = new Map();
  const texturas = new Map();
  const usos = new Map();

  for (const item of itens) {
    const fk = savaneFormatoKey(item.formato);
    if (fk && fk !== '—') formatos.set(fk, savaneFormatoLabel(item.formato));
    const lk = savaneLinhaKey(item);
    if (lk) linhas.set(lk, savaneLinhaLabel(lk));
    const tk = savaneTexturaKey(item);
    texturas.set(tk, savaneTexturaLabel(item));
    const uk = savaneUsoCode(item.local_uso);
    if (uk) usos.set(uk, savaneUsoLabel(uk));
  }

  const sortFmt = (a, b) => {
    const ma = a[0].match(/(\d+)x(\d+)/);
    const mb = b[0].match(/(\d+)x(\d+)/);
    if (ma && mb) {
      const da = Number(ma[1]) * Number(ma[2]);
      const db = Number(mb[1]) * Number(mb[2]);
      return db - da || Number(mb[1]) - Number(ma[1]);
    }
    return a[1].localeCompare(b[1], 'pt-BR');
  };

  return {
    formatos: [...formatos.entries()].sort(sortFmt).map(([id, label]) => ({ id, label })),
    linhas: [...linhas.entries()].map(([id, label]) => ({ id, label })),
    texturas: [...texturas.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([id, label]) => ({ id, label })),
    usos: [...usos.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([id, label]) => ({ id, label })),
  };
}