/**
 * Caminho secreto do catálogo Formigres (deploy Vercel estático).
 * O slug vive em vercel.json (rewrites) e access-slug.json (gerador HTML).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
export const FORMIGRES_DEPLOY_DIR = path.join(ROOT, 'deploy', 'catalogo-formigres');
const SLUG_FILE = path.join(FORMIGRES_DEPLOY_DIR, 'access-slug.json');
const VERCEL_JSON = path.join(FORMIGRES_DEPLOY_DIR, 'vercel.json');
const ROOT_INDEX_HTML = path.join(FORMIGRES_DEPLOY_DIR, 'index.html');

/** Página mínima na raiz do domínio Vercel — domínio fica ativo; catálogo só no slug. */
export const FORMIGRES_ROOT_LANDING_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Catálogo — acesso restrito</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      background: #f4f4f5;
      color: #3f3f46;
      padding: 24px;
      text-align: center;
    }
    main { max-width: 28rem; }
    h1 { font-size: 1.125rem; font-weight: 600; margin: 0 0 0.5rem; color: #18181b; }
    p { margin: 0; font-size: 0.9375rem; line-height: 1.5; }
  </style>
</head>
<body>
  <main>
    <h1>Acesso restrito</h1>
    <p>Este catálogo só abre com o link completo enviado pela P38. Se precisar de um novo acesso, contacte a equipa.</p>
  </main>
</body>
</html>
`;

/** Garante index.html na raiz do deploy para o domínio Vercel continuar a responder 200. */
export function ensureFormigresRootLanding() {
  const current = fs.existsSync(ROOT_INDEX_HTML)
    ? fs.readFileSync(ROOT_INDEX_HTML, 'utf8')
    : '';
  if (current === FORMIGRES_ROOT_LANDING_HTML) return { wrote: false, path: ROOT_INDEX_HTML };
  fs.mkdirSync(FORMIGRES_DEPLOY_DIR, { recursive: true });
  fs.writeFileSync(ROOT_INDEX_HTML, FORMIGRES_ROOT_LANDING_HTML);
  return { wrote: true, path: ROOT_INDEX_HTML };
}
/** @returns {string} */
function formigresSiteOrigin() {
  const raw = process.env.CATALOGO_FORMIGRES_PUBLIC_URL || 'https://p38-fg-catalogo-2be33ba9.vercel.app/';
  try {
    return new URL(raw).origin;
  } catch {
    return 'https://p38-fg-catalogo-2be33ba9.vercel.app';
  }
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

/** @param {string} slug */
export function buildPublicUrl(slug) {
  const origin = formigresSiteOrigin();
  if (!slug) return `${origin}/`;
  return `${origin}/${slug}/`;
}

/**
 * Grava slug + rewrites Vercel. Devolve URL completa para partilhar.
 * @param {string} slug
 */
export function applyAccessSlug(slug) {
  const clean = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (!clean || !/^[a-zA-Z0-9_-]+$/.test(clean)) {
    throw new Error('Slug inválido (use letras, números, _ e -).');
  }

  const vercel = JSON.parse(fs.readFileSync(VERCEL_JSON, 'utf8'));
  vercel.rewrites = [
    { source: `/${clean}`, destination: '/catalogo.html' },
    { source: `/${clean}/`, destination: '/catalogo.html' },
  ];
  fs.writeFileSync(VERCEL_JSON, `${JSON.stringify(vercel, null, 2)}\n`);

  const rotatedAt = new Date().toISOString();
  fs.writeFileSync(SLUG_FILE, `${JSON.stringify({ slug: clean, rotatedAt }, null, 2)}\n`);

  return buildPublicUrl(clean);
}
