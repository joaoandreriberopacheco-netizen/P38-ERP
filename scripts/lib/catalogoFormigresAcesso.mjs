/**
 * Deploy Vercel do catálogo Formigres (estático).
 * Catálogo público na raiz do domínio; slug antigo mantém rewrite de compatibilidade.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
export const FORMIGRES_DEPLOY_DIR = path.join(ROOT, 'deploy', 'catalogo-formigres');
const SLUG_FILE = path.join(FORMIGRES_DEPLOY_DIR, 'access-slug.json');
const VERCEL_JSON = path.join(FORMIGRES_DEPLOY_DIR, 'vercel.json');
const ROOT_INDEX_HTML = path.join(FORMIGRES_DEPLOY_DIR, 'index.html');
const CATALOGO_HTML = path.join(FORMIGRES_DEPLOY_DIR, 'catalogo.html');

/** @returns {string} */
function formigresSiteOrigin() {
  const raw = process.env.CATALOGO_FORMIGRES_PUBLIC_URL || 'https://p38-fg-catalogo-2be33ba9.vercel.app/';
  try {
    return new URL(raw).origin;
  } catch {
    return 'https://p38-fg-catalogo-2be33ba9.vercel.app';
  }
}

/** @param {string | null | undefined} slug */
export function formigresVercelRewrites(slug) {
  const rewrites = [
    { source: '/', destination: '/catalogo.html' },
  ];
  const clean = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (clean) {
    rewrites.push(
      { source: `/${clean}`, destination: '/catalogo.html' },
      { source: `/${clean}/`, destination: '/catalogo.html' },
    );
  }
  return rewrites;
}

/**
 * Raiz do domínio abre o catálogo (remove landing restrita; actualiza rewrites).
 */
export function ensureFormigresPublicRootAccess() {
  if (!fs.existsSync(CATALOGO_HTML)) {
    throw new Error('catalogo.html em falta. Rode npm run catalogo:publicar-formigres');
  }
  if (fs.existsSync(ROOT_INDEX_HTML)) {
    fs.unlinkSync(ROOT_INDEX_HTML);
  }
  const vercel = JSON.parse(fs.readFileSync(VERCEL_JSON, 'utf8'));
  vercel.rewrites = formigresVercelRewrites(readAccessSlug());
  fs.writeFileSync(VERCEL_JSON, `${JSON.stringify(vercel, null, 2)}\n`);
  return { vercelJson: VERCEL_JSON, publicUrl: buildPublicUrl() };
}

/** @returns {string} */
export function generateAccessSlug() {
  return `fg-${crypto.randomBytes(12).toString('hex')}`;
}

/** @returns {{ slug: string, rotatedAt?: string } | null} */
export function readAccessSlugFile() {
  if (!fs.existsSync(SLUG_FILE)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(SLUG_FILE, 'utf8'));
    const slug = String(data.slug || '').trim();
    if (!slug) return null;
    return { slug, rotatedAt: data.rotatedAt };
  } catch {
    return null;
  }
}

/** @returns {string | null} */
export function readAccessSlug() {
  return readAccessSlugFile()?.slug ?? null;
}

/** URL canónica de partilha (raiz do domínio). @param {string} [slug] legado */
export function buildPublicUrl(slug) {
  const origin = formigresSiteOrigin();
  if (!slug) return `${origin}/`;
  return `${origin}/${String(slug).replace(/^\/+|\/+$/g, '')}/`;
}

/**
 * Grava slug + rewrites Vercel (slug opcional — link antigo continua a funcionar).
 * @param {string} slug
 */
export function applyAccessSlug(slug) {
  const clean = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (!clean || !/^[a-zA-Z0-9_-]+$/.test(clean)) {
    throw new Error('Slug inválido (use letras, números, _ e -).');
  }

  const vercel = JSON.parse(fs.readFileSync(VERCEL_JSON, 'utf8'));
  vercel.rewrites = formigresVercelRewrites(clean);
  fs.writeFileSync(VERCEL_JSON, `${JSON.stringify(vercel, null, 2)}\n`);

  const rotatedAt = new Date().toISOString();
  fs.writeFileSync(SLUG_FILE, `${JSON.stringify({ slug: clean, rotatedAt }, null, 2)}\n`);

  ensureFormigresPublicRootAccess();
  return buildPublicUrl();
}