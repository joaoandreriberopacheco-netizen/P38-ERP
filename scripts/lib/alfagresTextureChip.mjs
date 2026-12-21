/**
 * Chip único Alfagrês — linha visual + acabamento sem repetir palavras.
 * Ex.: Mate+Mate → Mate; Mate relevo+Mate → Mate relevo; Hidráulica+Mate → Hidráulica · Mate.
 */

function norm(s = '') {
  return String(s)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function removeWordInsensitive(text = '', word = '') {
  if (!word) return text;
  const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
  return String(text).replace(re, ' ').replace(/\s+/g, ' ').trim();
}

function titleCaseSegment(seg = '') {
  const t = String(seg || '').trim();
  if (!t) return '';
  return t
    .split(/\s+/)
    .map((w) => (w.length <= 2 && /^[a-z]/i.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

/**
 * @param {string} linhaLabel — textura / linha visual (ex. «Mate relevo», «Hidráulica»)
 * @param {string} acabamento — Mate ou Brilhante (superfície)
 */
export function composeAlfagresTexturaChipLabel(linhaLabel = '', acabamento = '') {
  const linha = String(linhaLabel || '').trim();
  const acab = String(acabamento || '').trim();
  if (!linha && !acab) return '';
  if (!linha) return acab;
  if (!acab) return linha;

  const lN = norm(linha);
  const aN = norm(acab);
  if (lN === aN) return linha;

  if (lN.startsWith(`${aN} `)) {
    const tailRaw = linha.slice(acab.length).trim().replace(/\b(com)\b/gi, '').replace(/\s+/g, ' ').trim();
    const tailFmt = titleCaseSegment(tailRaw);
    if (tailFmt && !norm(tailFmt).includes(' ')) {
      return `${acab} · ${tailFmt}`;
    }
    return linha;
  }

  let remainder = linha;
  for (const w of aN.split(/\s+/).filter(Boolean)) {
    remainder = removeWordInsensitive(remainder, w);
  }
  remainder = remainder.replace(/\b(com|de|da|do|e)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const rN = norm(remainder);

  if (!rN) return acab;
  if (rN === lN) {
    return `${linha} · ${acab}`;
  }

  const tail = titleCaseSegment(remainder);
  return `${acab} · ${tail}`;
}