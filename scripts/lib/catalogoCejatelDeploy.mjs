/**
 * Deploy estático — hub + catálogos B2B Grupo Cejatel (Vercel).
 */
import path from 'node:path';

const ROOT = process.cwd();

export const CEJATEL_DEPLOY_DIR = path.join(ROOT, 'deploy', 'catalogo-cejatel');

export function cejatelPublicUrlBase() {
  const raw = process.env.CATALOGO_CEJATEL_PUBLIC_URL || 'https://catalogo-cejatel-p38.vercel.app/';
  return String(raw).replace(/\/?$/, '/');
}

export function cejatelMarcaPublicUrl(slug) {
  const base = cejatelPublicUrlBase().replace(/\/?$/, '');
  return `${base}/marcas/${slug}/`;
}