/**
 * Deploy estático — hub + catálogos B2B Grupo Carmelo Fior (Vercel).
 */
import path from 'node:path';

const ROOT = process.cwd();

/** Pasta publicada na Vercel (antes: deploy/catalogo-arielle). */
export const CARMELO_FIOR_DEPLOY_DIR = path.join(ROOT, 'deploy', 'catalogo-carmelo-fior');

/** @deprecated use CARMELO_FIOR_DEPLOY_DIR */
export const LEGACY_ARIELLE_DEPLOY_DIR = path.join(ROOT, 'deploy', 'catalogo-arielle');

/**
 * URL pública canónica (links no HTML / PDF).
 * Prioridade: CATALOGO_CARMELO_FIOR_PUBLIC_URL → legado CATALOGO_ARIELLE_PUBLIC_URL → default Vercel.
 */
export function carmeloFiorPublicUrlBase() {
  const raw =
    process.env.CATALOGO_CARMELO_FIOR_PUBLIC_URL
    || process.env.CATALOGO_ARIELLE_PUBLIC_URL
    || 'https://catalogo-carmelo-fior-p38.vercel.app/';
  return String(raw).replace(/\/?$/, '/');
}

export function carmeloFiorMarcaPublicUrl(slug) {
  const base = carmeloFiorPublicUrlBase().replace(/\/?$/, '');
  return `${base}/marcas/${slug}/`;
}