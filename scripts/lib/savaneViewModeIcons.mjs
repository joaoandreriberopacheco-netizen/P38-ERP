/**
 * Ícones do seletor mobile vitrine / grade / lista (masthead).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalogo', 'assets', 'savane-view');

export const SAVANE_VIEW_MODE_ICON_FILES = {
  vitrine: 'view-vitrine.svg',
  grid: 'view-grid.svg',
  list: 'view-list.svg',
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