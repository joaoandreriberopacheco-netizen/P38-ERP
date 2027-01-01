/**
 * Facetas de filtro — catálogos B2B facet (sidebar).
 */

import {
  b2bUsoLegendBadge,
  getB2bUsoLegendMap,
  resolveB2bUsoLegendDetail,
} from './b2bUsoLegend.mjs';
import { ROCHA_LINHA_ORDER } from './rochaPortalPagina.mjs';
import { ALFAGRES_LINHA_ORDER } from './alfagresLinha.mjs';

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
  LCI: 'LCI — classificação complementar',
  LEI: 'LEI — uso industrial',
  LP: 'LP — piscina',
};

const USO_CODE_RE = /\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\b/gi;

export function savaneUsoCode(localUso = '') {
  const m = String(localUso || '').trim().toUpperCase().match(/\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\b/);
  return m ? m[1] : '';
}

/** Todos os códigos de uso no item (ex.: LC + LP na Gabriella). */
export function savaneUsoCodes(item = {}) {
  const peiNum = String(item.pei_uso || '').trim();
  if (/^[1-5]$/.test(peiNum)) return [peiNum];
  const raw = String(item.pei_uso || item.local_uso || '').trim().toUpperCase();
  const found = raw.match(USO_CODE_RE);
  if (found?.length) {
    const order = ['LA', 'LB', 'LC', 'LD', 'LE', 'LF', 'LG', 'LR', 'LS', 'LV', 'LCI', 'LEI', 'LP'];
    const uniq = [...new Set(found.map((c) => c.toUpperCase()))];
    uniq.sort((a, b) => order.indexOf(a) - order.indexOf(b) || a.localeCompare(b));
    return uniq;
  }
  const single = savaneUsoCode(item.local_uso || item.pei_uso);
  return single ? [single] : [];
}

function slugFacetKey(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Chave de filtro — código NBR ou texto do fabricante (pei_uso / local_uso). */
export function savaneUsoKey(item = {}) {
  const codes = savaneUsoCodes(item);
  if (codes.length) return codes.join(' ');
  const raw = String(item.local_uso || item.pei_uso || '').trim();
  return slugFacetKey(raw) || '';
}

export function savaneUsoLabel(code = '') {
  const c = String(code || '').trim().toUpperCase();
  return USO_NBR_LABEL[c] || (c ? `Uso ${c}` : '');
}

/** Rótulo exibido no filtro — prioriza descrição do fabricante. */
export function savaneUsoDisplayLabel(item = {}) {
  const code = savaneUsoCode(item.local_uso);
  if (code) return savaneUsoLabel(code);
  const raw = String(item.local_uso || item.pei_uso || '').trim();
  return raw || '';
}

/** Tipologia Savane (API «Tipologia») — prioridade sobre rótulos internos P38. */
export function savaneTipologiaRaw(item = {}) {
  return String(
    item.tipologia || item.textura_fabricante || item.textura_label || item.acabamento_label || item.formigres_acabamento || '',
  ).trim();
}

export function savaneTexturaKey(item = {}) {
  const raw = savaneTipologiaRaw(item);
  return slugFacetKey(raw) || 'outro';
}

export function savaneTexturaLabel(item = {}) {
  return savaneTipologiaRaw(item) || 'Outro';
}

export function savaneLinhaKey(item = {}) {
  const colecao = String(item.linha_colecao || '').toLowerCase().trim();
  if (colecao) return colecao;
  const rt = String(item.linha_rt || '').toLowerCase();
  if (rt === 'retificada' || rt === 'polida') return 'retificada';
  if (rt === 'bold') return 'bold';
  const l = String(item.linha || '').toLowerCase();
  if (l === 'ceramica' || l === 'porcelanato') return String(item.linha_rt || 'bold').toLowerCase() || 'bold';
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
  const m = String(fmt || '').match(/(\d+(?:[.,]\d+)?)\s*[x×X]\s*(\d+(?:[.,]\d+)?)/i);
  if (!m) return String(fmt || '').toLowerCase();
  const w = m[1].replace(',', '.');
  const h = m[2].replace(',', '.');
  return `${w}x${h}`.toLowerCase();
}

function savaneFormatoLabelParts(key = '') {
  const m = String(key || '').match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i);
  if (!m) return null;
  const pt = (n) => String(n).replace('.', ',');
  return { w: m[1], h: m[2], label: `${pt(m[1])}×${pt(m[2])}` };
}

export function savaneFormatoLabel(fmt = '') {
  const k = savaneFormatoKey(fmt);
  const parts = savaneFormatoLabelParts(k);
  return parts ? parts.label : (fmt || '—');
}

/** Fulget / Folguete — tamanho real de face 38,5 cm (catálogo Savane). */
export function savaneCatalogFormato(item = {}) {
  const blob = `${item.descricao || ''} ${item.formigres_titulo || ''} ${item.formigres_id || ''}`;
  if (/FULGET|FOLGUETE/i.test(blob)) return '38.5x38.5';
  return String(item.formato || '').trim();
}

/** Quadrado vs retangular para agrupar filtros de formato. */
export function savaneFormatoSection(key = '') {
  const m = String(key || '').match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i);
  if (!m) return 'outro';
  return Number(m[1]) === Number(m[2]) ? 'quadrado' : 'retangular';
}

export function savaneFormatoSectionLabel(section = '') {
  if (section === 'quadrado') return 'Quadrado';
  if (section === 'retangular') return 'Retangular';
  return 'Outros formatos';
}

