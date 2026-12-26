/**
 * Ícones do seletor mobile vitrine / grade / lista (masthead).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalogo', 'assets', 'savane-view');

/** Ícones oficiais — `fab-visualizacao/` do pacote icones_modo_exibição (viewBox 64, traço 3.2). */
export const SAVANE_VIEW_MODE_ICON_FILES = {
  vitrine: 'modo-vitrine-carrossel.svg',
  grid: 'modo-grid.svg',
  list: 'modo-lista-detalhes.svg',
};

function svgToDataUri(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  const encoded = encodeURIComponent(raw).replace(/'/g, '%27');
  return `data:image/svg+xml,${encoded}`;
}

/** @returns {{ vitrine?: string, grid?: string, list?: string }} */
export function loadSavaneViewModeIconDataUris() {
  const out = {};
  for (const [key, file] of Object.entries(SAVANE_VIEW_MODE_ICON_FILES)) {
    const p = path.join(ASSETS_DIR, file);
    if (fs.existsSync(p)) out[key] = svgToDataUri(p);
  }
  return out;
}