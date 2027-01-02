/**
 * Layout vitrine (coverflow) — paths, URLs e overrides por marca.
 */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();

const VITRINE_VERCEL_HEADERS = [
  {
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  },
];

/** Garante vercel.json na pasta deploy (raiz / → catalogo.html quando aplicável). */
export function ensureVitrineDeployVercelJson(deployHtmlAbs) {
  const deployDir = path.dirname(deployHtmlAbs);
  const entry = path.basename(deployHtmlAbs);
  const vercelPath = path.join(deployDir, 'vercel.json');
  /** @type {Record<string, unknown>} */
  const doc = {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    version: 2,
    public: true,
    headers: VITRINE_VERCEL_HEADERS,
  };
  if (entry === 'catalogo.html') {
    doc.rewrites = [
      { source: '/', destination: '/catalogo.html' },
      { source: '/catalogo', destination: '/catalogo.html' },
    ];
  }
  fs.mkdirSync(deployDir, { recursive: true });
  fs.writeFileSync(vercelPath, `${JSON.stringify(doc, null, 2)}\n`);
}

const VITRINE_HINT =
  'Passe suave entre modelos · deslize na vertical para mudar o formato · revise paletes e total em baixo';

/** Skins com filtros facetados B2B (mesmo motor da vitrine Savane). */
export function catalogSkinSupportsVitrine(skin = '') {
  return (
    skin === 'savane' ||
    skin === 'rocha' ||
    skin === 'alfagres' ||
    skin === 'formigres' ||
    skin === 'gabriela' ||
    skin === 'arielle' ||
    skin === 'cejatel'
  );
}

function envUrl(envKey, fallback) {
  const raw = process.env[envKey] || fallback;
  return String(raw).replace(/\/?$/, '/');
}

/** @type {Record<string, { deployDir: string, envKey: string, defaultUrl: string, deployFile?: string }>} */
const VITRINE_META = {
  savane: {
    deployDir: 'catalogo-savane-vitrine',
    envKey: 'CATALOGO_SAVANE_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-savane-vitrine-p38.vercel.app/',
  },
  alfagres: {
    deployDir: 'catalogo-alfagres-vitrine',
    envKey: 'CATALOGO_ALFAGRES_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-alfagres-vitrine-p38.vercel.app/',
  },
  rocha: {
    deployDir: 'catalogo-rocha-vitrine',
    envKey: 'CATALOGO_ROCHA_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-rocha-vitrine-p38.vercel.app/',
  },
  formigres: {
    deployDir: 'catalogo-formigres-vitrine',
    envKey: 'CATALOGO_FORMIGRES_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-formigres-vitrine-p38.vercel.app/',
    deployFile: 'catalogo.html',
  },
  gabriela: {
    deployDir: 'catalogo-gabriella-vitrine',
    envKey: 'CATALOGO_GABRIELLA_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-gabriella-vitrine-p38.vercel.app/',
  },
  cejatel: {
    deployDir: 'catalogo-cejatel-vitrine',
    envKey: 'CATALOGO_CEJATEL_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-cejatel-vitrine-p38.vercel.app/',
    deployFile: 'catalogo.html',
  },
  arielle: {
    deployDir: 'catalogo-carmelo-fior-vitrine',
    envKey: 'CATALOGO_CARMELO_FIOR_VITRINE_PUBLIC_URL',
    defaultUrl: 'https://catalogo-carmelo-fior-vitrine-p38.vercel.app/',
  },
};

function metaForCfg(cfg) {
  return VITRINE_META[cfg.skin] || null;
}

function vitrineDeployRelative(cfg) {
  const meta = metaForCfg(cfg);
  if (!meta) return null;
  const file = meta.deployFile || 'index.html';
  if (cfg.skin === 'arielle' && cfg.marcaSlug) {
    return path.join('deploy', meta.deployDir, 'marcas', cfg.marcaSlug, file);
  }
  return path.join('deploy', meta.deployDir, file);
}

export function vitrinePublicUrlForCfg(cfg) {
  const meta = metaForCfg(cfg);
  if (!meta) return '';
  const base = envUrl(meta.envKey, meta.defaultUrl);
  if (cfg.skin === 'arielle' && cfg.marcaSlug) {
    return `${base.replace(/\/?$/, '')}/marcas/${cfg.marcaSlug}/`;
  }
  return base;
}

/** Raiz do hub vitrine (ex.: menu de marcas Carmelo Fior vitrine). */
export function vitrineHubPublicUrlForCfg(cfg) {
  const meta = metaForCfg(cfg);
  if (!meta) return '';
  return envUrl(meta.envKey, meta.defaultUrl);
}

function vitrineDocsHtmlPath(classicPath) {
  const dir = path.dirname(classicPath);
  const base = path.basename(classicPath, '.html');
  if (/vitrine/i.test(base)) return classicPath;
  return path.join(dir, `${base} — Vitrine.html`);
}

function vitrineTitleFromClassic(title = '') {
  const t = String(title || '').trim();
  if (/vitrine/i.test(t)) return t;
  if (t.includes('—')) return t.replace(/^Catálogo\s+/i, 'Vitrine ').replace(/Catálogo/i, 'Vitrine');
  return t ? `${t} — Vitrine` : 'Vitrine B2B';
}

/**
 * @param {object} cfg — CFG já resolvido (marca Carmelo/Cejatel aplicada).
 * @returns {object}
 */
export function applyCatalogVitrineLayoutCfg(cfg) {
  const classicCatalogUrl = String(cfg.publicUrl || '').replace(/\/?$/, '/');
  const rel = vitrineDeployRelative(cfg);
  if (!rel) {
    throw new Error(`Sem metadados vitrine para skin=${cfg.skin}`);
  }
  const outDeploy = path.join(ROOT, rel);
  const next = {
    ...cfg,
    catalogLayout: 'vitrine',
    classicCatalogUrl,
    publicUrl: vitrinePublicUrlForCfg(cfg),
    outDeploy,
    outHtml: vitrineDocsHtmlPath(cfg.outHtml),
    title: vitrineTitleFromClassic(cfg.title),
    hint: VITRINE_HINT,
    pdfPrintTitle: cfg.pdfPrintTitle ? String(cfg.pdfPrintTitle).replace(/^Catálogo/, 'Vitrine') : cfg.pdfPrintTitle,
  };
  if (cfg.skin === 'arielle') {
    next.carmeloHubUrl = vitrineHubPublicUrlForCfg(cfg);
    next.hubNavLabel = '← Outras marcas (vitrine)';
  }
  if (cfg.skin === 'savane') {
    next.likeKey = 'savane-vitrine-likes-v1';
    next.likesInSidebar = true;
  }
  if (cfg.skin === 'cejatel') {
    next.likeKey = 'cejatel-vitrine-likes-v1';
    next.likesInSidebar = true;
    next.vitrineBootSplash = true;
    next.carmeloMarcaSplash = false;
  }
  return next;
}

export function applyCatalogClassicVitrineLinkCfg(cfg) {
  if (!catalogSkinSupportsVitrine(cfg.skin)) return cfg;
  return {
    ...cfg,
    catalogLayout: cfg.catalogLayout || 'classic',
    vitrineCatalogUrl: vitrinePublicUrlForCfg(cfg),
  };
}

export const CARMELO_FIOR_VITRINE_DEPLOY_DIR = path.join(ROOT, 'deploy', VITRINE_META.arielle.deployDir);
export { VITRINE_META };