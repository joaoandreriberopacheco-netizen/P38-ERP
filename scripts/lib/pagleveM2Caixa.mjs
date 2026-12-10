/**
 * m² por caixa — extraído da descrição SIAH (parênteses após "A" ou antes de PEI).
 */

/** @param {string} descricao */
export function parseM2CaixaFromDescricao(descricao = '') {
  const d = String(descricao || '').replace(/\s+/g, ' ');
  const patterns = [
    /\bA\s*["']?\s*\((\d+[,.]\d+)\)/i,
    /\((\d+[,.]\d+)\)\s*PEI/i,
    /\((\d+[,.]\d+)\)\s*RET\b/i,
    /\((\d+[,.]\d+)\)/,
    /\bRT\s*\((\d+[,.]\d+)\)/i,
    /\bA\s*["']?\s*\((\d+[,.]\d*)\s*$/i,
    /\((\d+[,.]\d*)\s*$/,
    /\bA\s*["']?\s*\((\d+)\)\s*PEI/i,
    /\((\d+)\)\s*PEI/i,
    /\bA\s*["']?\s*\((\d+)\)/i,
    /\((\d+)\)\s*RET\b/i,
    /\bRT\s*\((\d+)\s*$/i,
    /\((\d+)\s*$/,
  ];
  for (const re of patterns) {
    const m = d.match(re);
    if (!m) continue;
    const n = Number(String(m[1]).replace(',', '.'));
    if (Number.isFinite(n) && n > 0 && n < 25) return n;
  }
  return null;
}