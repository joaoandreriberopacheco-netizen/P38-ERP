/**
 * Metadados de formato para vitrine (audit + paridade com client JS).
 */

export const SAVANE_VITRINE_RULER_FMT = { '27x113': 1, '18x113': 1, '56x113': 1 };

export function parseFormatoSides(raw = '') {
  const m = String(raw).match(/(\d+[,.]?\d*)\s*[x×]\s*(\d+[,.]?\d*)/i);
  if (!m) return null;
  return {
    w: parseFloat(m[1].replace(',', '.')),
    h: parseFloat(m[2].replace(',', '.')),
  };
}

export function formatKeyFromRaw(fmtRaw = '') {
  const m = String(fmtRaw || '').toLowerCase().match(/(\d+[,.]?\d*)\s*[x×]\s*(\d+[,.]?\d*)/i);
  if (!m) return String(fmtRaw || '').toLowerCase().replace(/\s/g, '');
  return `${m[1].replace(',', '.')}x${m[2].replace(',', '.')}`;
}

/** @returns {{ aspect: string, ruler: boolean, square: boolean, slimFill: boolean, ratio: number, major: number, minor: number }} */
export function vitrineFormatAspectMeta(fmtRaw = '') {
  const sides = parseFormatoSides(fmtRaw);
  if (!sides) {
    return { aspect: '1 / 1', ruler: false, square: true, slimFill: false, ratio: 1, major: 1, minor: 1 };
  }
  const w = sides.w;
  const h = sides.h;
  const ratio = Math.max(w, h) / Math.min(w, h);
  const major = Math.max(w, h);
  const minor = Math.min(w, h);
  if (ratio >= 0.88 && ratio <= 1.12) {
    return { aspect: '1 / 1', ruler: false, square: true, slimFill: false, ratio, major, minor };
  }
  const fmtKey = formatKeyFromRaw(fmtRaw);
  const isLongRuler =
    (ratio > 3 || Object.prototype.hasOwnProperty.call(SAVANE_VITRINE_RULER_FMT, fmtKey)) && major >= 70;
  if (isLongRuler) {
    return { aspect: `${major} / ${minor}`, ruler: true, square: false, slimFill: false, ratio, major, minor };
  }
  const isSlimFill =
    minor <= 12.5 ||
    (ratio >= 2 && minor <= 14.5) ||
    (ratio >= 2.5 && major < 70);
  if (isSlimFill) {
    return { aspect: '1 / 1', ruler: false, square: false, slimFill: true, ratio, major, minor };
  }
  return { aspect: `${major} / ${minor}`, ruler: false, square: false, slimFill: false, ratio, major, minor };
}

export function vitrineFormatWantsHorizontalThumb(fmtRaw = '') {
  const meta = vitrineFormatAspectMeta(fmtRaw);
  if (meta.ruler || meta.slimFill) return true;
  return meta.ratio >= 2.15;
}