const SAVANE_FORMATO_RULER_KEYS = { '27x113': 1, '18x113': 1, '56x113': 1 };

function formatoSortMeta(key = '') {
  const m = String(key || '').match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i);
  if (!m) {
    return { section: 'outro', ruler: false, area: 0, minSide: 0, maxSide: 0 };
  }
  const w = Number(m[1]);
  const h = Number(m[2]);
  const minSide = Math.min(w, h);
  const maxSide = Math.max(w, h);
  const section = w === h ? 'quadrado' : 'retangular';
  const ratio = maxSide / minSide;
  const fmtKey = `${w}x${h}`;
  const ruler = ratio > 3 || Object.prototype.hasOwnProperty.call(SAVANE_FORMATO_RULER_KEYS, fmtKey);
  return { section, ruler, area: w * h, minSide, maxSide };
}

/** Metadados para UI (tags disponíveis). */
export function buildSavaneFilterMeta(itens = [], legendCtx = {}) {
  const formatos = new Map();
  const linhas = new Map();
  const texturas = new Map();
  const usos = new Map();

  for (const item of itens) {
    const fmtRaw = savaneCatalogFormato(item);
    const fk = savaneFormatoKey(fmtRaw);
    if (fk && fk !== '—') formatos.set(fk, savaneFormatoLabel(fmtRaw));
    const lk = savaneLinhaKey(item);
    const linhaLab =
      String(item.linha_label || '').trim() ||
      savaneLinhaLabel(lk);
    if (lk) linhas.set(lk, linhaLab);
    const tk = savaneTexturaKey(item);
    texturas.set(tk, savaneTexturaLabel(item));
    for (const code of savaneUsoCodes(item)) {
      usos.set(code, savaneUsoLabel(code));
    }
    const uk = savaneUsoKey(item);
    if (uk && !uk.includes(' ') && !usos.has(uk)) usos.set(uk, savaneUsoDisplayLabel(item));
  }

  if (legendCtx.skin === 'gabriela' || legendCtx.skin === 'alfagres') {
    const legendMap = getB2bUsoLegendMap(legendCtx);
    for (const id of Object.keys(legendMap)) {
      if (!usos.has(id)) usos.set(id, legendMap[id]);
    }
  }

  /** Crescente por menor lado × maior lado (independente de quadrado/retangular). */
  const sortFmt = (a, b) => {
    const ka = formatoSortMeta(a[0]);
    const kb = formatoSortMeta(b[0]);
    if (ka.ruler !== kb.ruler) return ka.ruler ? -1 : 1;
    if (ka.minSide !== kb.minSide) return ka.minSide - kb.minSide;
    if (ka.maxSide !== kb.maxSide) return ka.maxSide - kb.maxSide;
    if (ka.area !== kb.area) return ka.area - kb.area;
    return a[1].localeCompare(b[1], 'pt-BR');
  };

  const linhasSorted =
    legendCtx.skin === 'rocha'
      ? [...linhas.entries()].sort((a, b) => {
          const ia = ROCHA_LINHA_ORDER.indexOf(a[0]);
          const ib = ROCHA_LINHA_ORDER.indexOf(b[0]);
          const ra = ia < 0 ? ROCHA_LINHA_ORDER.length : ia;
          const rb = ib < 0 ? ROCHA_LINHA_ORDER.length : ib;
          if (ra !== rb) return ra - rb;
          return a[1].localeCompare(b[1], 'pt-BR');
        })
      : legendCtx.skin === 'alfagres'
        ? []
        : [...linhas.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));

  return {
    formatos: [...formatos.entries()].sort(sortFmt).map(([id, label]) => ({ id, label })),
    linhas: linhasSorted.map(([id, label]) => ({ id, label })),
    texturas: [...texturas.entries()]
      .sort((a, b) => {
        if (legendCtx.skin === 'alfagres') {
          const ia = ALFAGRES_LINHA_ORDER.indexOf(a[0]);
          const ib = ALFAGRES_LINHA_ORDER.indexOf(b[0]);
          const ra = ia < 0 ? ALFAGRES_LINHA_ORDER.length : ia;
          const rb = ib < 0 ? ALFAGRES_LINHA_ORDER.length : ib;
          if (ra !== rb) return ra - rb;
        }
        return a[1].localeCompare(b[1], 'pt-BR');
      })
      .map(([id, label]) => ({ id, label })),
    usos: [...usos.entries()]
      .sort((a, b) => {
        const na = Number(a[0]);
        const nb = Number(b[0]);
        if (Number.isFinite(na) && Number.isFinite(nb) && /^[1-5]$/.test(a[0]) && /^[1-5]$/.test(b[0])) {
          return na - nb;
        }
        return a[0].localeCompare(b[0], 'pt-BR');
      })
      .map(([id, label]) => {
      const badge = b2bUsoLegendBadge(id);
      const detail = resolveB2bUsoLegendDetail(id, label, legendCtx);
      const idStr = String(id).trim();
      const code = /^[A-Z]{2,3}$/.test(idStr.toUpperCase()) ? idStr.toUpperCase() : '';
      const classeNum = /^[1-5]$/.test(idStr) ? idStr : '';
      const short = code || classeNum || badge;
      return {
        id,
        label: code || classeNum ? `${short} — ${detail.split(/[.!]/)[0]}` : label,
        badge,
        detail,
        code,
      };
    }),
    regimeUseDialog: Boolean(legendCtx.regimeUseDialog),
  };
}