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

/** CSS aspect-ratio = largura × altura do formato (ordem do texto, ex. 32×66 → 32/66). */
function aspectCssFromSides(w, h) {
  return `${w} / ${h}`;
}

/** Palco quadrado só para peças bem alongadas; 7,5×15 e similares usam palco retangular (evita cortar foto). */
function slimStageKind({ ratio, major }) {
  const slimSquare = ratio >= 2.35 || major >= 22;
  return slimSquare ? 'square' : 'bar';
}

/** @returns {{ aspect: string, ruler: boolean, square: boolean, slimFill: boolean, slimBar: boolean, ratio: number, major: number, minor: number }} */
export function vitrineFormatAspectMeta(fmtRaw = '') {
  const sides = parseFormatoSides(fmtRaw);
  if (!sides) {
    return {
      aspect: '1 / 1',
      ruler: false,
      square: true,
      slimFill: false,
      slimBar: false,
      ratio: 1,
      major: 1,
      minor: 1,
    };
  }
  const w = sides.w;
  const h = sides.h;
  const ratio = Math.max(w, h) / Math.min(w, h);
  const major = Math.max(w, h);
  const minor = Math.min(w, h);
  if (ratio >= 0.88 && ratio <= 1.12) {
    return { aspect: '1 / 1', ruler: false, square: true, slimFill: false, slimBar: false, ratio, major, minor };
  }
  const fmtKey = formatKeyFromRaw(fmtRaw);
  const isLongRuler =
    (ratio > 3 || Object.prototype.hasOwnProperty.call(SAVANE_VITRINE_RULER_FMT, fmtKey)) && major >= 70;
  if (isLongRuler) {
    /** Réguas finas genéricas → quadrado; chaves Savane 18/27/56×113 sempre deitadas. */
    const thinPlank =
      minor <= 21 &&
      ratio >= 4.5 &&
      !Object.prototype.hasOwnProperty.call(SAVANE_VITRINE_RULER_FMT, fmtKey);
    if (thinPlank) {
      return {
        aspect: '1 / 1',
        ruler: false,
        square: false,
        slimFill: true,
        slimBar: false,
        ratio,
        major,
        minor,
      };
    }
    /** Palco horizontal: régua “deitada” (ex. 27×113 → aspecto 113/27). */
    return {
      aspect: aspectCssFromSides(major, minor),
      ruler: true,
      square: false,
      slimFill: false,
      slimBar: false,
      ratio,
      major,
      minor,
    };
  }
  const isSlimFill =
    minor <= 12.5 ||
    (ratio >= 2 && minor <= 14.5) ||
    (ratio >= 2.5 && major < 70);
  if (isSlimFill) {
    if (slimStageKind({ ratio, major }) === 'bar') {
      return {
        aspect: aspectCssFromSides(w, h),
        ruler: false,
        square: false,
        slimFill: false,
        slimBar: true,
        ratio,
        major,
        minor,
      };
    }
    return {
      aspect: '1 / 1',
      ruler: false,
      square: false,
      slimFill: true,
      slimBar: false,
      ratio,
      major,
      minor,
    };
  }
  return {
    aspect: aspectCssFromSides(w, h),
    ruler: false,
    square: false,
    slimFill: false,
    slimBar: false,
    ratio,
    major,
    minor,
  };
}

export function vitrineFormatWantsHorizontalThumb(fmtRaw = '') {
  const meta = vitrineFormatAspectMeta(fmtRaw);
  if (meta.ruler || meta.slimFill || meta.slimBar) return true;
  return meta.ratio >= 2.15;
}

/**
 * Orientação da foto no palco: o formato (ex. 37×64) manda; rota 90° só para casar paisagem/retrato.
 * @returns {{ turn: boolean, aspect: string }}
 */
export function vitrineThumbOrientFromPhoto(nw, nh, fmtRaw = '', { forceSquare = false } = {}) {
  const sides = parseFormatoSides(fmtRaw);
  const meta = vitrineFormatAspectMeta(fmtRaw);
  let aspect = meta.aspect;
  if (!nw || !nh) return { turn: false, aspect };

  if (meta.ruler) {
    const imgLand = nw >= nh * 0.94;
    return { turn: !imgLand, aspect: meta.aspect };
  }

  if (sides) {
    const fmtW = sides.w;
    const fmtH = sides.h;
    const imgLand = nw >= nh * 0.92;
    const fmtLand = fmtW >= fmtH * 0.92;
    if (meta.slimBar) {
      aspect = aspectCssFromSides(fmtW, fmtH);
      return { turn: imgLand !== fmtLand, aspect };
    }
    if (forceSquare || meta.slimFill || meta.square) {
      aspect = '1 / 1';
      return { turn: imgLand !== fmtLand, aspect };
    }
    aspect = aspectCssFromSides(fmtW, fmtH);
    return { turn: imgLand !== fmtLand, aspect };
  }

  let turn = false;
  aspect = `${nw} / ${nh}`;
  if (forceSquare) {
    turn = nh > nw * 1.008;
    aspect = '1 / 1';
  }
  return { turn, aspect };
}

/** Passo angular da roda d’água desktop (graus entre vizinhos), limitado ao arco visível. */
export function vitrineDesktopWheelStepDeg(modelCount = 1) {
  const n = Math.max(1, Number(modelCount) || 1);
  if (n <= 1) return 18;
  return Math.min(32, Math.max(14, 360 / n));
}