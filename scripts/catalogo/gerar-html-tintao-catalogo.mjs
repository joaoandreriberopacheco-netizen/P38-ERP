#!/usr/bin/env node
/**
 * Gera HTML partilhável — pedido Formigres para lojistas (B2B).
 * Persona: lojista que compara modelos, marca caixas e revisa total — não consumidor final.
 *
 * npm run catalogo:html-tintao
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import {
  enrichItensImagensFromApi,
  extractImagensFromDetalhe,
  formigresProdutoPageUrl,
} from '../lib/formigresCatalog.mjs';
import { extractImagensFromProduto } from '../lib/carmeloFiorCatalog.mjs';
import { extractImagensFromCejatel, cejatelProdutoPageUrl } from '../lib/cejatelCatalog.mjs';
import { extractImagensFromSavane, repairSavaneCatalogImagens, savaneProdutoPageUrl } from '../lib/savaneCatalog.mjs';
import { extractImagensFromRocha, rochaProdutoPageUrl } from '../lib/rochaCatalog.mjs';
import { extractImagensFromAlfagres, alfagresProdutoUrl } from '../lib/alfagresCatalog.mjs';
import { composeAlfagresTexturaChipLabel } from '../lib/alfagresTextureChip.mjs';
import { loadSnapshotFromFile } from '../lib/formigresSnapshot.mjs';
import { loadSnapshotFromFile as loadSavaneSnapshotFromFile } from '../lib/savaneSnapshot.mjs';
import { loadSnapshotFromFile as loadRochaSnapshotFromFile } from '../lib/rochaSnapshot.mjs';
import { loadSnapshotFromFile as loadAlfagresSnapshotFromFile } from '../lib/alfagresSnapshot.mjs';
import { loadSnapshotFromFile as loadGabrielaSnapshotFromFile } from '../lib/gabrielaSnapshot.mjs';
import { dedupeFormigresGemeas } from '../lib/formigresGemeas.mjs';
import { REGIME_COMPRADOR_UF_LIST, buildSuframaClientJs, isRegimeCompradorUf } from '../lib/catalogoSuframa.mjs';
import { CARMELO_LOCAL_USO_LABELS } from '../lib/carmeloLocalUso.mjs';
import {
  applyThumbTrimToItens,
  buildThumbTrimFileMap,
  firstCatalogImageUrl,
  trimThumbForVitrineKnockout,
} from '../lib/catalogThumbTrim.mjs';
import {
  buildCatalogTourClientJs,
  buildCatalogTourCss,
  buildCatalogTourFabHtml,
  buildCatalogTourHtml,
} from '../lib/catalogoTour.mjs';
import { ensureFormigresPublicRootAccess } from '../lib/catalogoFormigresAcesso.mjs';
import { PEI_USO_CLASSES } from '../lib/paglevePeiResistencia.mjs';
import {
  applyCarmeloMarcaToCfg,
  buildCarmeloMarcaTourHelpFab,
  carmeloMarcaFormatoGuidePath,
  getCarmeloMarcaBySlug,
  itemMatchesCarmeloMarca,
} from '../lib/carmeloFiorMarcas.mjs';
import {
  CARMELO_FIOR_DEPLOY_DIR,
  carmeloFiorPublicUrlBase,
} from '../lib/catalogoCarmeloFiorDeploy.mjs';
import {
  applyCejatelMarcaToCfg,
  buildCejatelMarcaTourHelpFab,
  cejatelMarcaFormatoGuidePath,
  getCejatelMarcaBySlug,
  buildCejatelMarcaPdfMeta,
  buildCejatelMarcaAccentCss,
  buildCejatelRegimeOrigemText,
  itemMatchesCejatelMarca,
  copyCejatelLogosToDeploy,
  buildCejatelFaviconLinksHtml,
  cejatelFaviconLgPath,
  cejatelFaviconPath,
} from '../lib/cejatelMarcas.mjs';
import { CEJATEL_DEPLOY_DIR, cejatelPublicUrlBase } from '../lib/catalogoCejatelDeploy.mjs';
import { loadSnapshotFromFile as loadCejatelSnapshotFromFile } from '../lib/cejatelSnapshot.mjs';
import {
  buildSavaneB2bLayoutCss,
  buildB2bSavaneParityLayoutCss,
  buildCejatelVitrineChromeCss,
  buildSavaneBrandAccentCss,
  buildB2bFacetMastheadCss,
  buildCarmeloMarcaFacetCss,
  buildCejatelMarcaFacetCss,
  buildB2bCatalogDarkCss,
  buildSavaneFaviconLinksHtml,
  buildSavaneFilterNavCss,
  buildSavaneSplashCss,
  savaneFaviconPath,
  savaneFaviconLgPath,
  savaneGirafaIconPath,
  savaneGirafaPath,
  savaneLogoPath,
  savaneLogoWhitePath,
} from '../lib/savaneBrand.mjs';
import {
  buildSavaneVitrinePwaHeadHtml,
  writeSavaneVitrinePwaDeployFiles,
} from '../lib/savanePwa.mjs';
import {
  buildRochaBrandAccentCss,
  buildRochaB2bLayoutCss,
  buildRochaCatalogLayoutCss,
  buildRochaFaviconLinksHtml,
  rochaFaviconLgPath,
  rochaFaviconPath,
  rochaFormatoGuidePath,
  rochaLogoMastheadPath,
  rochaLogoPath,
} from '../lib/rochaBrand.mjs';
import {
  buildAlfagresBrandAccentCss,
  buildAlfagresB2bLayoutCss,
  buildAlfagresCatalogLayoutCss,
  buildAlfagresFaviconLinksHtml,
  alfagresFaviconLgPath,
  alfagresFaviconPath,
  alfagresLogoPath,
  alfagresFormatoGuidePath,
} from '../lib/alfagresBrand.mjs';
import {
  buildCarmeloFiorVitrineCatalogLayoutCss,
} from '../lib/carmeloFiorVitrineBrand.mjs';
import {
  buildB2bFacetFilterRailIconCss,
  loadB2bFacetRailIconDataUris,
} from '../lib/rochaRailIcons.mjs';
import { loadSavaneViewModeIconDataUris } from '../lib/savaneViewModeIcons.mjs';
import {
  buildSavaneFilterMeta,
  savaneFormatoKey,
  savaneCatalogFormato,
  savaneLinhaKey,
  savaneTexturaKey,
  savaneUsoKey,
  savaneUsoCodes,
} from '../lib/savaneFilterFacets.mjs';
import {
  buildB2bFacetMastheadHtml,
  buildSavaneFilterClientJs,
  buildB2bFormatoGuideHtml,
  buildSavaneFilterRailHtml,
  buildSavaneFilterSheetHtml,
  buildSavaneFilterToolbarMobileHtml,
  buildSavaneMastheadMenuBtnHtml,
  buildB2bFacetFilterFabHtml,
  savaneFilterGroupCopy,
} from '../lib/savaneFilterUi.mjs';
import {
  buildSavaneVitrineCatalogMountHtml,
  buildSavaneVitrineClientJs,
  buildSavaneVitrineCss,
} from '../lib/savaneVitrineLayout.mjs';
import { buildB2bCatalogViewportClientJs, B2B_MQ_MOBILE_LIKE } from '../lib/b2bCatalogViewport.mjs';
import {
  buildCatalogoThumbWindowCss,
  buildCatalogoThumbWindowClientJs,
} from '../lib/catalogoThumbWindow.mjs';
import {
  applyCatalogClassicVitrineLinkCfg,
  applyCatalogVitrineLayoutCfg,
  catalogSkinSupportsVitrine,
  ensureVitrineDeployVercelJson,
} from '../lib/catalogoVitrineBuild.mjs';
import { enrichItensVitrinePalettes } from '../lib/vitrinePaletteFromImage.mjs';

const ROOT = process.cwd();
const args = process.argv.slice(2);
function argValue(flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
}

const MODO = argValue('--modo') || 'tintao';

function b2bMultiMarcaSkin(skin) {
  return skin === 'arielle' || skin === 'cejatel';
}

function b2bSavaneFamilySkin(skin) {
  return skin === 'savane' || skin === 'rocha' || skin === 'alfagres';
}

/** Vitrine Carmelo Fior (skin arielle) — chrome Savane partilhado. */
function b2bCarmeloFiorSavaneVitrineChrome(cfg) {
  return VITRINE_BUILD && cfg.skin === 'arielle';
}

/** Vitrine Cejatel — mesma prática de cards/chrome que Savane (só marca muda). */
function b2bCejatelSavaneVitrineChrome(cfg) {
  return VITRINE_BUILD && cfg.skin === 'cejatel';
}

const CONFIGS = {
  tintao: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'tintao', 'classificacao'),
    classifPattern: /^tintao-formigres-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'tintao', 'Catálogo B2B Tintão - Formigres.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-tintao', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'tintao', 'catalogo-tintao-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_TINTAO_PUBLIC_URL || 'https://catalogo-tintao-formigres.vercel.app/').replace(/\/?$/, '/'),
    skipApiEnrich: false,
    skipPdfThumbs: false,
    title: 'Pedido Formigres — Lojistas',
    h1: 'Pedido Formigres',
    hint: 'Marque caixas na tabela · revise no carrinho',
    qtyUnit: 'caixa',
    qtyLabel: 'Caixas',
    qtyLabelPl: 'caixas',
    demoBanner: '',
    themeKey: 'tintao-theme-v1',
    qtyKey: 'tintao-pedido-qty-v1',
    descontoKey: 'tintao-desconto-v1',
    groupKey: 'tintao-catalog-group-v1',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-tintao',
    skin: 'default',
    siteSub: 'Pedido B2B · Lojistas',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700&display=swap',
    logoPath: null,
  },
  formigres: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'formigres', 'classificacao'),
    classifPattern: /^formigres-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'formigres', 'Catálogo Formigres — Demonstração.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-formigres', 'catalogo.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'formigres', 'catalogo-formigres-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_FORMIGRES_PUBLIC_URL || 'https://p38-fg-catalogo-2be33ba9.vercel.app/').replace(/\/?$/, '/'),
    skipApiEnrich: process.env.CATALOGO_FORMIGRES_SKIP_API_ENRICH === '1',
    skipPdfThumbs: false,
    title: 'Catálogo Formigres — Pisos e Porcelanatos',
    h1: 'Pisos e Revestimentos Cerâmicos',
    hint: 'Marque paletes na tabela · revise m², peso e total no carrinho',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    demoBanner: '',
    themeKey: 'formigres-catalog-theme-v1',
    qtyKey: 'formigres-catalog-qty-v1',
    descontoKey: 'formigres-catalog-desconto-v1',
    regimeKey: 'formigres-regime-especial-v1',
    tourKey: 'formigres-catalog-tour-v3',
    tourMarcaLabel: 'Formigres',
    tourRegimeOrigem: 'Origem São Paulo (SP).',
    pdfBrandLogo: true,
    pdfFilenamePrefix: 'pedido-formigres',
    pdfPrintTitle: 'Formigres — Pedido',
    groupKey: 'formigres-catalog-group-v1',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-formigres',
    skin: 'formigres',
    siteSub: 'Catálogo B2B · Demonstração',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: path.join(ROOT, 'scripts', 'catalogo', 'assets', 'formigres-logo.png'),
    brandSiteUrl: 'https://www.formigres.com.br/',
    brandSiteLabel: 'Formigres — site oficial',
    fabricanteUf: 'SP',
    fabricanteNome: 'Formigres',
  },
  arielle: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'arielle', 'classificacao'),
    classifPattern: /^arielle-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'arielle', 'Catálogo Arielle — Carmelo Fior.html'),
    outDeploy: path.join(CARMELO_FIOR_DEPLOY_DIR, 'marcas', 'arielle', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'arielle', 'catalogo-arielle-pdf-thumbs.json'),
    publicUrl: carmeloFiorPublicUrlBase(),
    snapshotSlug: 'arielle',
    skipApiEnrich: true,
    skipPdfThumbs: false,
    skipGemeasDedup: true,
    title: 'Catálogo Arielle — Pisos e Porcelanatos',
    h1: 'Pisos e Revestimentos Cerâmicos',
    hint: 'Marca Arielle · Carmelo Fior · marque paletes e revise no carrinho',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    demoBanner: '',
    themeKey: 'arielle-catalog-theme-v1',
    qtyKey: 'arielle-catalog-qty-v1',
    descontoKey: 'arielle-catalog-desconto-v1',
    regimeKey: 'arielle-regime-especial-v1',
    groupKey: 'arielle-catalog-group-v1',
    tourKey: 'arielle-catalog-tour-v2',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-arielle',
    skin: 'arielle',
    siteSub: 'Arielle · Carmelo Fior · Catálogo B2B',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: path.join(ROOT, 'scripts', 'catalogo', 'assets', 'arielle-logo.webp'),
    brandSiteUrl: 'https://www.carmelofior.com.br/produtos?category=4',
    brandSiteLabel: 'Arielle — Carmelo Fior',
    fabricanteUf: 'SE',
    fabricanteNome: 'Arielle · Polo SE (Carmelo Fior)',
  },
  cejatel: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'cejatel', 'classificacao'),
    classifPattern: /^cejatel-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'cejatel', 'Catálogo Cejatel — B2B.html'),
    outDeploy: path.join(CEJATEL_DEPLOY_DIR, 'catalogo.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'cejatel', 'catalogo-cejatel-pdf-thumbs.json'),
    publicUrl: cejatelPublicUrlBase(),
    snapshotSlug: 'cejatel',
    skipApiEnrich: true,
    skipPdfThumbs: false,
    skipGemeasDedup: true,
    singleCatalog: true,
    title: 'Catálogo Cejatel — Pisos e Revestimentos',
    h1: 'Cejatel · Pisos e Revestimentos',
    hint: 'Linha exportadora completa — filtre formato, textura e uso',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    demoBanner: '',
    themeKey: 'cejatel-catalog-theme-v1',
    qtyKey: 'cejatel-catalog-qty-v1',
    descontoKey: 'cejatel-catalog-desconto-v1',
    regimeKey: 'cejatel-regime-especial-v1',
    groupKey: 'cejatel-catalog-group-v1',
    tourKey: 'cejatel-catalog-tour-v3',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-cejatel',
    skin: 'cejatel',
    siteSub: 'Catálogo B2B · Jaguaruna/SC',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: path.join(ROOT, 'scripts', 'catalogo', 'assets', 'cejatel-grupo-logo.webp'),
    faviconPath: cejatelFaviconPath(),
    brandSiteUrl: 'https://www.cejatel.com.br/produtos/',
    brandSiteLabel: 'Cejatel — site oficial',
    fabricanteUf: 'SC',
    fabricanteNome: 'Cejatel · Jaguaruna/SC',
    tourMarcaLabel: 'Cejatel',
    tourRegimeOrigem: 'Origem Santa Catarina (Jaguaruna/SC).',
  },
  pagleve: {
    classifDir: path.join(ROOT, 'files', 'pagleve', 'classificacao'),
    classifPattern: /^pagleve-estoque-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'pagleve', 'Catálogo Pague Leve — Estoque.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-pagleve', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'pagleve', 'catalogo-pagleve-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_PAGLEVE_PUBLIC_URL || 'https://catalogo-pague-leve.vercel.app/').replace(/\/?$/, '/'),
    skipSnapshot: true,
    skipApiEnrich: true,
    skipPdfThumbs: false,
    pdfThumbsExternal: true,
    skipGemeasDedup: true,
    title: 'Pague Leve — Catálogo de estoque',
    h1: 'Pisos e porcelanatos',
    hint: 'Marque com ♥ (sem caixas) ou informe caixas · revise no carrinho',
    qtyUnit: 'caixa',
    qtyLabel: 'Caixas',
    qtyLabelPl: 'caixas',
    demoBanner: '',
    themeKey: 'pagleve-catalog-theme-v1',
    qtyKey: 'pagleve-catalog-qty-v1',
    markKey: 'pagleve-catalog-mark-v1',
    descontoKey: 'pagleve-catalog-desconto-v1',
    groupKey: 'pagleve-catalog-group-v1',
    tourKey: 'pagleve-catalog-tour-v2',
    pdfLayoutKey: 'pagleve-catalog-pdf-layout-v1',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-pagleve',
    skin: 'pagleve',
    siteSub: 'Estoque Novo Aleixo · Catálogo B2B',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700&display=swap',
    logoPath: path.join(ROOT, 'scripts', 'catalogo', 'assets', 'pagleve-logo.png'),
    brandSiteUrl: 'https://www.instagram.com/paguelevepisoseporcelanatos/',
    brandSiteLabel: 'Pague Leve — Instagram',
  },
  savane: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'savane', 'classificacao'),
    classifPattern: /^savane-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'savane', 'Catálogo Savane — Portfolio.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-savane', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'savane', 'catalogo-savane-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_SAVANE_PUBLIC_URL || 'https://catalogo-savane-p38.vercel.app/').replace(/\/?$/, '/'),
    snapshotSlug: 'savane',
    skipApiEnrich: true,
    skipPdfThumbs: process.env.CATALOGO_SKIP_PDF_THUMBS === '1',
    skipGemeasDedup: true,
    title: 'Savane Cerâmica — Catálogo B2B',
    h1: 'Savane Cerâmica · Pisos e Revestimentos',
    hint: 'Marque paletes · revise m², peso e total no carrinho',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    demoBanner: '',
    themeKey: 'savane-catalog-theme-v1',
    qtyKey: 'savane-catalog-qty-v1',
    descontoKey: 'savane-catalog-desconto-v1',
    regimeKey: 'savane-regime-especial-v1',
    tourKey: 'savane-catalog-tour-v3',
    tourMarcaLabel: 'Savane Cerâmica',
    tourRegimeOrigem: 'Origem São Paulo (SP).',
    groupKey: 'savane-catalog-group-v1',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-savane',
    skin: 'savane',
    siteSub: 'Savane Cerâmica · Catálogo B2B',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: savaneLogoPath(),
    girafaIconPath: savaneGirafaIconPath(),
    pdfFilenamePrefix: 'pedido-savane-ceramica',
    pdfPrintTitle: 'Savane Cerâmica — Pedido',
    pdfBrandLogo: true,
    faviconPath: savaneFaviconPath(),
    brandSiteUrl: 'https://www.savane.com.br/',
    brandSiteLabel: 'Savane — site oficial',
    fabricanteUf: 'SP',
    fabricanteNome: 'Savane Cerâmica',
    brandAccentCss: buildSavaneBrandAccentCss(),
    savaneMarcaSplash: true,
  },
  rocha: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'rocha', 'classificacao'),
    classifPattern: /^rocha-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'rocha', 'Catálogo Grupo Rocha — B2B.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-rocha', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'rocha', 'catalogo-rocha-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_ROCHA_PUBLIC_URL || 'https://catalogo-grupo-rocha-p38.vercel.app/').replace(/\/?$/, '/'),
    snapshotSlug: 'rocha',
    skipApiEnrich: true,
    skipPdfThumbs: false,
    skipGemeasDedup: true,
    title: 'Grupo Rocha — Catálogo B2B',
    h1: 'Grupo Rocha · Catálogo',
    hint: 'Cerâmica e porcelanato juntos · filtre por linha (Mármore, Cimento, …) como no portal',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    themeKey: 'rocha-catalog-theme-v1',
    qtyKey: 'rocha-catalog-qty-v1',
    descontoKey: 'rocha-catalog-desconto-v1',
    regimeKey: 'rocha-regime-especial-v1',
    groupKey: 'rocha-catalog-group-v1',
    tourKey: 'rocha-catalog-tour-v2',
    tourMarcaLabel: 'Grupo Rocha',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-rocha',
    skin: 'rocha',
    siteSub: 'Portal Grupo Rocha · Catálogo B2B',
    hideThemeToggle: true,
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: rochaLogoPath(),
    faviconPath: rochaFaviconPath(),
    pageHeadLogoPath: rochaLogoMastheadPath(),
    pdfFilenamePrefix: 'pedido-grupo-rocha',
    pdfPrintTitle: 'Grupo Rocha — Pedido',
    pdfBrandLogo: true,
    fabricanteUf: 'SP',
    fabricanteNome: 'Grupo Rocha',
    brandSiteUrl: 'https://www.portalgruporocha.com.br/produtos',
    brandSiteLabel: 'Grupo Rocha — portal oficial',
    brandAccentCss: buildRochaBrandAccentCss() + buildRochaCatalogLayoutCss(),
    savaneMarcaSplash: true,
  },
  alfagres: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'alfagres', 'classificacao'),
    classifPattern: /^alfagres-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'alfagres', 'Catálogo Alfagrês — B2B.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-alfagres', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'alfagres', 'catalogo-alfagres-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_ALFAGRES_PUBLIC_URL || 'https://catalogo-alfagres-p38.vercel.app/').replace(/\/?$/, '/'),
    snapshotSlug: 'alfagres',
    skipApiEnrich: true,
    skipPdfThumbs: false,
    skipGemeasDedup: true,
    title: 'Alfagrês — Catálogo B2B',
    h1: 'Alfagrês · Catálogo',
    hint: 'Cerâmica Arbecerâmica · textura (= linha do site) · classe de uso 1–5',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    themeKey: 'alfagres-catalog-theme-v1',
    qtyKey: 'alfagres-catalog-qty-v1',
    descontoKey: 'alfagres-catalog-desconto-v1',
    regimeKey: 'alfagres-regime-especial-v1',
    groupKey: 'alfagres-catalog-group-v1',
    tourKey: 'alfagres-catalog-tour-v1',
    tourMarcaLabel: 'Alfagrês',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-alfagres',
    skin: 'alfagres',
    siteSub: 'Alfagrês · Catálogo B2B (Arbecerâmica)',
    hideThemeToggle: true,
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: alfagresLogoPath(),
    faviconPath: alfagresFaviconPath(),
    pdfFilenamePrefix: 'pedido-alfagres',
    pdfPrintTitle: 'Alfagrês — Pedido',
    pdfBrandLogo: true,
    fabricanteUf: 'SP',
    fabricanteNome: 'Alfagrês',
    brandSiteUrl: 'https://www.alfagres.com.br/produtos/',
    brandSiteLabel: 'Alfagrês — site oficial',
    brandAccentCss: buildAlfagresBrandAccentCss() + buildAlfagresCatalogLayoutCss(),
    savaneMarcaSplash: true,
  },
  gabriela: {
    classifDir: path.join(ROOT, 'docs', 'imports-local', 'gabriela', 'classificacao'),
    classifPattern: /^gabriela-completo-\d{4}-\d{2}-\d{2}\.json$/,
    outHtml: path.join(ROOT, 'docs', 'imports-local', 'gabriela', 'Catálogo Gabriella — B2B.html'),
    outDeploy: path.join(ROOT, 'deploy', 'catalogo-gabriella', 'index.html'),
    outPdfThumbs: path.join(ROOT, 'docs', 'imports-local', 'gabriela', 'catalogo-gabriella-pdf-thumbs.json'),
    publicUrl: (process.env.CATALOGO_GABRIELLA_PUBLIC_URL || 'https://catalogo-gabriella-p38.vercel.app/').replace(/\/?$/, '/'),
    snapshotSlug: 'gabriela',
    skipApiEnrich: true,
    skipPdfThumbs: false,
    skipGemeasDedup: true,
    title: 'Gabriella Revestimentos — Catálogo B2B',
    h1: 'Gabriella · Coleções',
    hint: 'Organizado por coleção · marque paletes e revise m² no carrinho',
    qtyUnit: 'palete',
    qtyLabel: 'Paletes',
    qtyLabelPl: 'paletes',
    demoBanner: '',
    themeKey: 'gabriella-catalog-theme-v1',
    qtyKey: 'gabriella-catalog-qty-v1',
    descontoKey: 'gabriella-catalog-desconto-v1',
    groupKey: 'gabriella-catalog-group-v1',
    tourKey: 'gabriella-catalog-tour-v1',
    classifError: 'JSON de classificação não encontrado. Rode: npm run catalogo:classificar-gabriela',
    skin: 'gabriela',
    siteSub: 'Gabriella Revestimentos · Catálogo B2B',
    hideThemeToggle: true,
    fontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Montserrat:wght@400;500;600;700;800&display=swap',
    logoPath: path.join(ROOT, 'scripts', 'catalogo', 'assets', 'gabriella-logo.svg'),
    brandSiteUrl: 'https://gabcer.com.br/',
    brandSiteLabel: 'Gabriella — site oficial',
    fabricanteUf: 'SC',
    fabricanteNome: 'Gabriella Revestimentos · Criciúma/SC',
    pdfFilenamePrefix: 'pedido-gabriella',
    pdfPrintTitle: 'Gabriella — Pedido',
    pdfBrandLogo: true,
    colecoesLabel: {},
    colecoesOrder: [],
  },
};

let CFG = { ...(CONFIGS[MODO] || CONFIGS.tintao) };
const CATALOG_LAYOUT = argValue('--layout') || 'classic';
const VITRINE_BUILD = CATALOG_LAYOUT === 'vitrine';

if (MODO === 'arielle') {
  const marcaSlug =
    argValue('--marca-slug') || process.env.CATALOGO_CARMELO_MARCA_SLUG || 'arielle';
  const marca = getCarmeloMarcaBySlug(marcaSlug);
  if (!marca) {
    console.error(`Marca Carmelo Fior desconhecida: ${marcaSlug}`);
    process.exit(1);
  }
  CFG = applyCarmeloMarcaToCfg(CFG, marca);
}

if (MODO === 'cejatel') {
  const slugArg = argValue('--marca-slug') || process.env.CATALOGO_CEJATEL_MARCA_SLUG || '';
  if (slugArg && slugArg !== 'todas') {
    console.error(
      'Catálogo Cejatel é único (consolidado). Não use --marca-slug; rode npm run catalogo:html-cejatel',
    );
    process.exit(1);
  }
  const marca = getCejatelMarcaBySlug('todas');
  CFG.marcaFilter = { ...marca, consolidado: true };
  CFG.marcaSlug = 'cejatel';
  CFG.brandAccentCss = buildCejatelMarcaAccentCss(marca);
  CFG.tourRegimeOrigem = buildCejatelRegimeOrigemText(marca);
  Object.assign(CFG, buildCejatelMarcaPdfMeta(marca));
  CFG.pdfFilenamePrefix = 'pedido-cejatel';
  CFG.pdfPrintTitle = 'Cejatel — Pedido';
  CFG.carmeloMarcaSplash = true;
}

if (VITRINE_BUILD) {
  if (!catalogSkinSupportsVitrine(CFG.skin)) {
    console.error(
      `Layout vitrine indisponível para skin "${CFG.skin}". Suportados: savane, alfagres, rocha, formigres, gabriela, cejatel, marcas Carmelo Fior (modo arielle).`,
    );
    process.exit(1);
  }
  CFG = applyCatalogVitrineLayoutCfg(CFG);
} else {
  CFG = applyCatalogClassicVitrineLinkCfg(CFG);
}

const VITRINE_SAVANE_TRIM = VITRINE_BUILD && CFG.skin === 'savane';
const VITRINE_FORMIGRES_RULER_TRIM = VITRINE_BUILD && CFG.skin === 'formigres';
const VITRINE_CEJATEL_TRIM = VITRINE_BUILD && CFG.skin === 'cejatel';

/** Vitrine Cejatel: knockout em réguas + recorte com sombra nos demais (cards e palco, como catálogo clássico). */
async function enrichCejatelVitrineThumbTrim(itens, deployDir, cfg = CFG) {
  let out = await enrichFormigresVitrineRulerThumbTrim(itens, deployDir);
  if (!b2bThumbShadowEnabled(cfg)) return out;
  const pending = out.filter((item) => !item.vitrine_use_trim);
  if (!pending.length) return out;
  const urls = pending.map(firstCatalogImageUrl).filter(Boolean);
  console.error(`Cejatel vitrine — recorte nos cards (${urls.length} fotos, sombra sem moldura)…`);
  const trimMap = await buildThumbTrimFileMap(urls, deployDir, {
    cacheKeySuffix: ':card-shadow-pad-v1',
    onProgress: (done, total) => {
      if (total > 0 && (done === total || done % 40 === 0)) {
        console.error(`  recorte ${done}/${total}`);
      }
    },
  });
  out = out.map((item) => {
    if (item.vitrine_use_trim) return item;
    const url = firstCatalogImageUrl(item);
    const rel = url ? trimMap[url] : '';
    return rel ? { ...item, thumb_card_src: rel, vitrine_use_trim: true } : item;
  });
  const n = out.filter((i) => i.vitrine_use_trim).length;
  console.error(`Cejatel vitrine — miniaturas prontas: ${n} de ${out.length}.`);
  return out;
}

/** Grok Build / hosts que servem `/` precisam de index.html quando o deploy usa catalogo.html. */
function mirrorVitrineDeployIndexHtml(deployHtmlAbs) {
  if (path.basename(deployHtmlAbs) !== 'catalogo.html') return;
  const indexPath = path.join(path.dirname(deployHtmlAbs), 'index.html');
  fs.copyFileSync(deployHtmlAbs, indexPath);
}

async function enrichVitrineThumbTrimForCfg(itens, deployDir, cfg = CFG) {
  if (VITRINE_SAVANE_TRIM) return enrichSavaneVitrineSelectiveThumbTrim(itens, deployDir);
  if (VITRINE_FORMIGRES_RULER_TRIM) return enrichFormigresVitrineRulerThumbTrim(itens, deployDir);
  if (VITRINE_CEJATEL_TRIM) return enrichCejatelVitrineThumbTrim(itens, deployDir, cfg);
  if (!VITRINE_BUILD) return enrichItensThumbTrim(itens, deployDir, cfg);
  return itens;
}

async function enrichVitrineCatalogPalettesIfNeeded(itens) {
  if (!VITRINE_BUILD || !itens?.length) return itens;
  console.error(`Vitrine — paletas de cor (${itens.length} itens, build sharp)…`);
  const out = await enrichItensVitrinePalettes(itens, {
    onProgress: (done, total) => {
      if (total > 0 && (done === total || done % 40 === 0)) {
        console.error(`  paletas ${done}/${total}`);
      }
    },
  });
  const withPal = out.filter((i) => i.vitrine_palette?.length).length;
  console.error(`Paletas geradas: ${withPal} de ${out.length}.`);
  return out;
}

const CLASSIF_DIR = CFG.classifDir;
const OUT_HTML = CFG.outHtml;
const OUT_DEPLOY_HTML = CFG.outDeploy;
const PUBLIC_URL = CFG.publicUrl;
const OUT_PDF_THUMBS = CFG.outPdfThumbs;

function filterItensByCarmeloMarca(itens) {
  if (!CFG.marcaFilter) return itens;
  const filtered = (itens || []).filter((i) => itemMatchesCarmeloMarca(i, CFG.marcaFilter));
  if (!filtered.length) {
    console.error(`Sem itens para a marca ${CFG.marcaFilter.label}.`);
    process.exit(1);
  }
  return filtered;
}

function filterItensByCejatelMarca(itens) {
  if (!CFG.marcaFilter) return itens;
  if (CFG.marcaFilter.consolidado) return itens;
  const filtered = (itens || []).filter((i) => itemMatchesCejatelMarca(i, CFG.marcaFilter));
  if (!filtered.length) {
    console.error(`Sem itens para a marca ${CFG.marcaFilter.label}.`);
    process.exit(1);
  }
  return filtered;
}

function filterItensByMarcaHub(itens) {
  if (MODO === 'cejatel') return filterItensByCejatelMarca(itens);
  return filterItensByCarmeloMarca(itens);
}
const ANT_LOGO_PATH = path.join(ROOT, 'scripts', 'catalogo', 'assets', 'formigres-ant.png');
const FORMIGRES_FORMATO_GUIDE_PATH = path.join(ROOT, 'scripts', 'catalogo', 'assets', 'formigres-referencia-formatos.jpg');
const SAVANE_FORMATO_GUIDE_PATH = path.join(ROOT, 'scripts', 'catalogo', 'assets', 'savane-referencia-formatos.jpg');
const GABRIELLA_FORMATO_GUIDE_PATH = path.join(
  ROOT,
  'scripts',
  'catalogo',
  'assets',
  'gabriella-referencia-formatos.png',
);
const ROCHA_FORMATO_GUIDE_PATH = path.join(
  ROOT,
  'scripts',
  'catalogo',
  'assets',
  'rocha-referencia-formatos.png',
);
const PDF_FONT_WOFF2 = path.join(ROOT, 'scripts', 'catalogo', 'assets', 'fonts', 'libre-franklin-latin.woff2');
// Silhueta vermelha Formigres (recorte do logo vertical da marca); fundo transparente.

function loadImageDataUri(filePath) {
  try {
    const buf = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}

function loadAntLogoDataUri() {
  return loadImageDataUri(ANT_LOGO_PATH);
}

function loadBrandLogoDataUri(cfg) {
  if (cfg.logoPath) return loadImageDataUri(cfg.logoPath);
  return loadAntLogoDataUri();
}

function loadPdfFontFaceCss() {
  try {
    const b64 = fs.readFileSync(PDF_FONT_WOFF2).toString('base64');
    return (
      "@font-face{font-family:'Libre Franklin';font-style:normal;font-weight:400 700;font-display:swap;" +
      "src:url(data:font/woff2;base64," + b64 + ") format('woff2');}" +
      "html,body,.print-render-root,.print-sheet{font-family:'Libre Franklin',system-ui,-apple-system,'Segoe UI',sans-serif;}"
    );
  } catch {
    return "html,body,.print-render-root{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;}";
  }
}

const LINHA_ORDER = ['bold', 'retificada', 'polida', 'desconhecida'];
const LINHA_LABEL = {
  bold: 'Bold',
  retificada: 'Retificada',
  polida: 'Polida',
  desconhecida: 'Sem classificação',
};

const TIPO_ORDER = {
  bold: ['antiderrapante', 'semiderrapante', 'lisa'],
  retificada: ['antiderrapante', 'semiderrapante', 'lisa_mate', 'lisa_brilhante', 'lisa'],
  polida: ['polida'],
  desconhecida: ['outros'],
};

const TIPO_LABEL = {
  antiderrapante: 'Antiderrapante',
  semiderrapante: 'Semiderrapante',
  lisa: 'Lisa',
  lisa_mate: 'Lisa mate',
  lisa_brilhante: 'Lisa brilhante',
  polida: 'Polida',
  outros: 'Outros',
};

const FORMIGRES_ACAB_ORDER = [
  'BRILHANTE',
  'MATE',
  'GRANILHADO',
  'PROTETIVA ADERENTE',
  'GRANILHADO ABS',
  'MATE ABS',
  'GOTEJADO',
  'Sem acabamento',
];

const ACAB_ORDER = [
  'POLIDO',
  ...FORMIGRES_ACAB_ORDER,
];

const ARIELLE_LINHA_ORDER = ['bold', 'retificada'];
const ARIELLE_LINHA_LABEL = {
  bold: 'Bold',
  retificada: 'Retificada',
};
const ARIELLE_ACAB_ORDER = [
  'Polida',
  'Brilhante',
  'Mate',
  'Granilhado',
  'Sem acabamento',
];

const PAGLEVE_ACAB_ORDER = [
  'Polido',
  'Polida',
  'Brilhante',
  'Mate',
  'Acetinado',
  'Granilhado',
  'Gotejado',
  'Protetiva aderente',
  'Sem acabamento',
];

/** Balde de textura para filtro PagLeve (separado de marca). */
const PAGLEVE_TEXTURA_GRUPO_ORDER = [
  'Brilhante · Esmaltado',
  'Mate · Acetinado',
  'Semiderrapante · Protetiva · MRE',
  'Antiderrapante',
  'Polido',
  'Outros',
];

function getCatalogConfig(cfg = CFG) {
  if (cfg.skin === 'rocha' || cfg.skin === 'alfagres') {
    return {
      linhaOrder: ['catalogo'],
      linhaLabel: { catalogo: 'Catálogo' },
      tipoOrder: TIPO_ORDER,
      tipoLabel: TIPO_LABEL,
      acabOrder: FORMIGRES_ACAB_ORDER,
      polidaDentroRetificada: true,
    };
  }
  if (cfg.skin === 'gabriela') {
    const order = cfg.colecoesOrder?.length
      ? cfg.colecoesOrder
      : Object.keys(cfg.colecoesLabel || {}).sort((a, b) =>
          String(cfg.colecoesLabel[a] || a).localeCompare(String(cfg.colecoesLabel[b] || b), 'pt'));
    return {
      linhaOrder: order,
      linhaLabel: { ...(cfg.colecoesLabel || {}) },
      tipoOrder: ['gres', 'porcelanato', 'ceramica'],
      tipoLabel: { gres: 'Gres (revestimento)', porcelanato: 'Porcelanato', ceramica: 'Cerâmica' },
      acabOrder: FORMIGRES_ACAB_ORDER,
      polidaDentroRetificada: false,
      gabrielaColecaoCatalog: true,
    };
  }
  if (cfg.skin === 'pagleve') {
    return {
      linhaOrder: ['bold', 'retificada', 'desconhecida'],
      linhaLabel: LINHA_LABEL,
      tipoOrder: TIPO_ORDER,
      tipoLabel: TIPO_LABEL,
      acabOrder: PAGLEVE_ACAB_ORDER,
      polidaDentroRetificada: true,
    };
  }
  if (b2bMultiMarcaSkin(cfg.skin)) {
    return {
      linhaOrder: ARIELLE_LINHA_ORDER,
      linhaLabel: ARIELLE_LINHA_LABEL,
      tipoOrder: TIPO_ORDER,
      tipoLabel: TIPO_LABEL,
      acabOrder: ARIELLE_ACAB_ORDER,
      polidaDentroRetificada: true,
    };
  }
  return {
    linhaOrder: ['bold', 'retificada', 'desconhecida'],
    linhaLabel: LINHA_LABEL,
    tipoOrder: TIPO_ORDER,
    tipoLabel: TIPO_LABEL,
    acabOrder: FORMIGRES_ACAB_ORDER,
    polidaDentroRetificada: true,
  };
}

function findLatestClassifJson() {
  const custom = argValue('--json');
  if (custom && fs.existsSync(custom)) return custom;
  if (!fs.existsSync(CLASSIF_DIR)) return null;
  const files = fs.readdirSync(CLASSIF_DIR)
    .filter((f) => CFG.classifPattern.test(f))
    .sort()
    .reverse();
  return files[0] ? path.join(CLASSIF_DIR, files[0]) : null;
}

function tipoKey(item) {
  if (item.linha === 'polida') return 'polida';
  if (item.linha === 'retificada' && item.subtipo === 'lisa') {
    return item.variante_lisa ? `lisa_${item.variante_lisa}` : 'lisa';
  }
  return item.subtipo || 'outros';
}

function fmtMoney(v) {
  if (v == null || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  const [intPart, decPart] = n.toFixed(2).split('.');
  return `R$ ${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decPart}`;
}

function fmtAreaKey(fmt) {
  const m = String(fmt || '').match(/(\d+)\s*x\s*(\d+)/i);
  if (!m) return 0;
  return Number(m[1]) * Number(m[2]);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fixImageUrl(url) {
  if (!url) return '';
  if (url.includes('formigres.com.br/produtos/') && !url.includes('/uploads/produtos/')) {
    return url.replace('formigres.com.br/produtos/', 'formigres.com.br/uploads/produtos/');
  }
  return url;
}

async function fetchPdfThumbDataUri(url) {
  if (!url) return '';
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    const thumb = await sharp(buf)
      .rotate()
      .resize(160, 160, { fit: 'cover' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${thumb.toString('base64')}`;
  } catch {
    return '';
  }
}

function b2bThumbShadowEnabled(cfg = CFG) {
  if (cfg.skin === 'alfagres') return false;
  return (
    cfg.skin === 'savane' ||
    cfg.skin === 'rocha' ||
    cfg.skin === 'formigres' ||
    cfg.skin === 'gabriela' ||
    b2bMultiMarcaSkin(cfg.skin)
  );
}

/** Vitrine: recorte+sombra só em peças com fundo branco de fábrica (ex. NATURA BRANCO) ou grupo piloto. */
const SAVANE_VITRINE_LIGHT_FACE_CODS = new Set(['2']);

async function enrichSavaneVitrineSelectiveThumbTrim(itens, deployDir) {
  let out = (itens || []).map((item) => {
    const cod = String(item?.codigo_tintao ?? '');
    if (SAVANE_VITRINE_LIGHT_FACE_CODS.has(cod)) {
      const next = { ...item, vitrine_light_face: true };
      delete next.vitrine_use_trim;
      delete next.thumb_card_src;
      return next;
    }
    return item;
  });
  const pickTrim = (item) => String(item?.formato ?? '').toLowerCase() === '30x53';
  const subset = out.filter(pickTrim);
  if (!subset.length) return out;
  const urls = subset.map(firstCatalogImageUrl).filter(Boolean);
  console.error(`Savane vitrine — recorte seletivo (${urls.length} fotos, sombra sem fundo branco)…`);
  const trimMap = await buildThumbTrimFileMap(urls, deployDir);
  out = out.map((item) => {
    if (!pickTrim(item)) return item;
    const url = firstCatalogImageUrl(item);
    const rel = url ? trimMap[url] : '';
    return rel ? { ...item, thumb_card_src: rel, vitrine_use_trim: true } : item;
  });
  return out;
}

/**
 * Formigres vitrine — recorte da imgprincipal (Sharp trim) quando o JPEG vem quadrado
 * com margem branca e só a peça no meio. Réguas longas + placas (20×60, 34×60, 60×120…).
 */
function catalogFormatoSidesFromRaw(fmtRaw) {
  const m = String(fmtRaw || '')
    .toLowerCase()
    .match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const w = parseFloat(m[1].replace(',', '.'));
  const h = parseFloat(m[2].replace(',', '.'));
  if (!w || !h) return null;
  return { w, h };
}

function catalogFormatoNeedsFormigresVitrinePrincipalTrim(fmtRaw) {
  const sides = catalogFormatoSidesFromRaw(fmtRaw);
  if (!sides) return false;
  const major = Math.max(sides.w, sides.h);
  const minor = Math.min(sides.w, sides.h);
  const ratio = major / minor;
  if (ratio <= 1.12) return false;
  if (major >= 70 && ratio > 3) return true;
  return ratio >= 1.65;
}

async function enrichFormigresVitrineRulerThumbTrim(itens, deployDir) {
  const pick = (item) => catalogFormatoNeedsFormigresVitrinePrincipalTrim(item?.formato);
  const subset = (itens || []).filter(pick);
  if (!subset.length) return itens;
  const urls = subset.map(firstCatalogImageUrl).filter(Boolean);
  console.error(
    `Formigres vitrine — knockout fundo branco (${urls.length} fotos, placas & réguas)…`,
  );
  const trimMap = await buildThumbTrimFileMap(urls, deployDir, {
    trimFn: trimThumbForVitrineKnockout,
    cacheKeySuffix: ':vitrine-knockout-v3',
  });
  const out = (itens || []).map((item) => {
    if (!pick(item)) return item;
    const url = firstCatalogImageUrl(item);
    const rel = url ? trimMap[url] : '';
    return rel
      ? { ...item, thumb_card_src: rel, vitrine_use_trim: true, vitrine_light_face: true }
      : item;
  });
  const n = out.filter((i) => i.vitrine_use_trim).length;
  console.error(`Formigres vitrine — faces recortadas: ${n} de ${subset.length}.`);
  return out;
}

async function enrichItensThumbTrim(itens, deployDir, cfg = CFG) {
  if (!b2bThumbShadowEnabled(cfg)) return itens;
  const urls = (itens || []).map((item) => firstCatalogImageUrl(item)).filter(Boolean);
  console.error('A recortar miniaturas (sombra na cerâmica, sem moldura)…');
  const trimMap = await buildThumbTrimFileMap(urls, deployDir, {
    onProgress: (done, total) => {
      if (total > 0 && (done === total || done % 80 === 0)) {
        console.error(`  recorte ${done}/${total}`);
      }
    },
  });
  const out = applyThumbTrimToItens(itens, trimMap);
  const withTrim = out.filter((i) => i.thumb_card_src).length;
  console.error(`Miniaturas recortadas: ${withTrim} de ${out.length} (todas com sombra no card).`);
  return out;
}

async function buildPdfThumbMap(itens) {
  const urls = new Set();
  for (const item of itens) {
    const imgs = (item.imagens || []).filter((img) => img?.url);
    const url = imgs[0]?.url || item.imagem_url;
    if (url) urls.add(url);
  }
  const list = [...urls];
  const map = {};
  let idx = 0;
  const workers = Math.min(8, list.length || 1);
  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const url = list[i];
      map[url] = await fetchPdfThumbDataUri(url);
    }
  }
  await Promise.all(Array.from({ length: workers }, worker));
  return map;
}

function enrichItens(itens, snapshot, cfg = CFG) {
  const byId = new Map((snapshot?.produtos || []).map((p) => [String(p.id), p]));
  const useCarmelo = cfg.skin === 'arielle';
  const useCejatel = cfg.skin === 'cejatel';
  const useSavane = cfg.skin === 'savane';
  const useRocha = cfg.skin === 'rocha';
  const useAlfagres = cfg.skin === 'alfagres';
  const useGabriela = cfg.skin === 'gabriela';
  const enriched = itens.map((item) => {
    const prod = byId.get(String(item.formigres_id));
    const imagem_url = fixImageUrl(prod?.imagem_url || '');
    const imagem_amb_url = fixImageUrl(prod?.imagem_amb_url || '');
    const imagens = useCarmelo
      ? extractImagensFromProduto(prod)
      : useCejatel
        ? extractImagensFromCejatel(prod)
        : useSavane
          ? repairSavaneCatalogImagens(
              {
                ...prod,
                titulo: item.catalogo_nome_modelo || item.descricao || prod?.titulo,
                catalogo_nome_modelo: item.catalogo_nome_modelo || item.descricao,
              },
              extractImagensFromSavane(prod),
            )
          : useRocha
            ? extractImagensFromRocha(prod)
            : useAlfagres
              ? extractImagensFromAlfagres(prod)
            : useGabriela && prod?.images?.length
            ? prod.images.map((url, i) => ({
                url: fixImageUrl(url),
                tipo: /ambiente/i.test(url) ? 'ambiente' : i === 0 ? 'principal' : 'face',
              }))
            : extractImagensFromDetalhe({
          imagem_url,
          imagem_amb_url,
          imagem_piso_url: fixImageUrl(prod?.imagem_piso_url || ''),
          faces: prod?.faces || [],
        });
    const produto_url = prod
      ? (cfg.skin === 'formigres'
        ? formigresProdutoPageUrl(prod)
        : cfg.skin === 'savane'
          ? savaneProdutoPageUrl(prod)
          : cfg.skin === 'rocha'
            ? rochaProdutoPageUrl(prod)
          : cfg.skin === 'alfagres'
            ? alfagresProdutoUrl(prod?.slug || '') || (prod?.produto_url || '')
          : cfg.skin === 'cejatel'
            ? cejatelProdutoPageUrl(prod)
            : (prod.produto_url || ''))
      : (item.produto_url || '');
    return {
      ...item,
      imagem_url,
      imagem_amb_url,
      produto_url,
      marca_nome: prod?.marca_nome || item.marca_nome || '',
      referencia: prod?.referencia || item.referencia || '',
      local_uso: String(item.local_uso || prod?.local_uso || '').trim(),
      pei_uso: String(item.pei_uso || prod?.pei_uso || '').trim(),
      linha_colecao: item.linha_colecao || prod?.linha_colecao || '',
      linha_label: item.linha_label || prod?.linha_label || '',
      material_portal: item.material_portal || prod?.material_portal || '',
      imagens: imagens.length ? imagens : (imagem_url ? [{ url: imagem_url, tipo: 'principal' }] : []),
    };
  });
  return enriched;
}

function mergeCarmeloLocalUsoFromSnapshot(itens, snapshotSlug = 'arielle') {
  const snap = readJson(snapshotPath(snapshotSlug));
  const byId = new Map((snap?.produtos || []).map((p) => [String(p.id), p]));
  if (!byId.size) return itens;
  return (itens || []).map((item) => {
    const prod = byId.get(String(item.formigres_id));
    const local_uso = String(item.local_uso || prod?.local_uso || '').trim();
    return local_uso && local_uso !== item.local_uso ? { ...item, local_uso } : item;
  });
}

function slimItem(item) {
  const formatoCatalogo =
    CFG.skin === 'savane'
      ? (savaneCatalogFormato(item) || item.formato || '—')
      : CFG.skin === 'rocha' || CFG.skin === 'alfagres'
        ? (item.formato || '—')
        : (item.formato || '—');
  return {
    codigo_tintao: item.codigo_tintao,
    descricao: item.descricao,
    descricao_erp: item.descricao_erp || '',
    catalogo_nome_modelo: item.catalogo_nome_modelo || item.modelo || '',
    formato: formatoCatalogo,
    linha: item.linha || 'desconhecida',
    subtipo: item.subtipo,
    variante_lisa: item.variante_lisa,
    formigres_id: item.formigres_id || '',
    formigres_titulo: item.formigres_titulo || '',
    formigres_acabamento: item.formigres_acabamento || '',
    acabamento_label: item.acabamento_label || '',
    tipologia: item.tipologia || item.textura_fabricante || '',
    textura_fabricante: item.textura_fabricante || '',
    textura_label: item.textura_label || '',
    marca_nome: item.marca_nome || '',
    fabricante_grupo: item.fabricante_grupo || '',
    referencia: item.referencia || '',
    pei_uso: item.pei_uso || '',
    gemeas: (item.gemeas || []).map((g) => ({
      codigo: String(g.codigo),
      marca: g.marca || '—',
      referencia: g.referencia || '—',
    })),
    match_status: item.match_status,
    preco_m2: item.preco_m2,
    m2_por_caixa: item.m2_por_caixa ?? null,
    caixas_por_palete: item.caixas_por_palete ?? null,
    m2_por_palete: item.m2_por_palete ?? null,
    peso_kg_caixa: item.peso_kg_caixa ?? null,
    peso_kg_palete: item.peso_kg_palete ?? null,
    unidade: item.unidade || '',
    produto_url: item.produto_url || '',
    imagem_url: item.imagem_url || '',
    imagens: (item.imagens || []).map((img) => ({ url: img.url, tipo: img.tipo || 'principal' })),
    local_uso: item.local_uso || '',
    pei_uso_label: item.pei_uso_label || '',
    colecao: item.colecao || item.marca_nome || '',
    colecao_slug: item.colecao_slug || '',
    pecas_por_caixa: item.pecas_por_caixa ?? null,
    thumb_card_src: item.thumb_card_src || '',
    vitrine_use_trim: !!item.vitrine_use_trim,
    vitrine_light_face: !!item.vitrine_light_face,
    vitrine_palette: Array.isArray(item.vitrine_palette)
      ? item.vitrine_palette.filter((h) => typeof h === 'string' && h.startsWith('#')).slice(0, 4)
      : [],
    filter_fmt: savaneFormatoKey(formatoCatalogo === '—' ? '' : formatoCatalogo),
    filter_linha: savaneLinhaKey(item),
    filter_material: String(item.subtipo || '').toLowerCase(),
    filter_textura: savaneTexturaKey(item),
    filter_uso: savaneUsoCodes(item).join(' ') || savaneUsoKey(item),
    material_portal: item.material_portal || '',
    linha_colecao: item.linha_colecao || '',
    linha_label: item.linha_label || '',
    linha_rt: item.linha_rt || '',
    textura_chip_label:
      CFG.skin === 'alfagres'
        ? composeAlfagresTexturaChipLabel(
            item.textura_label || item.linha_label || '',
            item.acabamento_label || item.formigres_acabamento || '',
          )
        : '',
  };
}

function escTpl(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const FORMIGRES_SKIN_CSS = `
    html[data-skin="formigres"] {
      --bg: #ffffff;
      --bg-elevated: #ffffff;
      --surface: #ffffff;
      --surface-2: #f4f4f4;
      --surface-3: #f4f4f4;
      --border: #e8e8e8;
      --border-subtle: rgba(0,0,0,.05);
      --text: #444444;
      --text-strong: #111111;
      --muted: #666666;
      --accent: #da1c24;
      --accent-bright: #b01219;
      --accent-dim: #da1c24;
      --accent-deep: #b01219;
      --accent-hover: #b01219;
      --accent-on: #ffffff;
      --accent-muted: rgba(218,28,36,.06);
      --accent-soft: rgba(218,28,36,.10);
      --accent-glow: rgba(218,28,36,.22);
      --accent-ring: rgba(218,28,36,.14);
      --accent-border: rgba(218,28,36,.28);
      --warn: #da1c24;
      --radius: 8px;
      --shadow: 0 2px 16px rgba(0,0,0,.08);
      --shadow-soft: 0 2px 12px rgba(0,0,0,.06);
      --load-charcoal: #da1c24;
      --load-charcoal-deep: #b01219;
      --load-charcoal-ghost: #e8e8e8;
      --pedido-divider: #e8e8e8;
      font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
    }
    html[data-skin="formigres"] .page-head h1,
    html[data-skin="formigres"] .site-brand-text,
    html[data-skin="formigres"] .acc-title,
    html[data-skin="formigres"] .pedido-head h2 {
      font-family: "Montserrat", "Inter", sans-serif;
      font-weight: 700;
      letter-spacing: -.02em;
    }
    html[data-skin="formigres"] .page-head h1::before {
      content: '';
      display: block;
      width: 50px;
      height: 3px;
      background: var(--accent);
      margin-bottom: .65rem;
    }
    html[data-skin="formigres"] .page-head h1 {
      font-size: clamp(1.35rem, 4vw, 2rem);
      font-weight: 800;
      color: var(--text-strong);
      line-height: 1.15;
    }
    html[data-skin="formigres"] .page-head-hint {
      font-size: .95rem;
      letter-spacing: 0;
      text-transform: none;
      color: var(--muted);
      max-width: 42rem;
    }
    html[data-skin="formigres"] .page-head-with-brand {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    html[data-skin="formigres"] .page-head-copy {
      flex: 1 1 auto;
      min-width: 0;
    }
    html[data-skin="formigres"] .page-head-brand-lockup {
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      text-decoration: none;
      color: inherit;
    }
    html[data-skin="formigres"] .page-head-logo {
      height: 52px;
      width: auto;
      display: block;
    }
    html[data-skin="formigres"] .site-bar {
      background: rgba(255,255,255,.92);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border);
      border-left: none;
      box-shadow: 0 2px 12px rgba(0,0,0,.04);
    }
    html[data-skin="formigres"] .site-brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 0;
      text-decoration: none;
      color: inherit;
    }
    html[data-skin="formigres"] .site-logo {
      height: 34px;
      width: auto;
      display: block;
    }
    html[data-skin="formigres"] .site-brand-right {
      flex-shrink: 0;
      margin-left: 8px;
    }
    html[data-skin="formigres"] .site-sub-lead {
      color: var(--muted);
      font-size: .78rem;
      font-weight: 500;
      letter-spacing: .02em;
      text-transform: none;
    }
    html[data-skin="formigres"] .site-stat strong { color: var(--accent); }
    html[data-skin="formigres"] .demo-banner {
      background: #f9e5e6;
      border: 1px solid rgba(218,28,36,.18);
      color: var(--text-strong);
      border-radius: var(--radius);
    }
    html[data-skin="formigres"] .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    html[data-skin="formigres"] .btn-primary:hover {
      background: var(--accent-bright);
      border-color: var(--accent-bright);
      color: #fff;
    }
    html[data-skin="formigres"] .cart-fab,
    html[data-skin="formigres"] .fab {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    html[data-skin="formigres"] .cart-fab:hover,
    html[data-skin="formigres"] .fab:hover {
      background: var(--accent-bright);
      border-color: var(--accent-bright);
    }
    html[data-skin="formigres"] .load-overlay { background: rgba(255,255,255,.97); }
    html[data-skin="formigres"] .load-logo-formigres {
      width: min(240px, 72vw);
      margin: 0 auto 18px;
    }
    html[data-skin="formigres"] .load-logo-formigres img {
      width: 100%;
      height: auto;
      display: block;
    }
    html[data-skin="formigres"] .load-square.filled {
      background: var(--accent);
      border-color: var(--accent-deep);
    }
    html[data-skin="formigres"] .load-hint { color: var(--muted); }
    html[data-skin="formigres"] .search:focus,
    html[data-skin="formigres"] #desconto-pct:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    html[data-skin="formigres"] .model-row.has-qty {
      box-shadow: inset 3px 0 0 var(--accent);
    }
    html[data-skin="formigres"] .linha-retificada { color: var(--text-strong); }
    html[data-skin="formigres"] .linha-polida { color: var(--accent); }
    html[data-skin="formigres"] .catalog-powered {
      border-top-color: var(--border);
      color: var(--gray-500, #888);
    }
    html[data-skin="formigres"] .catalog-powered strong { color: var(--text-strong); }
    html[data-skin="formigres"] .regime-panel {
      margin-bottom: 12px;
      padding: 12px 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }
    html[data-skin="formigres"] .regime-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    html[data-skin="formigres"] .regime-switch {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      user-select: none;
      font-size: .78rem;
      font-weight: 600;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    html[data-skin="formigres"] .regime-switch input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
    }
    html[data-skin="formigres"] .regime-switch-ui {
      width: 38px;
      height: 22px;
      border-radius: 999px;
      background: var(--border);
      position: relative;
      transition: background .2s ease;
      flex-shrink: 0;
    }
    html[data-skin="formigres"] .regime-switch-ui::after {
      content: '';
      position: absolute;
      top: 2px;
      left: 2px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0,0,0,.18);
      transition: transform .2s ease;
    }
    html[data-skin="formigres"] .regime-switch input:checked + .regime-switch-ui {
      background: var(--accent);
    }
    html[data-skin="formigres"] .regime-switch input:checked + .regime-switch-ui::after {
      transform: translateX(16px);
    }
    html[data-skin="formigres"] .regime-switch input:focus-visible + .regime-switch-ui {
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    html[data-skin="formigres"] .regime-aliquota-pill {
      font-size: .74rem;
      color: var(--muted);
      white-space: nowrap;
    }
    html[data-skin="formigres"] .regime-aliquota-pill strong {
      color: var(--accent-bright);
      font-size: .92rem;
      font-weight: 700;
    }
    html[data-skin="formigres"] .regime-panel-actions {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    html[data-skin="formigres"] .regime-edit-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface-2);
      color: var(--muted);
      cursor: pointer;
      flex-shrink: 0;
      transition: border-color .2s ease, color .2s ease;
    }
    html[data-skin="formigres"] .regime-edit-btn:hover {
      border-color: var(--accent-border);
      color: var(--accent);
    }
    html[data-skin="formigres"] .regime-edit-btn:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    html[data-skin="formigres"] .regime-edit-btn[hidden] { display: none !important; }
    html[data-skin="formigres"] .regime-summary {
      margin: 8px 0 0;
      font-size: .74rem;
      color: var(--muted);
      line-height: 1.35;
    }
    html[data-skin="formigres"] .regime-summary[hidden] { display: none !important; }
    html[data-skin="formigres"] .regime-overlay {
      position: fixed;
      inset: 0;
      z-index: 100;
      background: rgba(8,7,10,.78);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    html[data-skin="formigres"] .regime-overlay.open { display: flex; }
    html[data-skin="formigres"] .regime-dialog {
      width: min(440px, 100%);
      max-height: min(90vh, 640px);
      overflow-y: auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
      box-shadow: var(--shadow);
    }
    html[data-skin="formigres"] .regime-dialog-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 10px;
    }
    html[data-skin="formigres"] .regime-dialog-head h2 {
      margin: 0;
      font-size: .95rem;
      font-weight: 700;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    html[data-skin="formigres"] .regime-dialog-close {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: var(--radius);
      width: 34px;
      height: 34px;
      cursor: pointer;
      font-size: 1.15rem;
      flex-shrink: 0;
    }
    html[data-skin="formigres"] .regime-dialog-close:hover {
      border-color: var(--accent-bright);
      color: var(--accent);
    }
    html[data-skin="formigres"] .regime-dialog-fabricante {
      margin: 0 0 12px;
      font-size: .74rem;
      color: var(--muted);
    }
    html[data-skin="formigres"] .regime-dialog-switch {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 14px;
      padding: 12px 14px;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background: var(--surface-2);
      cursor: pointer;
      user-select: none;
    }
    html[data-skin="formigres"] .regime-dialog-switch input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
      pointer-events: none;
    }
    html[data-skin="formigres"] .regime-dialog-switch-ui {
      flex: 0 0 auto;
      width: 44px;
      height: 26px;
      border-radius: 999px;
      background: var(--border);
      position: relative;
      transition: background .15s ease;
    }
    html[data-skin="formigres"] .regime-dialog-switch-ui::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0,0,0,.2);
      transition: transform .15s ease;
    }
    html[data-skin="formigres"] .regime-dialog-switch input:checked + .regime-dialog-switch-ui {
      background: var(--accent);
    }
    html[data-skin="formigres"] .regime-dialog-switch input:checked + .regime-dialog-switch-ui::after {
      transform: translateX(18px);
    }
    html[data-skin="formigres"] .regime-dialog-switch-text {
      flex: 1 1 auto;
      font-size: .84rem;
      font-weight: 600;
      color: var(--text-strong);
      line-height: 1.35;
    }
    html[data-skin="formigres"] .regime-dialog-config.is-off {
      opacity: .42;
      pointer-events: none;
      filter: grayscale(.15);
    }
    html[data-skin="formigres"] .regime-dialog-summary {
      margin: 12px 0 0;
      padding: 10px 12px;
      font-size: .8rem;
      line-height: 1.45;
      color: var(--text-strong);
      background: var(--accent-muted);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius);
    }
    html[data-skin="formigres"] .regime-dialog-summary[hidden] { display: none !important; }
    html[data-skin="formigres"] .regime-dialog-summary strong { color: var(--accent-bright); font-weight: 700; }
  html[data-skin="formigres"] .regime-dialog-actions .btn-primary { width: 100%; }
    html[data-skin="formigres"] .regime-dialog-fields {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
    html[data-skin="formigres"] .regime-dialog-actions {
      margin-top: 16px;
    }
    html[data-skin="formigres"] .regime-dialog-actions .btn {
      min-width: 0;
      padding: 12px 14px;
      border-radius: var(--radius);
      font-weight: 600;
    }
    html[data-skin="formigres"] .regime-field label {
      display: block;
      margin-bottom: 4px;
      font-size: .68rem;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 600;
    }
    html[data-skin="formigres"] .regime-field select {
      width: 100%;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-strong);
      padding: 9px 10px;
      font-size: .82rem;
    }
    html[data-skin="formigres"] .regime-field select:focus {
      border-color: var(--accent);
      outline: none;
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    html[data-skin="formigres"] .regime-hint {
      grid-column: 1 / -1;
      margin: 0;
      font-size: .74rem;
      line-height: 1.4;
      color: var(--muted);
      padding: 8px 10px;
      background: var(--surface-2);
      border-radius: var(--radius);
      border-left: 3px solid var(--accent-dim);
    }
    html[data-skin="formigres"] .regime-hint[hidden] { display: none !important; }
    html[data-skin="formigres"] .regime-acumulado {
      grid-column: 1 / -1;
      margin: 0;
      font-size: .74rem;
      line-height: 1.45;
      color: var(--muted);
      padding: 8px 10px;
      background: var(--accent-muted);
      border-radius: var(--radius);
      border: 1px solid var(--border-subtle);
    }
    html[data-skin="formigres"] .regime-acumulado strong { color: var(--text-strong); font-weight: 600; }
    html[data-skin="formigres"] .regime-acumulado .regime-acumulado-total {
      color: var(--accent-bright);
      font-size: .88rem;
    }
    html[data-skin="formigres"] #desconto-pct:disabled {
      opacity: .72;
      cursor: not-allowed;
      background: var(--surface-2);
    }
    @media (max-width: 720px) {
      html[data-skin="formigres"] .regime-panel { padding: 10px 12px; margin-bottom: 8px; }
      html[data-skin="formigres"] .regime-switch-label { font-size: .72rem; }
      html[data-skin="formigres"] .regime-overlay { align-items: flex-end; padding: 0; }
      html[data-skin="formigres"] .regime-dialog {
        width: 100%;
        max-height: 88vh;
        border-radius: var(--radius) var(--radius) 0 0;
      }
    }
    html[data-skin="formigres"] .pedido-row-title-line {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
    }
    html[data-skin="formigres"] .model-gemeas-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      margin: 0;
      border: 2px solid var(--surface);
      border-radius: 999px;
      background: var(--accent);
      color: var(--accent-on);
      font-size: .68rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      letter-spacing: 0;
      cursor: pointer;
      flex-shrink: 0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, .12);
      transition: transform .12s ease, background .12s ease, box-shadow .12s ease;
    }
    html[data-skin="formigres"] .model-gemeas-badge:hover {
      background: var(--accent-bright);
      transform: scale(1.06);
    }
    html[data-skin="formigres"] .model-gemeas-badge[aria-expanded="true"] {
      background: var(--accent-deep);
      box-shadow: 0 0 0 2px var(--accent-ring);
    }
    html[data-skin="formigres"] .model-gemeas-detail.hidden { display: none; }
    html[data-skin="formigres"] .model-gemeas-detail td {
      padding: 0 8px 10px;
      border-bottom: 1px solid var(--border);
      background: var(--surface-2);
    }
    html[data-skin="formigres"] .model-gemeas-wrap {
      margin-left: 52px;
      max-width: 420px;
    }
    html[data-skin="formigres"] .model-gemeas-caption {
      margin: 0 0 6px;
      font-size: .68rem;
      color: var(--muted);
      letter-spacing: .03em;
      text-transform: uppercase;
    }
    html[data-skin="formigres"] .model-gemeas-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: .72rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }
    html[data-skin="formigres"] .model-gemeas-table th,
    html[data-skin="formigres"] .model-gemeas-table td {
      padding: 7px 8px;
      border-bottom: 1px solid var(--border);
      vertical-align: middle;
    }
    html[data-skin="formigres"] .model-gemeas-table tbody tr:last-child td { border-bottom: 0; }
    html[data-skin="formigres"] .model-gemeas-table thead th {
      text-align: left;
      color: var(--muted);
      font-size: .62rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: .04em;
      background: var(--surface-2);
    }
    html[data-skin="formigres"] .model-gemeas-table .gemeas-col-cod {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: var(--text-strong);
      white-space: nowrap;
    }
    html[data-skin="formigres"] .model-gemeas-table .gemeas-row-current td {
      background: var(--accent-muted);
      font-weight: 600;
    }
    @media (max-width: 720px) {
      html[data-skin="formigres"] .model-gemeas-wrap { margin-left: 0; max-width: none; }
    }
`;

function isB2bCatalogSkin(skin) {
  return skin === 'formigres' || skin === 'savane' || skin === 'rocha' || skin === 'alfagres' || skin === 'gabriela' || b2bMultiMarcaSkin(skin);
}

const BRAND_SKIN_TOKENS = {
  formigres: { accent: '#da1c24', accentBright: '#b01219', accentRgb: '218,28,36', demoBg: '#f9e5e6' },
  arielle: { accent: '#23674c', accentBright: '#1a5239', accentRgb: '35,103,76', demoBg: '#e8f3ee' },
  cejatel: { accent: '#c45c2e', accentBright: '#9a4520', accentRgb: '196,92,46', demoBg: '#faf0e8' },
  savane: { accent: '#b05b20', accentBright: '#7b3a00', accentRgb: '176,91,32', demoBg: '#f5f2ef' },
  rocha: { accent: '#b83226', accentBright: '#8f261c', accentRgb: '184,50,38', demoBg: '#f7f3ef' },
  alfagres: { accent: '#eb3137', accentBright: '#d9151b', accentRgb: '235,49,55', demoBg: '#e8eaed' },
  gabriela: { accent: '#3db9c9', accentBright: '#2a8f9c', accentRgb: '61,185,201', demoBg: '#e8f6f8' },
};

const PAGLEVE_SKIN_CSS = `
    html[data-skin="pagleve"] {
      --pl-purple: #702d91;
      --pl-purple-deep: #5a2474;
      --pl-green: #8cc63f;
      --pl-green-deep: #6fa82f;
      --accent: var(--pl-purple);
      --accent-bright: var(--pl-purple-deep);
      --accent-dim: #9a6bb8;
      --accent-deep: var(--pl-purple-deep);
      --accent-hover: var(--pl-green);
      --accent-on: #ffffff;
      --accent-muted: rgba(112, 45, 145, 0.08);
      --accent-soft: rgba(112, 45, 145, 0.14);
      --accent-glow: rgba(140, 198, 63, 0.2);
      --accent-ring: rgba(112, 45, 145, 0.18);
      --accent-border: rgba(112, 45, 145, 0.35);
    }
    html[data-skin="pagleve"][data-theme="light"] .site-bar {
      background: linear-gradient(90deg, var(--pl-purple) 0%, var(--pl-purple-deep) 55%, #3d1a52 100%);
      color: #fff;
      border-bottom: 3px solid var(--pl-green);
    }
    html[data-skin="pagleve"] .site-brand { color: #fff; font-weight: 700; letter-spacing: .02em; }
    html[data-skin="pagleve"] .site-sub { color: rgba(255,255,255,.88); }
    html[data-skin="pagleve"] .site-stat strong { color: var(--pl-green); }
    html[data-skin="pagleve"] .btn-primary {
      background: var(--pl-green);
      border-color: var(--pl-green-deep);
      color: #1a2a0a;
      font-weight: 600;
    }
    html[data-skin="pagleve"] .btn-primary:hover { background: var(--pl-green-deep); color: #fff; }
    html[data-skin="pagleve"] .cart-fab, html[data-skin="pagleve"] .fab {
      background: var(--pl-green);
      color: #1a2a0a;
      border-color: var(--pl-green-deep);
    }
    html[data-skin="pagleve"] .cart-fab:hover, html[data-skin="pagleve"] .fab:hover {
      background: var(--pl-green-deep);
      color: #fff;
    }
    html[data-skin="pagleve"] .acc-title.linha-bold,
    html[data-skin="pagleve"] .acc-title.linha-retificada,
    html[data-skin="pagleve"] .acc-title.linha-polida { color: var(--pl-purple); }
    html[data-skin="pagleve"] .load-overlay { background: rgba(112, 45, 145, 0.06); }
    html[data-skin="pagleve"] .load-logo-pagleve {
      width: min(220px, 62vw);
      margin: 0 auto;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 40px rgba(112, 45, 145, 0.25);
    }
    html[data-skin="pagleve"] .load-logo-pagleve img { display: block; width: 100%; height: auto; }
    html[data-skin="pagleve"] .load-square.filled {
      background: var(--pl-purple);
      border-color: var(--pl-purple-deep);
    }
    html[data-skin="pagleve"] .page-head h1::before {
      background: linear-gradient(180deg, var(--pl-green), var(--pl-purple));
    }
    html[data-skin="pagleve"] .site-desconto label { color: rgba(255,255,255,.92); }
    html[data-skin="pagleve"] #desconto-pct {
      background: rgba(255,255,255,.96);
      border-color: rgba(255,255,255,.35);
      color: var(--pl-purple-deep);
      font-weight: 600;
    }
    html[data-skin="pagleve"][data-theme="dark"] .site-bar {
      background: linear-gradient(90deg, #3d1a52 0%, #2a1038 100%);
      border-bottom-color: var(--pl-green);
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) {
      table-layout: fixed;
      width: 100%;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-foto { width: 58px; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-modelo { width: 28%; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-marca { width: 12%; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-grupo { width: 14%; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-pack { width: 18%; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-preco { width: 10%; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-sel { width: 40px; text-align: center; }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-qty { width: 64px; }
    html[data-skin="pagleve"] .mark-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      padding: 0;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--surface);
      color: var(--muted);
      cursor: pointer;
      flex-shrink: 0;
    }
    html[data-skin="pagleve"] .mark-btn:hover { border-color: var(--accent-dim); color: var(--accent); }
    html[data-skin="pagleve"] .mark-btn.is-marked,
    html[data-skin="pagleve"] .mark-btn[aria-pressed="true"] {
      color: #e11d48;
      border-color: #fda4af;
      background: #fff1f2;
    }
    html[data-skin="pagleve"] .mark-btn svg { width: 18px; height: 18px; pointer-events: none; }
    html[data-skin="pagleve"] .pedido-qty-fav { color: #e11d48; font-weight: 700; }
    html[data-skin="pagleve"] .model-row.has-mark:not(.has-qty) {
      box-shadow: inset 3px 0 0 #fda4af;
    }
    html[data-skin="pagleve"] .catalog-card-pagleve {
      border-bottom: 1px solid var(--border-subtle);
      padding: 10px 0;
      max-width: 100%;
      box-sizing: border-box;
    }
    html[data-skin="pagleve"] .catalog-card-pagleve:last-child { border-bottom: 0; }
    html[data-skin="pagleve"] .pagleve-card-grid {
      display: grid;
      grid-template-columns: 52px minmax(0, 1fr) 56px 40px;
      column-gap: 8px;
      align-items: start;
    }
    html[data-skin="pagleve"] .pagleve-card-slot-foto { grid-column: 1; width: 52px; }
    html[data-skin="pagleve"] .pagleve-card-slot-body { grid-column: 2; min-width: 0; }
    html[data-skin="pagleve"] .pagleve-card-slot-qty { grid-column: 3; width: 56px; }
    html[data-skin="pagleve"] .pagleve-card-slot-heart { grid-column: 4; width: 40px; display: flex; justify-content: center; }
    html[data-skin="pagleve"] .pagleve-card-slot-foto .thumb-btn,
    html[data-skin="pagleve"] .pagleve-card-slot-foto .thumb-empty {
      width: 52px;
      height: 52px;
    }
    html[data-skin="pagleve"] .pagleve-card-title {
      font-size: .82rem;
      font-weight: 700;
      line-height: 1.2;
      color: var(--text-strong);
      word-break: break-word;
    }
    html[data-skin="pagleve"] .pagleve-card-code {
      margin-top: 2px;
      font-size: .68rem;
      color: var(--muted);
      line-height: 1.25;
    }
    html[data-skin="pagleve"] .pagleve-card-meta {
      margin-top: 6px;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.35;
      word-break: break-word;
    }
    html[data-skin="pagleve"] .pagleve-card-meta .pagleve-card-preco { margin-top: 4px; color: var(--text); font-weight: 600; }
    html[data-skin="pagleve"] .pagleve-card-qty-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      width: 100%;
    }
    html[data-skin="pagleve"] .pagleve-card-qty-label {
      font-size: .58rem;
      font-weight: 600;
      letter-spacing: .05em;
      text-transform: uppercase;
      color: var(--muted);
      line-height: 1;
    }
    html[data-skin="pagleve"] .pagleve-card-qty-stack .qty-input {
      width: 52px;
      min-width: 0;
      min-height: 40px;
      text-align: center;
      font-size: .92rem;
      font-weight: 700;
      padding: 4px 2px;
    }
    html[data-skin="pagleve"] .pagleve-card-m2hint {
      font-size: .58rem;
      line-height: 1.2;
      color: var(--muted);
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    html[data-skin="pagleve"] .pagleve-card-slot-heart .mark-btn {
      width: 36px;
      height: 36px;
    }
    html[data-skin="pagleve"] .qty-cell-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    html[data-skin="pagleve"] .col-marca,
    html[data-skin="pagleve"] .col-grupo {
      font-size: .74rem;
      color: var(--muted);
      white-space: normal;
      overflow: visible;
      text-overflow: unset;
      word-break: break-word;
      line-height: 1.35;
      vertical-align: top;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-modelo {
      word-break: break-word;
      line-height: 1.3;
      white-space: normal;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th {
      text-align: center;
      vertical-align: middle;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) tbody td {
      text-align: center;
      vertical-align: middle;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-modelo {
      text-align: left;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-foto .thumb-btn,
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-foto .thumb-empty {
      margin-left: auto;
      margin-right: auto;
    }
    html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) .col-qty .qty-input {
      margin-left: auto;
      margin-right: auto;
    }
    @media (max-width: 720px) {
      html[data-skin="pagleve"] .col-marca,
      html[data-skin="pagleve"] .col-grupo,
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(3),
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(4) { display: none; }
      html[data-skin="pagleve"] .col-sel,
      html[data-skin="pagleve"] .col-qty,
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(7),
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(8) {
        position: sticky;
        background: var(--surface);
        z-index: 1;
        box-shadow: -4px 0 6px rgba(0,0,0,.05);
      }
      html[data-skin="pagleve"] .col-sel,
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(7) {
        right: 58px;
        width: 40px;
        min-width: 40px;
        padding-left: 2px;
        padding-right: 2px;
      }
      html[data-skin="pagleve"] .col-qty,
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(8) {
        right: 0;
        width: 58px;
        min-width: 58px;
        padding-left: 4px;
        padding-right: 4px;
      }
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(7),
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(8) {
        background: var(--surface-2);
        z-index: 2;
      }
    }
    html[data-skin="pagleve"] .pagleve-catalog-filter {
      flex: 1 1 108px;
      min-width: 0;
      max-width: 156px;
      font-size: .74rem;
    }
    html[data-skin="pagleve"] .pagleve-marca-filter {
      position: relative;
      flex: 1 1 120px;
      min-width: 0;
    }
    html[data-skin="pagleve"] .pagleve-marca-filter-btn {
      width: 100%;
      justify-content: center;
      gap: 6px;
      font-size: .74rem;
      padding: 8px 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    html[data-skin="pagleve"] .pagleve-marca-filter-btn.active {
      border-color: var(--pl-purple);
      color: var(--pl-purple-deep);
      background: var(--accent-muted);
    }
    html[data-skin="pagleve"] .pagleve-filter-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      font-size: .65rem;
      font-weight: 700;
      background: var(--pl-purple);
      color: #fff;
      line-height: 1;
    }
    html[data-skin="pagleve"] .pagleve-marca-panel {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      z-index: 50;
      min-width: min(280px, calc(100vw - 28px));
      max-height: min(52vh, 320px);
      overflow: auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 8px 0 6px;
    }
    html[data-skin="pagleve"] .pagleve-marca-panel[hidden] { display: none !important; }
    html[data-skin="pagleve"] .pagleve-marca-panel-head {
      display: flex;
      gap: 6px;
      padding: 0 10px 8px;
      border-bottom: 1px solid var(--border-subtle);
      margin-bottom: 4px;
    }
    html[data-skin="pagleve"] .pagleve-marca-panel-head .btn {
      flex: 1;
      padding: 6px 8px;
      font-size: .7rem;
    }
    html[data-skin="pagleve"] .pagleve-marca-option {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 12px;
      cursor: pointer;
      font-size: .78rem;
      line-height: 1.3;
    }
    html[data-skin="pagleve"] .pagleve-marca-option:hover { background: var(--accent-muted); }
    html[data-skin="pagleve"] .pagleve-marca-option input {
      margin-top: 2px;
      flex-shrink: 0;
      accent-color: var(--pl-purple);
    }
    html[data-skin="pagleve"] .pagleve-marca-option span {
      min-width: 0;
      word-break: break-word;
    }
    html[data-skin="pagleve"] .pagleve-preco-filter { position: relative; flex: 0 0 auto; }
    html[data-skin="pagleve"] .pagleve-preco-filter-btn {
      position: relative;
      min-width: 44px;
      justify-content: center;
      color: var(--pl-purple-deep);
    }
    html[data-skin="pagleve"] .pagleve-preco-filter-btn .pagleve-filter-badge {
      position: absolute;
      top: 4px;
      right: 4px;
      min-width: 8px;
      padding: 0 4px;
    }
    html[data-skin="pagleve"] .pagleve-preco-filter-btn.active {
      border-color: var(--pl-purple);
      background: var(--accent-muted);
    }
    html[data-skin="pagleve"] .pagleve-preco-overlay {
      position: fixed;
      inset: 0;
      z-index: 1200;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(0, 0, 0, .42);
    }
    html[data-skin="pagleve"] .pagleve-preco-overlay.open { display: flex; }
    html[data-skin="pagleve"] .pagleve-preco-dialog {
      width: min(320px, 100%);
      max-height: min(90vh, 420px);
      overflow: auto;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 14px 16px 12px;
    }
    html[data-skin="pagleve"] .pagleve-preco-dialog-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 6px;
    }
    html[data-skin="pagleve"] .pagleve-preco-panel-title {
      margin: 0;
      font-size: .88rem;
      font-weight: 600;
      color: var(--text-strong);
    }
    html[data-skin="pagleve"] .pagleve-preco-panel-sub {
      margin: 4px 0 0;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.35;
    }
    html[data-skin="pagleve"] .pagleve-preco-dialog-close {
      flex-shrink: 0;
      width: 34px;
      height: 34px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: transparent;
      color: var(--text);
      font-size: 1.1rem;
      cursor: pointer;
      line-height: 1;
    }
    html[data-skin="pagleve"] .pagleve-preco-dialog-close:hover {
      background: var(--accent-muted);
      border-color: var(--accent-dim);
    }
    html[data-skin="pagleve"] .pagleve-preco-dual {
      position: relative;
      height: 32px;
      margin: 8px 0 4px;
    }
    html[data-skin="pagleve"] .pagleve-preco-dual input[type="range"] {
      position: absolute;
      left: 0;
      width: 100%;
      margin: 0;
      pointer-events: none;
      height: 6px;
      top: 50%;
      transform: translateY(-50%);
      -webkit-appearance: none;
      appearance: none;
      background: transparent;
    }
    html[data-skin="pagleve"] .pagleve-preco-dual input[type="range"]::-webkit-slider-thumb {
      pointer-events: auto;
      -webkit-appearance: none;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      border: 2px solid var(--pl-purple);
      box-shadow: 0 1px 4px rgba(0,0,0,.15);
      cursor: pointer;
    }
    html[data-skin="pagleve"] .pagleve-preco-dual input[type="range"]::-moz-range-thumb {
      pointer-events: auto;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      border: 2px solid var(--pl-purple);
      box-shadow: 0 1px 4px rgba(0,0,0,.15);
      cursor: pointer;
    }
    html[data-skin="pagleve"] .pagleve-preco-track {
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 6px;
      transform: translateY(-50%);
      border-radius: 999px;
      background: var(--surface-3);
      pointer-events: none;
    }
    html[data-skin="pagleve"] .pagleve-preco-track-fill {
      position: absolute;
      top: 0;
      bottom: 0;
      border-radius: 999px;
      background: var(--pl-purple);
    }
    html[data-skin="pagleve"] .pagleve-preco-labels {
      display: flex;
      justify-content: space-between;
      font-size: .76rem;
      font-weight: 600;
      color: var(--text-strong);
      font-variant-numeric: tabular-nums;
      margin-bottom: 10px;
    }
    html[data-skin="pagleve"] .pagleve-preco-panel-foot {
      display: flex;
      gap: 8px;
    }
    html[data-skin="pagleve"] .pagleve-preco-panel-foot .btn { flex: 1; font-size: .72rem; padding: 6px 8px; }
    @media (max-width: 720px) {
      html[data-skin="pagleve"] .toolbar-main {
        flex-wrap: wrap;
        align-items: stretch;
      }
      html[data-skin="pagleve"] .toolbar-main .search {
        flex: 1 1 100%;
        min-width: 0;
      }
      html[data-skin="pagleve"] .toolbar-main .pagleve-catalog-filter,
      html[data-skin="pagleve"] .toolbar-main .pagleve-marca-filter {
        flex: 1 1 calc(50% - 6px);
        max-width: none;
      }
    }
    @media (max-width: 480px) {
      html[data-skin="pagleve"] .col-qty,
      html[data-skin="pagleve"] .model-table:not(.catalog-pedido-table) thead th:nth-child(7) {
        width: 54px;
        min-width: 54px;
      }
    }
`;

function buildBrandSkinCss(skin) {
  const tokens = BRAND_SKIN_TOKENS[skin];
  if (!tokens) return '';
  let css = FORMIGRES_SKIN_CSS
    .replaceAll('formigres', skin)
    .replaceAll('#da1c24', tokens.accent)
    .replaceAll('#b01219', tokens.accentBright)
    .replaceAll('rgba(218,28,36', `rgba(${tokens.accentRgb}`)
    .replaceAll('#f9e5e6', tokens.demoBg);
  if (skin === 'gabriela') {
    css += `
    html[data-skin="gabriela"] {
      --bg: #f5fafb;
      --bg-elevated: #ffffff;
      --surface: #ffffff;
      --surface-2: #f0f8fa;
      --surface-3: #e8f4f7;
    }
    html[data-skin="gabriela"] .acc-linha > summary .acc-title { text-transform: none; letter-spacing: .01em; }
    html[data-skin="gabriela"] .catalog-meta-colecao {
      font-family: "Montserrat", sans-serif;
      font-size: .72rem;
      font-weight: 500;
      color: var(--muted);
      letter-spacing: .01em;
    }
    html[data-skin="gabriela"] .catalog-card-badge-row .pedido-meta-uso-sq + .pedido-meta-uso-sq {
      margin-left: 4px;
    }
    html[data-skin="gabriela"] .lightbox-panel {
      border-radius: 0;
    }
    html[data-skin="gabriela"] .lightbox-stage {
      background: #f9fcfd;
    }
    html[data-skin="gabriela"] .lightbox-close,
    html[data-skin="gabriela"] .lightbox-fabricante-link {
      border-radius: 0;
    }
    `;
  }
  return css;
}

function buildRegimeUfOptions(selectedUf = 'AM') {
  const sel = isRegimeCompradorUf(selectedUf) ? String(selectedUf).toUpperCase() : 'AM';
  return REGIME_COMPRADOR_UF_LIST.map(({ uf, nome }) =>
    `<option value="${uf}"${uf === sel ? ' selected' : ''}>${uf} — ${escTpl(nome)}</option>`,
  ).join('');
}

function buildHtml({ classif, itens, antLogoDataUri = '', brandLogoDataUri = '', pdfThumbs = {}, pdfFontCss = '', cfg = CFG }) {
  const gerado = new Date(classif.geradoEm || Date.now()).toLocaleString('pt-BR');
  const total = itens.length;
  const comFoto = itens.filter((i) => i.imagem_url).length;
  const loadSquaresHtml = Array.from({ length: 20 }, () => '<span class="load-square"></span>').join('');
  const isB2bSkin = isB2bCatalogSkin(cfg.skin);
  const isB2bPaleteTable = isB2bSkin;
  const isPagleveSkin = cfg.skin === 'pagleve';
  const pedidoPdfLayoutHtml = isPagleveSkin
    ? `<div class="pedido-pdf-layout" id="pedido-pdf-layout-wrap">
        <p class="pedido-pdf-layout-label">Formato do PDF</p>
        <div class="pedido-pdf-layout-opts" role="radiogroup" aria-label="Formato do PDF do pedido">
          <button type="button" class="pedido-pdf-layout-opt" data-pdf-layout="a4" aria-pressed="true">A4 — imprimir</button>
          <button type="button" class="pedido-pdf-layout-opt" data-pdf-layout="mobile" aria-pressed="false">Celular</button>
        </div>
      </div>`
    : '';
  const pagleveGroupDefault = isPagleveSkin ? 'acabamento-formato' : 'formato-acabamento';
  const pagleveGroupFmtSel = pagleveGroupDefault === 'formato-acabamento' ? ' selected' : '';
  const pagleveGroupAcabSel = pagleveGroupDefault === 'acabamento-formato' ? ' selected' : '';
  const gabrielaCatalogFiltersHtml = '';
  const pagleveCatalogFiltersHtml = isPagleveSkin
    ? '<div class="pagleve-marca-filter" id="filter-superficie-wrap">'
      + '<button type="button" class="btn pagleve-marca-filter-btn" id="filter-superficie-btn" aria-expanded="false" aria-haspopup="listbox">'
      + 'Superfície <span class="pagleve-filter-badge" id="filter-superficie-badge" hidden></span></button>'
      + '<div class="pagleve-marca-panel" id="filter-superficie-panel" hidden role="listbox" aria-multiselectable="true" aria-label="Filtrar por superfície">'
      + '<div class="pagleve-marca-panel-head">'
      + '<button type="button" class="btn" id="filter-superficie-clear">Limpar</button>'
      + '<button type="button" class="btn" id="filter-superficie-all">Todas</button>'
      + '</div><div class="pagleve-marca-options" id="filter-superficie-options"></div></div></div>'
      + '<div class="pagleve-marca-filter" id="filter-uso-wrap">'
      + '<button type="button" class="btn pagleve-marca-filter-btn" id="filter-uso-btn" aria-expanded="false" aria-haspopup="listbox">'
      + 'Local de uso <span class="pagleve-filter-badge" id="filter-uso-badge" hidden></span></button>'
      + '<div class="pagleve-marca-panel" id="filter-uso-panel" hidden role="listbox" aria-multiselectable="true" aria-label="Filtrar por local de uso PEI">'
      + '<div class="pagleve-marca-panel-head">'
      + '<button type="button" class="btn" id="filter-uso-clear">Limpar</button>'
      + '<button type="button" class="btn" id="filter-uso-all">Todos</button>'
      + '</div><div class="pagleve-marca-options" id="filter-uso-options"></div></div></div>'
      + '<div class="pagleve-preco-filter" id="filter-preco-wrap">'
      + '<button type="button" class="btn btn-icon pagleve-preco-filter-btn" id="filter-preco-btn" aria-expanded="false" aria-haspopup="dialog" aria-label="Faixa de preço por m²" title="Faixa de preço (R$/m²)">'
      + '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>'
      + '<span class="pagleve-filter-badge" id="filter-preco-badge" hidden></span></button></div>'
    : '';
  const paglevePrecoDialogHtml = isPagleveSkin
    ? '<div class="pagleve-preco-overlay" id="filter-preco-overlay" role="dialog" aria-modal="true" aria-label="Faixa de preço" aria-hidden="true">'
      + '<div class="pagleve-preco-dialog" id="filter-preco-dialog">'
      + '<div class="pagleve-preco-dialog-head">'
      + '<div><p class="pagleve-preco-panel-title">Faixa de preço (R$/m²)</p>'
      + '<p class="pagleve-preco-panel-sub" id="filter-preco-sub">Valores com desconto da barra superior, quando houver.</p></div>'
      + '<button type="button" class="pagleve-preco-dialog-close" id="filter-preco-close" aria-label="Fechar">×</button>'
      + '</div>'
      + '<div class="pagleve-preco-dual">'
      + '<div class="pagleve-preco-track" aria-hidden="true"><div class="pagleve-preco-track-fill" id="filter-preco-fill"></div></div>'
      + '<input type="range" id="filter-preco-min-range" min="0" max="200" step="0.1" value="0" aria-label="Preço mínimo" />'
      + '<input type="range" id="filter-preco-max-range" min="0" max="200" step="0.1" value="200" aria-label="Preço máximo" />'
      + '</div>'
      + '<div class="pagleve-preco-labels"><span id="filter-preco-min-label">R$ 0</span><span id="filter-preco-max-label">R$ 200</span></div>'
      + '<div class="pagleve-preco-panel-foot">'
      + '<button type="button" class="btn" id="filter-preco-clear">Limpar</button>'
      + '<button type="button" class="btn btn-primary" id="filter-preco-apply">Aplicar</button>'
      + '</div></div></div>'
    : '';
  const qtyLabel = cfg.qtyLabel || (isB2bPaleteTable ? 'Paletes' : 'Caixas');
  const qtyLabelPl = cfg.qtyLabelPl || (isB2bPaleteTable ? 'paletes' : 'caixas');
  const qtyUnit = cfg.qtyUnit || (isB2bPaleteTable ? 'palete' : 'caixa');
  const pedidoTableColgroup = isB2bPaleteTable
    ? '<colgroup><col class="col-foto"><col class="col-modelo"><col class="col-qty"><col class="col-m2"><col class="col-cx"><col class="col-peso"><col class="col-emb"><col class="col-preco"><col class="col-sub"></colgroup>'
    : '<colgroup><col class="col-foto"><col class="col-modelo"><col class="col-qty"><col class="col-m2u"><col class="col-m2"><col class="col-preco"><col class="col-sub"></colgroup>';
  const pedidoTableHead = isB2bPaleteTable
    ? '<th class="pedido-col-foto">Foto</th><th class="pedido-col-modelo">Modelo</th><th class="pedido-col-qty">Paletes</th><th class="pedido-col-num">m² total</th><th class="pedido-col-num">Caixas</th><th class="pedido-col-num">Peso</th><th class="pedido-col-emb">Por palete</th><th class="pedido-col-num">Preço/m²</th><th class="pedido-col-num col-subtotal">Subtotal</th>'
    : '<th class="pedido-col-foto">Foto</th><th class="pedido-col-modelo">Modelo</th><th class="pedido-col-qty">Caixas</th><th class="pedido-col-num">m²/cx</th><th class="pedido-col-num">m² total</th><th class="pedido-col-num">Preço/m²</th><th class="pedido-col-num col-subtotal">Subtotal</th>';
  const catalogCfg = getCatalogConfig(cfg);
    const catalogoJson = JSON.stringify({
    itens: itens.map(slimItem),
    config: {
      linhaOrder: catalogCfg.linhaOrder,
      linhaLabel: catalogCfg.linhaLabel,
      tipoOrder: catalogCfg.tipoOrder,
      tipoLabel: catalogCfg.tipoLabel,
      acabOrder: catalogCfg.acabOrder,
      polidaDentroRetificada: catalogCfg.polidaDentroRetificada || false,
      qtyUnit,
      qtyLabel,
      qtyLabelPl,
      pdfThumbsUrl: cfg.pdfThumbsExternal ? 'pdf-thumbs.json' : '',
    },
  }).replace(/</g, '\\u003c');
  const pdfThumbsJson = JSON.stringify(pdfThumbs).replace(/</g, '\\u003c');
  const pdfFontCssSafe = String(pdfFontCss).replace(/<\/style/gi, '<\\/style');

  const carmeloMarcaSplash = Boolean(cfg.carmeloMarcaSplash && cfg.marcaSlug);
  const savaneMarcaSplash = Boolean(cfg.savaneMarcaSplash && b2bSavaneFamilySkin(cfg.skin));
  const vitrineBootSplash = Boolean(
    cfg.catalogLayout === 'vitrine' && (savaneMarcaSplash || cfg.vitrineBootSplash),
  );
  const brandMarcaSplash = carmeloMarcaSplash || savaneMarcaSplash;
  const girafaIconDataUri = cfg.girafaIconPath ? loadImageDataUri(cfg.girafaIconPath) : '';
  const faviconDataUri = cfg.faviconPath ? loadImageDataUri(cfg.faviconPath) : girafaIconDataUri;
  const savaneFaviconLgDataUri = cfg.skin === 'savane'
    ? (loadImageDataUri(savaneFaviconLgPath()) || faviconDataUri)
    : '';
  const rochaFaviconLgDataUri =
    cfg.skin === 'rocha' ? (loadImageDataUri(rochaFaviconLgPath()) || faviconDataUri) : '';
  const alfagresFaviconLgDataUri =
    cfg.skin === 'alfagres' ? (loadImageDataUri(alfagresFaviconLgPath()) || faviconDataUri) : '';
  const cejatelFaviconLgDataUri =
    cfg.skin === 'cejatel' ? (loadImageDataUri(cejatelFaviconLgPath()) || faviconDataUri) : '';
  const headerLogo = brandLogoDataUri || antLogoDataUri;
  const savaneMastheadLogoDataUri = cfg.skin === 'savane'
    ? (loadImageDataUri(savaneLogoWhitePath()) || headerLogo)
    : headerLogo;
  const rochaMastheadLogoDataUri =
    cfg.skin === 'rocha'
      ? loadImageDataUri(rochaLogoMastheadPath()) || loadImageDataUri(rochaLogoPath()) || headerLogo
      : headerLogo;
  const alfagresMastheadLogoDataUri =
    cfg.skin === 'alfagres' ? loadImageDataUri(alfagresLogoPath()) || headerLogo : headerLogo;
  const b2bFamilySplashLogoDataUri =
    cfg.skin === 'savane'
      ? savaneMastheadLogoDataUri
      : cfg.skin === 'rocha'
        ? rochaMastheadLogoDataUri
        : cfg.skin === 'alfagres'
          ? alfagresMastheadLogoDataUri
          : headerLogo;
  const pageHeadLogoExtra = cfg.pageHeadLogoPath ? loadImageDataUri(cfg.pageHeadLogoPath) : '';
  const pageHeadLogo = pageHeadLogoExtra || headerLogo;
  const hubMarcaMeta = cfg.marcaSlug
    ? MODO === 'cejatel'
      ? getCejatelMarcaBySlug(cfg.marcaSlug)
      : getCarmeloMarcaBySlug(cfg.marcaSlug)
    : null;
  let pdfSkinTokens = BRAND_SKIN_TOKENS[cfg.skin] || BRAND_SKIN_TOKENS.formigres;
  if (hubMarcaMeta) {
    pdfSkinTokens = {
      accent: hubMarcaMeta.accent,
      accentBright: hubMarcaMeta.accentBright,
      accentRgb: hubMarcaMeta.accentRgb,
      demoBg: hubMarcaMeta.demoBg,
    };
  }
  const pdfFilenamePrefixJs = JSON.stringify(cfg.pdfFilenamePrefix || '');
  const pdfPrintTitleJs = JSON.stringify(cfg.pdfPrintTitle || cfg.h1 || '');
  const pdfBrandLogoJs =
    (cfg.pdfBrandLogo === true ||
      (cfg.marcaSlug && cfg.pdfBrandLogo !== false) ||
      (isB2bSkin && cfg.pdfBrandLogo !== false && headerLogo)) &&
    headerLogo
      ? JSON.stringify(headerLogo)
      : '""';
  const pdfPrintAccentJs = JSON.stringify(
    cfg.pdfPrintAccent || pdfSkinTokens.accentBright || pdfSkinTokens.accent,
  );
  const pdfPrintHeadJs = JSON.stringify(
    cfg.pdfPrintHead || (cfg.skin === 'savane' ? '#373435' : '#2f2f2f'),
  );
  const catalogTourHelpFab = hubMarcaMeta
    ? MODO === 'cejatel'
      ? buildCejatelMarcaTourHelpFab(hubMarcaMeta)
      : buildCarmeloMarcaTourHelpFab(hubMarcaMeta)
    : null;
  const loaderHtml = isPagleveSkin
    ? `<div class="load-logo-pagleve" aria-hidden="true"><img src="${headerLogo}" alt="" width="220" height="220" /></div>`
    : savaneMarcaSplash
    ? `<div class="load-logo-savane load-brand-lockup" aria-hidden="true"><img src="${b2bFamilySplashLogoDataUri}" alt="" width="300" height="64" /></div>`
    : isB2bSkin
    ? `<div class="load-logo-${escTpl(cfg.skin)}" aria-hidden="true"><img src="${cfg.skin === 'rocha' ? rochaMastheadLogoDataUri : headerLogo}" alt="" width="${cfg.skin === 'rocha' ? '215' : '240'}" height="${cfg.skin === 'rocha' ? '44' : '41'}" /></div>`
    : `<div class="load-logo-ant" aria-hidden="true">
        <img class="load-ant-ghost" src="${antLogoDataUri || ''}" alt="" width="200" height="120" />
        <div class="load-ant-fill-wrap" id="load-ant-fill-wrap">
          <img src="${antLogoDataUri || ''}" alt="" width="200" height="120" />
        </div>
        <span class="load-pct" id="load-pct" aria-hidden="true">0%</span>
      </div>`;
  const siteBrandHtml = isB2bSkin
    ? ''
    : isPagleveSkin
      ? `<span class="site-brand">Pague Leve</span>`
      : `<span class="site-brand">Formigres</span>`;
  const headBrandName = cfg.pageHeadLogoAlt
    || (cfg.skin === 'arielle'
      ? 'Arielle'
      : cfg.skin === 'savane'
        ? 'Savane'
        : cfg.skin === 'rocha'
          ? 'Grupo Rocha'
        : cfg.skin === 'alfagres'
          ? 'Alfagrês'
        : cfg.skin === 'gabriela'
          ? 'Gabriella Revestimentos'
          : cfg.skin === 'pagleve'
            ? 'Pague Leve'
            : 'Formigres');
  const savaneHeaderLayout =
    b2bSavaneFamilySkin(cfg.skin) ||
    b2bCarmeloFiorSavaneVitrineChrome(cfg) ||
    b2bCejatelSavaneVitrineChrome(cfg);
  const b2bFacetFilterLayout = savaneHeaderLayout || cfg.skin === 'formigres' || cfg.skin === 'gabriela' || b2bMultiMarcaSkin(cfg.skin);
  const pageHeadBrandHtml = !b2bFacetFilterLayout && (isB2bSkin || isPagleveSkin) && pageHeadLogo
    ? `<a class="page-head-brand-lockup" href="${escTpl(cfg.brandSiteUrl || (cfg.skin === 'arielle' ? 'https://www.carmelofior.com.br/produtos?category=4' : cfg.skin === 'pagleve' ? 'https://www.instagram.com/paguelevepisoseporcelanatos/' : 'https://www.formigres.com.br/'))}" target="_blank" rel="noopener noreferrer" aria-label="${escTpl(cfg.brandSiteLabel || headBrandName)}">
        <img class="page-head-logo" src="${pageHeadLogo}" alt="${escTpl(headBrandName)}" width="${cfg.skin === 'pagleve' ? '120' : '180'}" height="${cfg.skin === 'pagleve' ? '120' : '31'}" />
      </a>`
    : '';
  const b2bHubHref = (cfg.cejatelHubUrl || cfg.carmeloHubUrl)
    ? String(cfg.cejatelHubUrl || cfg.carmeloHubUrl).replace(/\/?$/, '/')
    : '';
  const hubNavLabel = cfg.hubNavLabel || (cfg.skin === 'cejatel' ? '← Grupo Cejatel' : '← Marcas Carmelo');
  const showHubNav = b2bHubHref && cfg.marcaSlug && !cfg.singleCatalog;
  const siteHubHtml = showHubNav
    ? `<a class="site-hub-link" href="${escTpl(b2bHubHref)}">← Marcas</a><span class="site-divider" aria-hidden="true"></span>`
    : '';
  const carmeloVitrineHubLogoSrc =
    VITRINE_BUILD && cfg.carmeloHubUrl
      ? cfg.marcaSlug
        ? '../../assets/carmelofior-porcelanato-logo.webp'
        : './assets/carmelofior-porcelanato-logo.webp'
      : '';
  const b2bFacetHubNavHtml = showHubNav
    ? carmeloVitrineHubLogoSrc
      ? `<a class="b2b-facet-hub-link b2b-facet-hub-link--group-logo" href="${escTpl(b2bHubHref)}" aria-label="Marcas Carmelo Fior"><img src="${carmeloVitrineHubLogoSrc}" alt="Carmelo Fior" width="160" height="36" decoding="async" /></a>`
      : `<a class="b2b-facet-hub-link" href="${escTpl(b2bHubHref)}">${escTpl(hubNavLabel)}</a>`
    : '';
  const siteDescontoHtml = `<div class="site-desconto">
        <label for="desconto-pct">${isB2bSkin ? 'Desc. comercial' : 'Desconto'}</label>
        <div class="desconto-row">
          <input type="number" id="desconto-pct" min="0" max="100" step="0.1" inputmode="decimal" placeholder="0" aria-label="Desconto comercial em percentual" />
          <span class="pct-suffix">%</span>
        </div>
      </div>`;
  const siteStatHtml = `<span class="site-stat" id="stat-modelos"><strong id="stat-modelos-count">${total}</strong> <span id="stat-modelos-label">modelos</span></span>`;
  const b2bFacetLeanChrome = Boolean(b2bFacetFilterLayout && isB2bSkin);
  const carmeloMarcaLeanChrome = b2bFacetLeanChrome;
  const b2bFacetMenuBtnHtml = b2bFacetFilterLayout ? buildSavaneMastheadMenuBtnHtml() : '';
  const b2bFacetMastheadLogoSrc =
    cfg.skin === 'savane'
      ? savaneMastheadLogoDataUri
      : cfg.skin === 'rocha'
        ? rochaMastheadLogoDataUri
        : cfg.skin === 'alfagres'
          ? alfagresMastheadLogoDataUri
        : headerLogo;
  const b2bFacetMastheadToolsHtml = b2bFacetLeanChrome
    ? (siteHubHtml || '')
    : `${siteHubHtml}${siteDescontoHtml}${siteStatHtml}`;
  const b2bFacetStatBelowHtml = b2bFacetLeanChrome
    ? `<div class="b2b-facet-masthead-stat" aria-live="polite">${siteStatHtml}</div>`
    : '';
  const b2bFacetMastheadHtml =
    b2bFacetFilterLayout && b2bFacetMastheadLogoSrc
      ? buildB2bFacetMastheadHtml({
        menuBtnHtml: b2bFacetMenuBtnHtml,
        logoSrc: b2bFacetMastheadLogoSrc,
        logoAlt: escTpl(headBrandName),
        brandUrl: escTpl(
          cfg.brandSiteUrl
            || (cfg.skin === 'arielle'
              ? 'https://www.carmelofior.com.br/produtos?category=4'
              : cfg.skin === 'formigres'
                ? 'https://www.formigres.com.br/'
                : cfg.skin === 'gabriela'
                  ? 'https://gabcer.com.br/'
                  : cfg.skin === 'rocha'
                    ? 'https://www.portalgruporocha.com.br/produtos'
                  : cfg.skin === 'alfagres'
                    ? 'https://www.alfagres.com.br/produtos/'
                  : 'https://www.savane.com.br/'),
        ),
        brandLabel: escTpl(cfg.brandSiteLabel || headBrandName),
        toolsHtml: b2bFacetMastheadToolsHtml,
        logoWhite: cfg.skin === 'savane' || cfg.skin === 'alfagres',
        leanChrome: b2bFacetLeanChrome,
        brandDarkBar:
          savaneHeaderLayout && b2bFacetLeanChrome && !b2bMultiMarcaSkin(cfg.skin),
        statBelowHtml: b2bFacetStatBelowHtml,
        hubNavHtml: b2bFacetHubNavHtml,
        logoIntrinsicWidth: cfg.skin === 'alfagres' ? 110 : 200,
        logoIntrinsicHeight: cfg.skin === 'alfagres' ? 90 : 45,
      })
      : '';
  const savaneExploreHeroHtml = '';
  const savanePageHeadHtml =
    b2bFacetLeanChrome
      ? ''
      : !savaneHeaderLayout || !savaneExploreHeroHtml
        ? `<div class="page-head${pageHeadBrandHtml ? ' page-head-with-brand' : ''}">
      <div class="page-head-copy">
        <h1>${escTpl(cfg.h1)}</h1>
        <p class="page-head-hint">${escTpl(cfg.hint)}</p>
      </div>
      ${pageHeadBrandHtml}
    </div>`
        : '';
  const siteBarLeadHtml = isB2bSkin
    ? (savaneHeaderLayout
      ? `${siteHubHtml}`
      : `${siteHubHtml}<span class="site-sub site-sub-lead">${escTpl(cfg.siteSub || 'Catálogo B2B')}</span>`)
    : `${siteBrandHtml}<span class="site-divider" aria-hidden="true"></span><span class="site-sub">${escTpl(cfg.siteSub || 'Pedido B2B · Lojistas')}</span>`;
  const siteBarHtml = `<header class="site-bar">
    <div class="site-bar-inner">
      ${siteBarLeadHtml}
      <span class="site-bar-spacer" aria-hidden="true"></span>
      ${siteDescontoHtml}
      ${siteStatHtml}
    </div>
  </header>`;
  const savaneVitrinePwa =
    cfg.skin === 'savane' && cfg.catalogLayout === 'vitrine';
  const savaneVitrinePwaHead = savaneVitrinePwa
    ? buildSavaneVitrinePwaHeadHtml({
      shortName: 'Savane',
    })
    : '';
  const faviconHtml =
    cfg.skin === 'savane' && (faviconDataUri || savaneFaviconLgDataUri || savaneVitrinePwa)
      ? buildSavaneFaviconLinksHtml(faviconDataUri, savaneFaviconLgDataUri, {
        vitrinePwaHeadHtml: savaneVitrinePwaHead || undefined,
      })
      : cfg.skin === 'rocha' && (faviconDataUri || rochaFaviconLgDataUri)
        ? buildRochaFaviconLinksHtml(faviconDataUri, rochaFaviconLgDataUri)
        : cfg.skin === 'alfagres' && (faviconDataUri || alfagresFaviconLgDataUri)
          ? buildAlfagresFaviconLinksHtml(faviconDataUri, alfagresFaviconLgDataUri)
        : cfg.skin === 'cejatel' && (faviconDataUri || cejatelFaviconLgDataUri)
          ? buildCejatelFaviconLinksHtml(faviconDataUri, cejatelFaviconLgDataUri)
          : faviconDataUri
      ? `<link rel="icon" type="image/png" sizes="32x32" href="${faviconDataUri}" />
  <link rel="apple-touch-icon" href="${girafaIconDataUri || faviconDataUri}" />`
      : '';
  const themeToggleHtml = '';
  const suframaClientJs = isB2bSkin
    ? buildSuframaClientJs({
      fabricanteUf: cfg.fabricanteUf || 'SP',
      fabricanteNome: cfg.fabricanteNome || 'Formigres',
    })
    : '';
  const catalogTourEnabled = isB2bSkin || isPagleveSkin;
  const catalogTourJs = catalogTourEnabled
    ? buildCatalogTourClientJs({
      tourKey: cfg.tourKey,
      tourMarcaLabel: cfg.tourMarcaLabel || '',
      tourRegimeOrigem: cfg.tourRegimeOrigem || '',
      skin: cfg.skin,
      qtyLabelPl,
      b2bFacetLayout: Boolean(b2bFacetFilterLayout && isB2bSkin),
      carmeloFacetLayout: Boolean(cfg.marcaSlug),
    })
    : '';
  const regimeEditorFieldsHtml = isB2bSkin
    ? `<p class="regime-dialog-fabricante" id="regime-fabricante-hint">Fabricante: ${escTpl(cfg.fabricanteNome || 'Formigres')} (${escTpl(cfg.fabricanteUf || 'SP')})</p>
        <label class="regime-dialog-switch" for="regime-dialog-enabled">
          <input type="checkbox" id="regime-dialog-enabled" />
          <span class="regime-dialog-switch-ui" aria-hidden="true"></span>
          <span class="regime-dialog-switch-text">Ativar incentivo Suframa neste catálogo</span>
        </label>
        <div class="regime-dialog-config" id="regime-dialog-config">
          <div class="regime-dialog-fields">
            <div class="regime-field">
              <label for="regime-comprador-uf">Seu estado (UF)</label>
              <select id="regime-comprador-uf">${buildRegimeUfOptions('AM')}</select>
            </div>
            <div class="regime-field">
              <label for="regime-destino">Destino Suframa</label>
              <select id="regime-destino">
                <option value="zfm">ZFM (Manaus e entorno)</option>
                <option value="alc">ALC (cidades de fronteira)</option>
                <option value="amoc">Amazônia Ocidental</option>
              </select>
            </div>
            <div class="regime-field">
              <label for="regime-tributario">Regime tributário do comprador</label>
              <select id="regime-tributario">
                <option value="lucro_presumido">Lucro presumido / Simples</option>
                <option value="lucro_real">Lucro real</option>
              </select>
            </div>
          </div>
          <p class="regime-hint regime-dialog-calc" id="regime-icms-hint"></p>
          <p class="regime-hint" id="regime-hint-amoc" hidden>
            Para produtos cerâmicos (NCM 6907), o benefício da Amazônia Ocidental aplica-se ao IPI.
            Como este produto já possui alíquota zero de IPI na tabela nacional, o preço não sofre alterações.
          </p>
        </div>
        <p class="regime-dialog-summary" id="regime-dialog-summary" hidden></p>`
    : '';
  const regimePanelHtml = isB2bSkin
    ? `<section class="regime-panel${carmeloMarcaLeanChrome ? ' regime-panel-offscreen' : ''}" id="regime-panel" aria-label="Regime especial Suframa"${carmeloMarcaLeanChrome ? ' hidden' : ''}>
      <div class="regime-panel-head">
        <label class="regime-switch">
          <input type="checkbox" id="regime-especial-enabled" />
          <span class="regime-switch-ui" aria-hidden="true"></span>
          <span class="regime-switch-label">Regime especial</span>
        </label>
        <div class="regime-panel-actions">
          <span class="regime-aliquota-pill" id="regime-aliquota-pill" hidden>
            Incentivo <strong id="regime-aliquota-val">0%</strong>
          </span>
          <button type="button" class="regime-edit-btn" id="regime-edit-btn" hidden aria-label="Editar regime especial" title="Editar regime">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
        </div>
      </div>
      <p class="regime-summary" id="regime-summary" hidden></p>
    </section>`
    : '';
  const regimeDialogHtml = isB2bSkin
      ? `<div class="regime-overlay" id="regime-overlay" role="dialog" aria-modal="true" aria-label="Regime especial Suframa">
      <section class="regime-dialog" id="regime-dialog">
        <div class="regime-dialog-head">
          <h2>Regime Suframa</h2>
          <button type="button" class="regime-dialog-close" id="regime-dialog-close" aria-label="Fechar">×</button>
        </div>
        ${regimeEditorFieldsHtml}
      </section>
    </div>`
      : '';
  const catalogConfirmHtml = isB2bSkin
    ? `<div class="catalog-confirm-overlay" id="catalog-confirm" hidden role="dialog" aria-modal="true" aria-labelledby="catalog-confirm-title">
      <div class="catalog-confirm-dialog">
        <h2 id="catalog-confirm-title" data-catalog-confirm-title>Confirmar</h2>
        <p class="catalog-confirm-msg" data-catalog-confirm-msg></p>
        <div class="catalog-confirm-actions">
          <button type="button" class="btn" data-catalog-confirm-cancel>Cancelar</button>
          <button type="button" class="btn btn-primary catalog-confirm-ok" data-catalog-confirm-ok>Limpar</button>
        </div>
      </div>
    </div>`
    : '';

  const b2bMarcaSplashAttr =
    cfg.skin === 'cejatel' ? 'data-cejatel-marca' : 'data-carmelo-marca';
  const b2bLoadLogoClass = cfg.skin === 'cejatel' ? 'load-logo-cejatel' : 'load-logo-arielle';
  const carmeloSplashCss = carmeloMarcaSplash
    ? `
    html[${b2bMarcaSplashAttr}]:not([${b2bMarcaSplashAttr}=""]) body.is-loading .load-overlay {
      background: linear-gradient(165deg, #fcfdfe 0%, #f0f4f7 55%, #e8eef2 100%);
    }
    html[${b2bMarcaSplashAttr}]:not([${b2bMarcaSplashAttr}=""]) .${b2bLoadLogoClass} img {
      max-width: min(240px, 72vw);
      height: auto;
    }
    html[${b2bMarcaSplashAttr}]:not([${b2bMarcaSplashAttr}=""]) #load-squares { display: none !important; }
    html[${b2bMarcaSplashAttr}]:not([${b2bMarcaSplashAttr}=""]) .load-hint {
      color: #52525b;
      font-weight: 500;
      letter-spacing: .02em;
    }`
    : '';
  const savaneSplashCss = savaneMarcaSplash ? buildSavaneSplashCss() : '';
  const savaneHeroBgDataUri = cfg.skin === 'savane' ? loadImageDataUri(savaneGirafaPath()) : '';
  const formatoGuidePath = hubMarcaMeta
    ? MODO === 'cejatel'
      ? cejatelMarcaFormatoGuidePath(hubMarcaMeta)
      : carmeloMarcaFormatoGuidePath(hubMarcaMeta)
    : '';
  const b2bFormatoGuideDataUri =
    cfg.skin === 'formigres'
      ? loadImageDataUri(FORMIGRES_FORMATO_GUIDE_PATH)
      : cfg.skin === 'savane'
        ? loadImageDataUri(SAVANE_FORMATO_GUIDE_PATH)
        : cfg.skin === 'gabriela'
          ? loadImageDataUri(GABRIELLA_FORMATO_GUIDE_PATH)
          : cfg.skin === 'rocha'
            ? loadImageDataUri(rochaFormatoGuidePath())
            : cfg.skin === 'alfagres'
              ? loadImageDataUri(alfagresFormatoGuidePath())
            : formatoGuidePath
              ? loadImageDataUri(formatoGuidePath)
              : '';
  const b2bFormatoGuideHtml = b2bFormatoGuideDataUri ? buildB2bFormatoGuideHtml(b2bFormatoGuideDataUri) : '';
  const b2bFacetRailIcons = b2bFacetFilterLayout ? loadB2bFacetRailIconDataUris() : null;
  const b2bFacetRailIconCss = b2bFacetFilterLayout
    ? buildB2bFacetFilterRailIconCss(b2bFacetRailIcons, {
      activeAccent: cfg.skin === 'rocha' ? '#b83226' : cfg.skin === 'alfagres' ? '#eb3137' : 'var(--accent)',
    })
    : '';
  const savaneFilterRailHtml = b2bFacetFilterLayout
    ? buildSavaneFilterRailHtml(b2bFormatoGuideHtml, {
      regimeInSidebar: b2bFacetLeanChrome,
      tourInSidebar: catalogTourEnabled && b2bFacetFilterLayout,
      discountInSidebar: b2bFacetLeanChrome,
      likesInSidebar: Boolean(cfg.likesInSidebar),
      regimePanelHtml:
        b2bFacetLeanChrome && cfg.catalogLayout !== 'vitrine' ? regimeEditorFieldsHtml : '',
      skin: cfg.skin || '',
      railIcons: b2bFacetRailIcons,
    })
    : '';
  const savaneToolbarFiltersHtml = b2bFacetFilterLayout ? buildSavaneFilterToolbarMobileHtml() : '';
  const savaneFilterSheetHtml = b2bFacetFilterLayout ? buildSavaneFilterSheetHtml(cfg.skin || '') : '';
  const b2bFacetFilterFabHtml = b2bFacetFilterLayout ? buildB2bFacetFilterFabHtml() : '';
  const savaneMobileQtyBarHtml = b2bFacetFilterLayout && !carmeloMarcaLeanChrome
    ? `<div class="savane-mobile-qty-bar toolbar-mobile-only" aria-label="Ações de paletes">
        <button type="button" class="btn btn-primary savane-mobile-fill-qty" id="start-qty-savane-m">Preencher ${escTpl(qtyLabelPl)}</button>
        <button type="button" class="btn savane-mobile-filter-sel" id="filter-qty-savane-m">Só na seleção</button>
      </div>`
    : '';
  const catalogMobileStickyHeadHtml =
    isB2bSkin && b2bFacetFilterLayout && !cfg.marcaSlug
      ? `<div class="catalog-mobile-sticky-head catalog-cards-head" id="catalog-mobile-sticky-head" role="row">
        <div class="catalog-cards-head-thumb" aria-hidden="true"></div>
        <div class="catalog-cards-head-main">
          <span class="catalog-cards-head-modelo">Modelo</span>
          <span class="catalog-cards-head-qty">${escTpl(qtyLabel)}</span>
          <span class="catalog-cards-head-preco">Preço/m²</span>
        </div>
      </div>`
      : '';
  const savaneFilterMeta = b2bFacetFilterLayout
    ? buildSavaneFilterMeta(itens, {
        skin: cfg.skin || 'arielle',
        marcaSlug: cfg.marcaSlug || '',
      })
    : null;
  const b2bViewportClientJs =
    b2bFacetFilterLayout || cfg.catalogLayout === 'vitrine' ? buildB2bCatalogViewportClientJs() : '';
  const savaneFilterClientJs = b2bFacetFilterLayout
    ? buildSavaneFilterClientJs(savaneFilterMeta, savaneFilterGroupCopy(cfg.skin || ''))
  : '';
  const savaneVitrineLayoutCss = cfg.catalogLayout === 'vitrine' ? buildSavaneVitrineCss() : '';
  const savaneVitrineMountHtml = cfg.catalogLayout === 'vitrine' ? buildSavaneVitrineCatalogMountHtml() : '';
  const savaneViewModeIcons =
    cfg.catalogLayout === 'vitrine' ? loadSavaneViewModeIconDataUris() : null;
  const savaneVitrineClientJs =
    cfg.catalogLayout === 'vitrine'
      ? buildSavaneVitrineClientJs({
          formatoFabIconSrc: b2bFacetRailIcons?.formato || '',
          viewModeIcons: savaneViewModeIcons || {},
        })
      : '';
  const savaneCatalogCrossLinkHtml =
    catalogSkinSupportsVitrine(cfg.skin) && cfg.catalogLayout === 'vitrine' && cfg.classicCatalogUrl
      ? '<button type="button" class="savane-vitrine-classic-link" data-savane-view-mode="classic">Modo detalhes</button>'
      : catalogSkinSupportsVitrine(cfg.skin) && cfg.catalogLayout !== 'vitrine' && cfg.vitrineCatalogUrl
        ? '<a class="savane-vitrine-classic-link" href="' +
          escTpl(cfg.vitrineCatalogUrl) +
          '">Modo vitrine</a>'
        : '';
  const b2bFacetLayoutCss = b2bFacetFilterLayout
    ? (cfg.skin === 'savane'
        ? buildSavaneB2bLayoutCss(savaneHeroBgDataUri)
        : cfg.skin === 'cejatel' && cfg.catalogLayout === 'vitrine'
          ? buildB2bSavaneParityLayoutCss('cejatel') + buildCejatelVitrineChromeCss()
        : cfg.skin === 'arielle' && VITRINE_BUILD
          ? buildB2bFacetMastheadCss('arielle')
            + buildCarmeloMarcaFacetCss(cfg.marcaSlug || '', hubMarcaMeta)
            + buildCarmeloFiorVitrineCatalogLayoutCss()
        : cfg.skin === 'rocha'
          ? buildRochaB2bLayoutCss() + buildRochaCatalogLayoutCss()
          : cfg.skin === 'alfagres'
            ? buildAlfagresB2bLayoutCss() + buildAlfagresCatalogLayoutCss()
          : buildB2bFacetMastheadCss(cfg.skin)
            + (cfg.skin === 'cejatel'
              ? buildCejatelMarcaFacetCss(cfg.marcaSlug || '', hubMarcaMeta)
              : buildCarmeloMarcaFacetCss(cfg.marcaSlug || '', hubMarcaMeta)))
      + buildSavaneFilterNavCss()
      + b2bFacetRailIconCss
      + savaneVitrineLayoutCss
    : '';
  const b2bMarcaDataAttr = cfg.skin === 'cejatel'
    ? `data-cejatel-marca="${escTpl(cfg.marcaSlug || '')}"`
    : `data-carmelo-marca="${escTpl(cfg.marcaSlug || '')}"`;

  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="light" data-skin="${escTpl(cfg.skin || 'default')}" data-savane-layout="${escTpl(cfg.catalogLayout === 'vitrine' ? 'vitrine' : 'classic')}" ${b2bMarcaDataAttr} data-savane-splash="${savaneMarcaSplash ? '1' : ''}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escTpl(cfg.title)}</title>
  ${faviconHtml}
  <script>
    (function(){try{var t=localStorage.getItem('${cfg.themeKey}');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){}})();
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${escTpl(cfg.fontsUrl || 'https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700&display=swap')}" rel="stylesheet" />
  <style id="pdf-font-face-embedded">${pdfFontCssSafe}</style>
  <style>
    :root {
      --bg: #121214;
      --bg-elevated: #18181c;
      --surface: #1c1c20;
      --surface-2: #242428;
      --surface-3: #2c2c32;
      --border: #3a3a42;
      --border-subtle: rgba(255,255,255,.06);
      --text: #b4b4bc;
      --text-strong: #ececf0;
      --muted: #787884;
      --accent: #e4e4ea;
      --accent-bright: #f4f4f8;
      --accent-dim: #c8c8d0;
      --accent-deep: #a8a8b2;
      --accent-hover: #ffffff;
      --accent-on: #121214;
      --accent-muted: rgba(228,228,234,.06);
      --accent-soft: rgba(228,228,234,.11);
      --accent-glow: rgba(228,228,234,.14);
      --accent-ring: rgba(228,228,234,.12);
      --accent-border: rgba(228,228,234,.28);
      --warn: #c9956a;
      --radius: 0;
      --shadow: 0 16px 40px rgba(0,0,0,.45);
      --shadow-soft: 0 4px 16px rgba(0,0,0,.28);
      --load-charcoal: #3a3a42;
      --load-charcoal-deep: #2c2c32;
      --load-charcoal-ghost: #6e6e78;
      --pedido-divider: rgba(255,255,255,.12);
      font-family: "Libre Franklin", "Segoe UI", system-ui, -apple-system, sans-serif;
    }
    html[data-theme="light"] {
      --bg: #f2f2f0;
      --bg-elevated: #ffffff;
      --surface: #ffffff;
      --surface-2: #fafafa;
      --surface-3: #f5f5f3;
      --border: #d5d5d5;
      --border-subtle: rgba(0,0,0,.06);
      --text: #5a5a5a;
      --text-strong: #2f2f2f;
      --muted: #767676;
      --accent: #3a3a42;
      --accent-bright: #1f1f24;
      --accent-dim: #787884;
      --accent-deep: #5a5a62;
      --accent-hover: #000000;
      --accent-on: #ffffff;
      --accent-muted: rgba(0,0,0,.04);
      --accent-soft: rgba(0,0,0,.07);
      --accent-glow: rgba(0,0,0,.08);
      --accent-ring: rgba(0,0,0,.06);
      --accent-border: rgba(0,0,0,.14);
      --shadow: 0 16px 40px rgba(0,0,0,.1);
      --shadow-soft: 0 2px 12px rgba(0,0,0,.06);
      --load-charcoal: #2f2f36;
      --load-charcoal-deep: #222228;
      --load-charcoal-ghost: #9a9aa4;
      --pedido-divider: #d5d5d5;
    }
    html[data-theme="light"] .load-overlay { background: rgba(242,242,240,.97); }
    ${isB2bSkin ? buildBrandSkinCss(cfg.skin) : ''}
    ${cfg.brandAccentCss ? `\n/* brand-accent */\n${cfg.brandAccentCss}` : ''}
    ${carmeloSplashCss ? `\n/* carmelo-marca-splash */\n${carmeloSplashCss}` : ''}
    ${savaneSplashCss ? `\n/* savane-splash */\n${savaneSplashCss}` : ''}
    ${b2bFacetLayoutCss ? `\n/* b2b-facet-layout */\n${b2bFacetLayoutCss}` : ''}
    ${isB2bSkin ? `\n/* b2b-dark */\n${buildB2bCatalogDarkCss()}` : ''}
    ${isPagleveSkin ? PAGLEVE_SKIN_CSS : ''}
    ${catalogTourEnabled ? buildCatalogTourCss(cfg.skin, catalogTourHelpFab) : ''}
    /* thumb-window (catálogo + carrinho) */
    ${buildCatalogoThumbWindowCss()}
    .load-logo-ant {
      position: relative;
      width: min(200px, 58vw);
      margin: 0 auto;
      aspect-ratio: 306 / 184;
    }
    .load-pct {
      position: absolute;
      left: 50%;
      top: 54%;
      transform: translate(-50%, -50%);
      font-size: .92rem;
      font-weight: 700;
      letter-spacing: .02em;
      color: var(--text-strong);
      text-shadow: 0 0 10px var(--bg), 0 0 4px var(--bg);
      font-variant-numeric: tabular-nums;
      pointer-events: none;
    }
    .load-logo-ant img {
      display: block;
      width: 100%;
      height: auto;
    }
    .load-ant-ghost {
      opacity: .32;
      filter: grayscale(1) brightness(1.35) contrast(.95);
    }
    .load-ant-fill-wrap {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      overflow: hidden;
      height: 0;
      transition: height .28s ease;
    }
    .load-ant-fill-wrap img {
      position: absolute;
      left: 0;
      bottom: 0;
      width: 100%;
      height: auto;
      filter: grayscale(1) brightness(0.46) contrast(1.14);
    }
    .load-squares {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 5px;
      max-width: 240px;
      margin: 16px auto 0;
    }
    .load-square {
      width: 10px;
      height: 10px;
      border: 1px solid var(--border);
      background: var(--surface-3);
      opacity: .45;
      transition: background .2s ease, border-color .2s ease, opacity .2s ease;
    }
    .load-square.filled {
      background: var(--load-charcoal);
      border-color: var(--load-charcoal-deep);
      opacity: 1;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }
    body.is-loading { overflow: hidden; }
    body.is-loading .app-shell {
      visibility: hidden;
      pointer-events: none;
      position: absolute;
      width: 0;
      height: 0;
      overflow: hidden;
    }
    .load-overlay {
      position: fixed;
      inset: 0;
      z-index: 200;
      background: rgba(18,18,20,.96);
      display: grid;
      place-items: center;
      transition: opacity .45s ease, visibility .45s ease;
    }
    body:not(.is-loading) .load-overlay {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }
    .load-panel { text-align: center; padding: 24px; max-width: 300px; }
    .load-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .load-hint {
      margin: 14px 0 0;
      font-size: .78rem;
      color: var(--load-charcoal-muted);
      line-height: 1.35;
      min-height: 1.35em;
    }
    .site-bar {
      background: var(--surface-2);
      border-bottom: 1px solid var(--border);
      border-left: 3px solid var(--accent-dim);
    }
    .site-bar-inner {
      max-width: 1480px;
      margin: 0 auto;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .site-bar-spacer { flex: 1 1 12px; min-width: 8px; }
    .site-hub-link {
      font-size: .78rem;
      font-weight: 600;
      color: var(--accent-bright);
      text-decoration: none;
      white-space: nowrap;
    }
    .site-hub-link:hover { text-decoration: underline; }
    .site-desconto {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: .78rem;
      color: var(--muted);
    }
    .site-desconto label {
      letter-spacing: .06em;
      text-transform: uppercase;
      font-weight: 600;
      white-space: nowrap;
    }
    .desconto-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .desconto-row .pct-suffix { color: var(--muted); font-size: .85rem; }
    #desconto-pct {
      width: 64px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-strong);
      padding: 7px 6px;
      font-size: .88rem;
      text-align: center;
    }
    #desconto-pct:focus {
      border-color: var(--accent-dim);
      outline: none;
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    .site-stat {
      font-size: .78rem;
      color: var(--muted);
      white-space: nowrap;
    }
    .site-stat strong { color: var(--accent); font-weight: 600; }
    .site-brand {
      font-size: .92rem;
      font-weight: 600;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    .site-divider {
      width: 1px;
      height: 16px;
      background: var(--border);
    }
    .site-sub {
      font-size: .72rem;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .wrap { max-width: 1480px; margin: 0 auto; padding: 16px 16px 32px; }
    .page-head {
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }
    .page-head h1 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 600;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    .page-head p {
      margin: 4px 0 0;
      color: var(--muted);
      font-size: .82rem;
    }
    .stat {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 6px 13px;
      font-size: .82rem;
      color: var(--muted);
    }
    .stat strong { color: var(--accent); font-weight: 600; }
    .toolbar {
      display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap;
      position: sticky;
      top: 0;
      z-index: 70;
      background: var(--surface);
      padding-top: 8px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 4px 16px rgba(0,0,0,.04);
    }
    html[data-skin="formigres"] .toolbar {
      background: rgba(255,255,255,.94);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
    }
    html[data-theme="dark"][data-skin="formigres"] .toolbar {
      background: rgba(28,28,32,.94);
    }
    .toolbar-main { display: flex; gap: 10px; flex: 1 1 100%; }
    .toolbar-extra {
      display: flex; gap: 8px; flex-wrap: wrap; width: 100%;
    }
    .toolbar-extra[hidden] { display: none !important; }
    .btn-icon { min-width: 44px; padding: 10px; font-size: 1.1rem; line-height: 1; }
    .btn-clear-qty {
      flex-shrink: 0;
      width: 44px;
      height: 44px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--muted);
    }
    .btn-clear-qty:hover {
      color: var(--accent);
      border-color: var(--accent-border);
      background: var(--accent-muted);
    }
    .btn-clear-qty svg { width: 20px; height: 20px; }
    .catalog-items { display: block; }
    .catalog-cards-wrap { display: none; }
    .catalog-mobile-sticky-head { display: none; }
    @media ${B2B_MQ_MOBILE_LIKE} {
      html[data-skin="formigres"] .catalog-table-wrap,
      html[data-skin="arielle"] .catalog-table-wrap,
      html[data-skin="cejatel"] .catalog-table-wrap { display: none !important; }
      html[data-skin="pagleve"] .catalog-table-wrap { display: none !important; }
      html[data-skin="formigres"] .catalog-cards-wrap,
      html[data-skin="arielle"] .catalog-cards-wrap,
      html[data-skin="pagleve"] .catalog-cards-wrap,
      html[data-skin="cejatel"] .catalog-cards-wrap {
        display: block;
        padding: 0 0 10px;
        overflow-x: hidden;
        max-width: 100%;
      }
      html[data-carmelo-marca]:not([data-carmelo-marca=""]) .catalog-table-wrap,
      html[data-cejatel-marca]:not([data-cejatel-marca=""]) .catalog-table-wrap { display: none !important; }
      html[data-carmelo-marca]:not([data-carmelo-marca=""]) .catalog-cards-wrap,
      html[data-cejatel-marca]:not([data-cejatel-marca=""]) .catalog-cards-wrap { display: block !important; }
    }
    html[data-skin="formigres"] .catalog-card.pedido-card {
      border-bottom: 1px solid var(--border-subtle);
      max-width: 100%;
      overflow: hidden;
      box-sizing: border-box;
    }
    html[data-skin="formigres"] .catalog-card.pedido-card:last-child { border-bottom: 0; }
    html[data-skin="formigres"] .catalog-card-thumb-btn {
      flex-shrink: 0;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
      line-height: 0;
      display: block;
    }
    html[data-skin="formigres"] .catalog-card-thumb-btn .pedido-card-thumb {
      display: block;
    }
    html[data-skin="formigres"] .catalog-card-qty-edit {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      min-width: 52px;
    }
    html[data-skin="formigres"] .catalog-card-qty-label {
      font-size: .58rem;
      font-weight: 600;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: var(--muted);
      line-height: 1;
    }
    html[data-skin="formigres"] .catalog-card-qty-edit .qty-input {
      width: 52px;
      min-width: 0;
      min-height: 36px;
      text-align: center;
      font-size: .92rem;
      font-weight: 700;
      padding: 4px 2px;
    }
    html[data-skin="formigres"] .catalog-card .pedido-card-qty-sub {
      font-size: .58rem;
      line-height: 1.25;
      color: var(--muted);
      font-weight: 500;
    }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-preco {
      justify-self: end;
      align-self: start;
      text-align: right;
      min-width: 0;
      padding: 0 2px;
    }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-preco-val {
      display: block;
      font-size: .78rem;
      font-weight: 700;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
      color: var(--text-strong);
    }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-preco-val .preco-orig {
      display: block;
      font-size: .58rem;
      font-weight: 500;
      color: var(--muted);
      text-decoration: line-through;
    }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-preco-val .preco-desc {
      display: block;
      font-size: .78rem;
      font-weight: 700;
    }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-spec { display: none !important; }
    html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-meta {
      font-size: .68rem;
      line-height: 1.3;
    }
    html[data-skin="formigres"] .model-gemeas-detail-card {
      padding: 0 8px 10px;
      background: var(--surface-2);
      border-bottom: 1px solid var(--border-subtle);
    }
    html[data-skin="formigres"] .model-gemeas-detail-card.hidden { display: none !important; }
    .search {
      flex: 1 1 220px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-strong);
      padding: 11px 14px;
      font-size: .95rem;
      outline: none;
      transition: border-color .25s ease, box-shadow .25s ease;
    }
    .search:focus { border-color: var(--accent-bright); box-shadow: 0 0 0 3px var(--accent-ring); }
    .btn {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: var(--radius);
      padding: 10px 14px;
      cursor: pointer;
      font-size: .85rem;
      letter-spacing: .02em;
      transition: border-color .25s ease, color .25s ease, background .25s ease;
    }
    .btn:hover { border-color: var(--accent-bright); color: var(--accent); background: var(--accent-muted); }
    .select-group {
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: var(--radius);
      padding: 10px 14px;
      font-size: .85rem;
      cursor: pointer;
    }
    .select-group:focus { border-color: var(--accent-dim); outline: none; }
    .catalogo { display: grid; gap: 12px; }
    details.acc {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      box-shadow: var(--shadow-soft);
    }
    details.acc > summary {
      list-style: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 12px;
      padding: 14px 16px 14px calc(14px + var(--depth, 0) * 18px);
      user-select: none;
      transition: background .15s ease;
    }
    details.acc > summary .acc-title { flex: 1; text-align: left; }
    details.acc > summary .acc-count { margin-left: auto; }
    details.acc > summary::-webkit-details-marker { display: none; }
    details.acc > summary::before {
      content: "▸";
      color: var(--accent);
      margin-right: 8px;
      transition: transform .15s ease;
      flex-shrink: 0;
    }
    details.acc[open] > summary::before { transform: rotate(90deg); color: var(--accent); }
    details.acc > summary:hover { background: var(--accent-muted); }
    .acc-title { font-weight: 600; font-size: .95rem; letter-spacing: .04em; text-transform: uppercase; color: var(--text-strong); }
    .acc-count {
      font-size: .74rem;
      color: var(--muted);
      background: var(--surface-3);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 4px 10px;
      white-space: nowrap;
    }
    .acc-inner { padding: 0 10px 12px calc(10px + var(--depth, 0) * 18px); display: grid; gap: 8px; }
    .acc-linha { --depth: 0; }
    .acc-grupo { --depth: 1; background: var(--surface-2); }
    .acc-formato { --depth: 2; background: var(--surface-3); }
    .linha-bold { color: var(--text-strong); }
    .linha-retificada { color: var(--accent-bright); letter-spacing: .06em; text-transform: uppercase; }
    .linha-polida { color: var(--accent); }
    .table-wrap {
      padding: 0 8px 10px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }
    .model-table {
      width: 100%;
      border-collapse: collapse;
      font-size: .84rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }
    .model-table thead th {
      text-align: left;
      padding: 10px 12px;
      background: var(--surface-2);
      color: var(--muted);
      font-size: .68rem;
      text-transform: uppercase;
      letter-spacing: .1em;
      border-bottom: 1px solid var(--accent-border);
      white-space: nowrap;
    }
    .model-table tbody tr {
      border-bottom: 1px solid var(--border);
    }
    .model-table tbody tr:last-child { border-bottom: 0; }
    .model-table tbody tr:hover { background: var(--accent-muted); }
    .model-table td {
      padding: 8px 10px;
      vertical-align: middle;
    }
    .col-foto { width: 58px; }
    .col-modelo { min-width: 140px; }
    .col-pack { min-width: 120px; max-width: 180px; color: var(--muted); font-size: .72rem; line-height: 1.35; white-space: nowrap; }
    .col-marca, .col-grupo { min-width: 72px; max-width: 140px; font-size: .74rem; color: var(--muted); }
    .col-acab { white-space: nowrap; font-size: .78rem; }
    .col-preco { white-space: nowrap; text-align: right; }
    .col-cod { white-space: nowrap; color: var(--muted); font-size: .78rem; text-align: right; }
    .col-qty { width: 72px; text-align: center; }
    .qty-input {
      width: 56px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--text-strong);
      padding: 6px 4px;
      font-size: .85rem;
      text-align: center;
    }
    .qty-input:focus {
      border-color: var(--accent-bright);
      outline: none;
      box-shadow: 0 0 0 3px var(--accent-ring);
    }
    @media (max-width: 720px) {
      .qty-input { width: 52px; min-height: 40px; font-size: .95rem; }
    }
    .model-meta-mobile { display: none; }
    .model-row { cursor: pointer; transition: background .2s ease; }
    .model-row.qty-focus-row {
      background: var(--accent-soft);
      box-shadow: inset 3px 0 0 var(--accent);
    }
    .model-row.qty-focus-row .qty-input {
      border-color: var(--accent);
      background: var(--surface-2);
    }
    .model-row.has-mark,
    .model-row.has-selection,
    .model-row.has-qty {
      background: var(--accent-muted);
    }
    body.has-selection .model-row:not(.has-qty):not(.has-mark) {
      opacity: .78;
    }
    body.has-selection .model-row:not(.has-qty):not(.has-mark):hover {
      opacity: .95;
    }
    .fab-stack {
      position: fixed;
      right: 14px;
      bottom: calc(14px + env(safe-area-inset-bottom));
      z-index: 40;
      display: flex;
      flex-direction: column;
      gap: 8px;
      align-items: center;
    }
    .fab {
      width: 48px;
      height: 48px;
      border-radius: var(--radius);
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--accent-bright);
      box-shadow: var(--shadow);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      transition: transform .2s ease, box-shadow .2s ease, background .2s ease, color .2s ease, opacity .2s ease;
    }
    .fab:hover {
      transform: scale(1.04);
      border-color: var(--accent-border);
      background: var(--accent-muted);
    }
    .fab svg { width: 22px; height: 22px; stroke-width: 2; }
    .cart-fab {
      border-color: var(--accent-border);
      color: var(--accent-bright);
      position: relative;
    }
    .cart-fab:hover {
      background: var(--accent-dim);
      color: var(--accent-on);
      box-shadow: 0 8px 24px var(--accent-glow);
    }
    .cart-fab svg { width: 24px; height: 24px; stroke-width: 2.2; }
    .cart-fab-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: var(--radius);
      background: var(--accent-bright);
      color: var(--accent-on);
      font-size: .72rem;
      font-weight: 700;
      display: grid;
      place-items: center;
      border: 2px solid var(--surface);
      box-shadow: var(--shadow-soft);
    }
    .cart-fab-badge:empty,
    .cart-fab-badge[data-count="0"] { display: none; }
    .pedido-overlay {
      position: fixed;
      inset: 0;
      z-index: 100;
      background: rgba(8,7,10,.78);
      display: none;
      align-items: flex-end;
      justify-content: center;
      padding: 0;
    }
    .pedido-overlay.open { display: flex; }
    .pedido-panel {
      display: none;
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 1px solid var(--accent-border);
      border-radius: var(--radius) var(--radius) 0 0;
      padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
      width: 100%;
      max-width: 1480px;
      max-height: 88vh;
      overflow-y: auto;
      box-shadow: var(--shadow);
    }
    .pedido-overlay.open .pedido-panel { display: block; }
    .pedido-panel::before {
      content: "";
      display: block;
      width: 40px; height: 4px;
      background: var(--border);
      border-radius: var(--radius);
      margin: 0 auto 12px;
    }
    .pedido-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    .pedido-head h2 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 600;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    .pedido-close {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: var(--radius);
      width: 36px; height: 36px;
      cursor: pointer;
      font-size: 1.2rem;
      flex-shrink: 0;
      transition: border-color .25s ease, color .25s ease;
    }
    .pedido-close:hover { border-color: var(--accent-bright); color: var(--accent); }
    .pedido-actions {
      display: flex;
      gap: 10px;
      margin-top: 14px;
      flex-wrap: wrap;
      flex-direction: column;
      align-items: stretch;
    }
    .pedido-actions-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      width: 100%;
    }
    .pedido-actions .btn { flex: 1; min-width: 120px; border-radius: var(--radius); padding: 12px; }
    .pedido-pdf-layout { width: 100%; }
    .pedido-pdf-layout-label {
      margin: 0 0 6px;
      font-size: .78rem;
      font-weight: 600;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: .04em;
    }
    .pedido-pdf-layout-opts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      width: 100%;
    }
    .pedido-pdf-layout-opt {
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      padding: 10px 8px;
      font-size: .82rem;
      font-weight: 500;
      border-radius: var(--radius);
      cursor: pointer;
      line-height: 1.25;
    }
    .pedido-pdf-layout-opt:hover { border-color: var(--accent-border); }
    .pedido-pdf-layout-opt[aria-pressed="true"] {
      border-color: var(--accent-border);
      background: var(--accent-muted);
      color: var(--text-strong);
      font-weight: 700;
      box-shadow: inset 0 0 0 1px var(--accent-ring);
    }
    .pedido-empty {
      text-align: center;
      color: var(--muted);
      padding: 28px 12px;
      font-size: .9rem;
    }
    .pedido-resumo {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px 14px;
      margin-bottom: 14px;
    }
    .pedido-resumo .stat {
      min-width: 0;
      padding: 0;
      background: none;
      border: none;
      border-radius: 0;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.25;
    }
    .pedido-resumo .stat strong {
      display: block;
      font-size: .95rem;
      color: var(--text-strong);
      font-weight: 600;
      margin-bottom: 1px;
    }
    .pedido-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .pedido-overlay--rich-cards .pedido-table-wrap { display: none !important; }
    .pedido-overlay--rich-cards .pedido-cards-wrap {
      display: block !important;
      overflow-x: hidden;
      max-width: 100%;
    }
    .pedido-overlay--rich-cards .catalog-card-carmelo .catalog-card-thumb-btn {
      border: none;
      box-shadow: none;
    }
    .pedido-overlay--rich-cards .catalog-card-carmelo .pedido-card-thumb.pedido-card-thumb-shadow {
      filter: none;
    }
    .pedido-overlay--rich-cards .catalog-card-carmelo .pedido-card-spec-v.catalog-card-spec-sub {
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    .pedido-table,
    html[data-skin="formigres"] .catalog-pedido-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      font-size: .84rem;
    }
    html[data-skin="formigres"] .catalog-pedido-table {
      background: var(--surface);
      border: 0;
      border-radius: 0;
      overflow: visible;
    }
    .pedido-table th,
    .pedido-table td,
    html[data-skin="formigres"] .catalog-pedido-table th,
    html[data-skin="formigres"] .catalog-pedido-table td {
      padding: 10px 8px;
      border-bottom: 1px solid var(--border);
      vertical-align: middle;
    }
    html[data-skin="formigres"] .catalog-pedido-table tbody tr:hover {
      background: var(--accent-muted);
    }
    .pedido-table thead th,
    html[data-skin="formigres"] .catalog-pedido-table thead th {
      position: sticky;
      top: 0;
      z-index: 1;
      background: var(--surface);
      padding-top: 8px;
      padding-bottom: 8px;
      text-align: left;
      color: var(--muted);
      font-size: .68rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: .04em;
      border-bottom: 1px solid var(--border-subtle);
      white-space: nowrap;
    }
    .pedido-table col.col-foto,
    html[data-skin="formigres"] .catalog-pedido-table col.col-foto { width: 52px; }
    .pedido-table col.col-modelo,
    html[data-skin="formigres"] .catalog-pedido-table col.col-modelo { width: 28%; }
    .pedido-table col.col-qty,
    html[data-skin="formigres"] .catalog-pedido-table col.col-qty { width: 68px; }
    .pedido-table col.col-m2,
    .pedido-table col.col-m2u,
    html[data-skin="formigres"] .catalog-pedido-table col.col-m2,
    html[data-skin="formigres"] .catalog-pedido-table col.col-m2u { width: 82px; }
    .pedido-table col.col-cx,
    html[data-skin="formigres"] .catalog-pedido-table col.col-cx { width: 68px; }
    .pedido-table col.col-peso,
    html[data-skin="formigres"] .catalog-pedido-table col.col-peso { width: 92px; }
    .pedido-table col.col-emb,
    html[data-skin="formigres"] .catalog-pedido-table col.col-emb { width: 128px; }
    .pedido-table col.col-preco,
    html[data-skin="formigres"] .catalog-pedido-table col.col-preco { width: 84px; }
    .pedido-table col.col-sub,
    html[data-skin="formigres"] .catalog-pedido-table col.col-sub { width: 98px; }
    html[data-skin="formigres"] .pedido-table,
    html[data-skin="formigres"] .catalog-pedido-table { min-width: 860px; }
    html[data-skin="formigres"] .pedido-meta-resist {
      font-weight: 700;
      letter-spacing: .1em;
      color: var(--text-strong);
    }
    html[data-skin="arielle"] .pedido-meta-textura,
    html[data-skin="savane"] .pedido-meta-textura,
    html[data-skin="formigres"] .pedido-meta-textura {
      display: inline-block;
      font-weight: 700;
      font-size: .68rem;
      letter-spacing: .04em;
      color: var(--accent);
      background: rgba(var(--accent-rgb), .1);
      border: 1px solid rgba(var(--accent-rgb), .22);
      border-radius: 999px;
      padding: 1px 7px;
      vertical-align: middle;
      margin-left: 2px;
    }
    html[data-skin="arielle"] .pedido-meta-linha-text,
    html[data-skin="savane"] .pedido-meta-linha-text,
    html[data-skin="formigres"] .pedido-meta-linha-text {
      font-weight: 800;
      font-size: .68rem;
      letter-spacing: .1em;
      color: var(--text-strong);
    }
    html[data-skin="arielle"] .pedido-meta-uso-sq,
    html[data-skin="savane"] .pedido-meta-uso-sq,
    html[data-skin="rocha"] .pedido-meta-uso-sq,
    html[data-skin="formigres"] .pedido-meta-uso-sq {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      min-width: 30px;
      height: 30px;
      padding: 0 4px;
      background: var(--accent);
      color: #fff;
      font-family: "Montserrat", sans-serif;
      font-weight: 700;
      font-size: .62rem;
      letter-spacing: .02em;
      line-height: 1;
      border-radius: 2px;
      vertical-align: middle;
    }
    html[data-skin="arielle"] .pedido-meta-formato,
    html[data-skin="savane"] .pedido-meta-formato,
    html[data-skin="formigres"] .pedido-meta-formato {
      display: inline-block;
      font-weight: 700;
      font-size: .68rem;
      letter-spacing: .02em;
      color: var(--text-strong);
      vertical-align: middle;
    }
    html[data-skin="arielle"] .catalog-card-text-col,
    html[data-skin="savane"] .catalog-card-text-col,
    html[data-skin="formigres"] .catalog-card-text-col {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      min-width: 0;
      width: 100%;
      text-align: left;
    }
    html[data-skin="arielle"] .catalog-card-spec-block,
    html[data-skin="savane"] .catalog-card-spec-block,
    html[data-skin="formigres"] .catalog-card-spec-block {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      margin: 6px 0 0;
    }
    html[data-skin="arielle"] .catalog-card-meta-block,
    html[data-skin="savane"] .catalog-card-meta-block,
    html[data-skin="cejatel"] .catalog-card-meta-block,
    html[data-skin="formigres"] .catalog-card-meta-block {
      width: 100%;
      margin-top: 8px;
      padding-top: 10px;
      border-top: 1px solid var(--border-subtle);
    }
    html[data-skin="arielle"] .catalog-card-carmelo .pedido-card-meta,
    html[data-skin="savane"] .catalog-card-carmelo .pedido-card-meta,
    html[data-skin="cejatel"] .catalog-card-carmelo .pedido-card-meta,
    html[data-skin="formigres"] .catalog-card-carmelo .pedido-card-meta {
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
    }
    html[data-skin="arielle"] .catalog-card-badge-row,
    html[data-skin="savane"] .catalog-card-badge-row,
    html[data-skin="cejatel"] .catalog-card-badge-row,
    html[data-skin="rocha"] .catalog-card-badge-row,
    html[data-skin="formigres"] .catalog-card-badge-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      align-content: flex-start;
      justify-content: flex-start;
      gap: 6px 8px;
      width: 100%;
      margin: 0;
    }
    html[data-skin="arielle"] .catalog-title-versalete,
    html[data-skin="savane"] .catalog-title-versalete,
    html[data-skin="cejatel"] .catalog-title-versalete,
    html[data-skin="formigres"] .catalog-title-versalete,
    html[data-skin="arielle"] .catalog-card-carmelo .pedido-card-title,
    html[data-skin="savane"] .catalog-card-carmelo .pedido-card-title,
    html[data-skin="cejatel"] .catalog-card-carmelo .pedido-card-title,
    html[data-skin="formigres"] .catalog-card-carmelo .pedido-card-title,
    html[data-skin="arielle"] .pedido-row-title,
    html[data-skin="savane"] .pedido-row-title,
    html[data-skin="cejatel"] .pedido-row-title,
    html[data-skin="formigres"] .pedido-row-title {
      font-variant: small-caps;
      text-transform: lowercase;
      letter-spacing: .07em;
    }
    html[data-skin="arielle"] .catalog-card-badge-row .pedido-meta-textura,
    html[data-skin="savane"] .catalog-card-badge-row .pedido-meta-textura,
    html[data-skin="cejatel"] .catalog-card-badge-row .pedido-meta-textura,
    html[data-skin="formigres"] .catalog-card-badge-row .pedido-meta-textura {
      margin-left: 0;
    }
    .pedido-col-foto { width: 52px; padding-left: 0; padding-right: 6px; }
    .pedido-col-modelo { min-width: 0; }
    .pedido-row-title {
      display: block;
      font-weight: 600;
      line-height: 1.25;
      color: var(--text-strong);
    }
    .pedido-row-meta {
      margin-top: 2px;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.3;
    }
    html[data-skin="formigres"] .pedido-row-gemeas {
      margin-top: 3px;
      font-size: .68rem;
      color: var(--muted);
      line-height: 1.4;
    }
    html[data-skin="formigres"] .pedido-card-desc .pedido-row-gemeas { margin-top: 2px; font-size: .62rem; }
    .pedido-col-emb {
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.35;
    }
    .pedido-col-num,
    .pedido-table th.pedido-col-num,
    .pedido-table .col-subtotal,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-num,
    html[data-skin="formigres"] .catalog-pedido-table th.pedido-col-num,
    html[data-skin="formigres"] .catalog-pedido-table .col-subtotal {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .pedido-col-qty,
    .pedido-table th.pedido-col-qty,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-qty,
    html[data-skin="formigres"] .catalog-pedido-table th.pedido-col-qty {
      text-align: center;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }
    .pedido-table tbody .pedido-col-qty,
    html[data-skin="formigres"] .catalog-pedido-table tbody .pedido-col-qty { font-weight: 700; color: var(--text-strong); }
    html[data-skin="formigres"] .catalog-pedido-table tbody .pedido-col-qty.col-qty { font-weight: 400; }
    .pedido-table .col-subtotal,
    html[data-skin="formigres"] .catalog-pedido-table .col-subtotal {
      font-weight: 700;
      color: var(--accent-bright);
      white-space: nowrap;
    }
    html[data-skin="formigres"] .catalog-pedido-table .model-col-m2,
    html[data-skin="formigres"] .catalog-pedido-table .model-col-cx,
    html[data-skin="formigres"] .catalog-pedido-table .model-col-peso,
    html[data-skin="formigres"] .catalog-pedido-table .model-col-sub {
      color: var(--text-strong);
    }
    html[data-skin="formigres"] .catalog-pedido-table .model-col-sub:empty {
      color: transparent;
    }
    .pedido-table .pedido-col-peso,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-peso { font-weight: 500; white-space: nowrap; color: var(--text-strong); }
    .pedido-table .pedido-col-preco,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-preco { font-size: .8rem; }
    .pedido-table .pedido-col-foto img,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-foto img,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-foto .thumb-btn,
    html[data-skin="formigres"] .catalog-pedido-table .pedido-col-foto .thumb-empty { display: block; border-radius: 6px; }
    .pedido-row-hint { color: var(--muted); font-size: .68rem; }
    .pedido-cards-wrap { display: none; }
    .pedido-cards { display: flex; flex-direction: column; }
    .pedido-card {
      padding: 14px 0;
      border-bottom: 1px solid var(--pedido-divider);
    }
    .pedido-card:last-child { border-bottom: 0; }
    .pedido-card-titlebar { min-width: 0; }
    .pedido-card-title {
      font-size: .82rem;
      font-weight: 700;
      line-height: 1.15;
      color: var(--text-strong);
    }
    .pedido-card-meta {
      margin-top: 2px;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.3;
    }
    .pedido-card-layout {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0;
    }
    .pedido-card-head {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: 10px;
      align-items: start;
    }
    .pedido-card-head-main {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      column-gap: 8px;
      align-items: start;
      min-width: 0;
    }
    .pedido-card-desc { min-width: 0; }
    .pedido-card-hero {
      font-size: .82rem;
      font-weight: 700;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
      color: var(--text-strong);
    }
    .pedido-card-thumb-wrap {
      width: 52px;
      height: 52px;
      border-radius: 8px;
      flex-shrink: 0;
      background: var(--surface-2);
    }
    .pedido-card-thumb {
      border-radius: 8px;
      background: transparent;
    }
    .pedido-card-thumb-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--muted);
      font-size: .78rem;
    }
    .pedido-card-qty {
      justify-self: center;
      align-self: start;
      min-width: 0;
      text-align: center;
      padding: 0 2px;
    }
    .pedido-card-qty-main {
      display: block;
      font-size: inherit;
      font-weight: inherit;
      color: inherit;
      line-height: inherit;
    }
    .pedido-card-qty-main span {
      font-size: inherit;
      font-weight: inherit;
      color: inherit;
    }
    .pedido-card-qty-sub {
      display: block;
      margin-top: 3px;
      font-size: .78rem;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }
    .pedido-card-total {
      justify-self: end;
      align-self: start;
      text-align: right;
      min-width: 0;
      width: 100%;
    }
    .pedido-card-total-label {
      display: block;
      font-size: .58rem;
      text-transform: uppercase;
      letter-spacing: .05em;
      color: var(--muted);
      margin-top: 3px;
      line-height: 1.2;
    }
    .pedido-card-total .pedido-card-hero {
      display: block;
      white-space: nowrap;
      color: var(--accent-bright);
    }
    .pedido-card-spec {
      width: 100%;
      box-sizing: border-box;
      border-collapse: collapse;
      margin-top: 0;
      padding-top: 12px;
      border-top: 1px solid var(--border-subtle);
      table-layout: fixed;
    }
    .pedido-card-spec td {
      padding: 8px 6px;
      vertical-align: top;
      text-align: left;
      border: 0;
    }
    .pedido-card-spec td:first-child { padding-left: 0; }
    .pedido-card-spec td:last-child { padding-right: 0; }
    .pedido-card-spec td + td {
      border-left: 1px solid var(--border-subtle);
    }
    .pedido-card-spec-l {
      display: block;
      font-size: .62rem;
      font-weight: 500;
      color: var(--muted);
      margin-bottom: 3px;
      line-height: 1.25;
    }
    .pedido-card-spec-v {
      display: block;
      font-size: .62rem;
      font-weight: 500;
      color: var(--text-strong);
      font-variant-numeric: tabular-nums;
      line-height: 1.25;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid var(--border-subtle);
    }
    .pedido-card-spec-v.pedido-card-spec-preco .preco-orig {
      display: block;
      font-size: .58rem;
      font-weight: 400;
      text-decoration: line-through;
      color: var(--muted);
      line-height: 1.2;
    }
    .pedido-card-spec-v.pedido-card-spec-preco .preco-desc { font-weight: 500; font-size: .62rem; }
    .pedido-card-spec-v.pedido-card-spec-preco:not(.has-desc) { font-size: .62rem; font-weight: 500; }
    .pedido-card-spec-v.pedido-card-spec-palete {
      font-size: .62rem;
      font-weight: 500;
      color: var(--text-strong);
      line-height: 1.25;
    }
    .pedido-total {
      margin-top: 12px; padding-top: 12px; border-top: 0.5px solid color-mix(in srgb, var(--accent-border) 55%, transparent);
      display: flex; justify-content: flex-end; gap: 24px; font-size: 1rem;
    }
    .pedido-total strong { color: var(--accent-bright); font-size: 1.15rem; font-weight: 600; }
    .pedido-peso-note {
      margin: 4px 0 0;
      font-size: .82rem;
      color: var(--muted);
      text-align: right;
    }
    .pedido-peso-note strong {
      color: var(--text-strong);
      font-weight: 600;
    }
    .btn-primary {
      background: var(--accent-dim);
      border-color: var(--accent-border);
      color: var(--accent-on);
      font-weight: 600;
      letter-spacing: .03em;
      text-transform: uppercase;
    }
    .btn-primary:hover {
      background: var(--accent-bright);
      color: var(--accent-on);
      border-color: var(--accent-bright);
    }
    .btn.active { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
    #pedido-print { display: none; }
    #pedido-pdf-render-host {
      position: fixed;
      left: -12000px;
      top: 0;
      z-index: -1;
      pointer-events: none;
      overflow: visible;
      visibility: hidden;
    }
    .pedido-pdf-sheet {
      position: fixed;
      inset: 0;
      z-index: 110;
      display: none;
      align-items: flex-end;
      justify-content: center;
      background: rgba(8,7,10,.72);
      padding: 0;
    }
    .pedido-pdf-sheet.open { display: flex; }
    .pedido-pdf-sheet-panel {
      width: 100%;
      max-width: 420px;
      background: var(--surface);
      border-top: 1px solid var(--accent-border);
      border-radius: var(--radius) var(--radius) 0 0;
      padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
      box-shadow: var(--shadow);
    }
    .pedido-pdf-sheet-panel::before {
      content: "";
      display: block;
      width: 40px; height: 4px;
      background: var(--border);
      border-radius: var(--radius);
      margin: 0 auto 14px;
      opacity: .55;
    }
    .pedido-pdf-sheet-panel h3 {
      margin: 0 0 6px;
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-strong);
    }
    .pedido-pdf-sheet-panel p {
      margin: 0 0 14px;
      font-size: .82rem;
      color: var(--muted);
      line-height: 1.4;
    }
    .pedido-pdf-sheet-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pedido-pdf-sheet-actions .btn { width: 100%; padding: 12px; border-radius: var(--radius); }
    @media print {
      body > :not(#pedido-print) { display: none !important; }
      #pedido-print {
        display: block !important;
        width: 100%;
        padding: 0;
      }
    }
    .thumb-btn {
      display: block;
      width: 48px;
      height: 48px;
      padding: 0;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface-2);
      cursor: zoom-in;
      overflow: hidden;
      transition: border-color .25s ease, box-shadow .25s ease;
    }
    .thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: center center;
    }
    .thumb-btn:hover { border-color: var(--accent-dim); box-shadow: 0 0 0 2px var(--accent-ring); }
    .thumb-btn.has-gallery { position: relative; }
    .thumb-more {
      position: absolute; right: 2px; bottom: 2px;
      font-size: 10px; line-height: 1;
      background: rgba(0,0,0,.65); color: var(--accent);
      border-radius: var(--radius); padding: 2px 3px;
      pointer-events: none;
    }
    .thumb-empty {
      display: inline-grid;
      place-items: center;
      width: 48px;
      height: 48px;
      color: var(--muted);
      font-size: .75rem;
    }
    .badge {
      display: inline-block;
      font-size: .68rem;
      text-transform: uppercase;
      letter-spacing: .05em;
      border-radius: var(--radius);
      padding: 3px 8px;
      width: fit-content;
    }
    .badge.warn { background: rgba(201,149,106,.12); color: var(--warn); border: 1px solid rgba(201,149,106,.3); }
    .hidden { display: none !important; }
    .lightbox {
      position: fixed; inset: 0; z-index: 110;
      background: rgba(8,7,10,.88);
      display: none; align-items: center; justify-content: center;
      padding: 20px;
    }
    .lightbox.open { display: flex; }
    .lightbox-panel {
      max-width: min(920px, 100%);
      width: 100%;
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 1px solid var(--accent-border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    .lightbox-head {
      display: flex; justify-content: space-between; align-items: flex-start;
      gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--border);
    }
    .lightbox-head h3 { margin: 0; font-size: .95rem; }
    .lightbox-meta { margin: 4px 0 0; font-size: .78rem; color: var(--muted); }
    .lightbox-meta.loading { color: var(--accent); }
    .lightbox-head-actions {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-shrink: 0;
    }
    .lightbox-fabricante-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      color: var(--accent-bright);
      background: transparent;
      text-decoration: none;
      flex-shrink: 0;
    }
    .lightbox-fabricante-link:hover {
      background: var(--accent-muted);
      border-color: var(--accent-dim);
    }
    .lightbox-fabricante-link[hidden] { display: none !important; }
    .lightbox-close {
      background: transparent; border: 1px solid var(--border); color: var(--text);
      border-radius: var(--radius); width: 34px; height: 34px; cursor: pointer; font-size: 1.1rem;
      flex-shrink: 0;
    }
    .lightbox-stage {
      position: relative; background: #111;
      display: grid; place-items: center; min-height: 280px;
    }
    .catalog-card-b2b .pedido-card-thumb.pedido-card-thumb-shadow,
    .lightbox-stage img.pedido-card-thumb-shadow {
      filter: drop-shadow(0 0 0.55px rgba(0, 0, 0, 0.5)) drop-shadow(0 1.5px 4px rgba(0, 0, 0, 0.22))
        drop-shadow(0 4px 10px rgba(0, 0, 0, 0.12));
    }
    .lightbox-stage img {
      max-width: 100%; max-height: 72vh; object-fit: contain; display: block;
    }
  .lightbox.lb-piece-square .lightbox-stage img {
    width: min(92vw, 72vh);
    height: auto;
    max-height: min(72vh, 92vw);
    aspect-ratio: 1;
    object-fit: contain;
    object-position: center;
  }
  .lightbox.lb-piece-formato .lightbox-stage img {
    aspect-ratio: var(--lb-piece-aspect, 1);
    width: auto;
    max-width: min(92vw, 100%);
    max-height: 72vh;
    height: auto;
    object-fit: contain;
    object-position: center;
  }
  .lightbox.lb-piece-free .lightbox-stage img {
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 72vh;
    aspect-ratio: unset;
    object-fit: contain;
    object-position: center;
  }
    .gallery-nav {
      position: absolute; top: 50%; transform: translateY(-50%);
      background: rgba(0,0,0,.55); border: 1px solid var(--border);
      color: var(--text); border-radius: var(--radius); width: 40px; height: 40px;
      cursor: pointer; font-size: 1.2rem; display: none;
    }
    .gallery-nav:hover { background: var(--accent-soft); border-color: var(--accent-dim); color: var(--accent-bright); }
    .gallery-nav.prev { left: 8px; }
    .gallery-nav.next { right: 8px; }
    .lightbox.has-multi .gallery-nav { display: block; }
    .lightbox-dots {
      display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;
      padding: 10px; border-top: 1px solid var(--border); background: var(--surface-2);
    }
    .lightbox-dot {
      width: 8px; height: 8px; border-radius: var(--radius); border: 0;
      background: var(--border); cursor: pointer; padding: 0;
    }
    .lightbox-dot.active { background: var(--accent-bright); }
    .lightbox-dot[hidden] { display: none; }
    .preco-orig {
      display: block;
      text-decoration: line-through;
      color: var(--muted);
      font-size: .74rem;
      line-height: 1.2;
    }
    .preco-desc { color: var(--text-strong); font-weight: 600; }
    .col-preco.has-desc .preco-desc { white-space: nowrap; }
    .pedido-desconto-note {
      font-size: .78rem;
      color: var(--muted);
      margin-top: 6px;
      text-align: right;
    }
    .cart-fab.has-items {
      animation: cart-pulse 2.4s ease-in-out infinite;
    }
    @keyframes cart-pulse {
      0%, 100% { box-shadow: var(--shadow); }
      50% { box-shadow: 0 10px 28px var(--accent-glow); }
    }
    .catalog-powered {
      margin-top: 28px;
      padding: 16px 0 calc(72px + env(safe-area-inset-bottom));
      text-align: center;
      font-size: .72rem;
      color: var(--muted);
      letter-spacing: .02em;
      border-top: 1px solid var(--border-subtle);
    }
    .catalog-powered strong {
      color: var(--text);
      font-weight: 600;
    }
    .demo-banner {
      margin: 0 0 12px;
      padding: 10px 14px;
      border-radius: var(--radius);
      background: rgba(196, 30, 58, .08);
      border: 1px solid rgba(196, 30, 58, .18);
      color: var(--text);
      font-size: .78rem;
      line-height: 1.45;
    }
    html[data-theme="dark"] .demo-banner {
      background: rgba(196, 30, 58, .12);
      border-color: rgba(196, 30, 58, .28);
    }
    @media (max-width: 720px) {
      .wrap { padding: 10px 10px 20px; }
      .page-head { margin-bottom: 8px; padding-bottom: 8px; }
      .page-head h1 { font-size: 1rem; }
      .page-head-hint { display: none; }
      .site-bar-inner { padding: 8px 10px; gap: 8px; }
      .site-divider, .site-sub:not(.site-sub-lead) { display: none; }
      html[data-skin="arielle"] .site-sub-lead,
      html[data-skin="formigres"] .site-sub-lead {
        display: none;
      }
      html[data-skin="arielle"] .page-head-with-brand,
      html[data-skin="formigres"] .page-head-with-brand { gap: 10px; align-items: flex-start; }
      html[data-skin="arielle"] .page-head-logo,
      html[data-skin="formigres"] .page-head-logo { height: 34px; }
      .site-desconto label { display: none; }
      #desconto-pct { width: 56px; padding: 6px 4px; }
      .site-stat { font-size: .72rem; }
      .toolbar { gap: 6px; margin-bottom: 8px; }
      .toolbar-desktop-only { display: none !important; }
      .search { flex: 1; min-width: 0; }
      .select-group, .btn { font-size: .78rem; padding: 8px 10px; }
      .fab-stack { right: 10px; bottom: calc(10px + env(safe-area-inset-bottom)); }
      .pedido-overlay.open { align-items: flex-end; padding: 0; }
      .pedido-overlay.open .pedido-panel {
        border-radius: var(--radius) var(--radius) 0 0;
        max-height: 92vh;
        padding: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .pedido-overlay.open .pedido-panel::before { display: block; margin-top: 8px; }
      .pedido-head {
        padding: 4px 14px 0;
        margin-bottom: 0;
        flex-shrink: 0;
      }
      .pedido-head p { font-size: .72rem !important; }
      .pedido-scroll {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 8px 14px 0;
        -webkit-overflow-scrolling: touch;
      }
      .pedido-resumo {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px 10px;
        margin-bottom: 10px;
      }
      .pedido-resumo .stat strong { font-size: .88rem; }
      .pedido-table-wrap { display: none !important; }
      .pedido-cards-wrap { display: block; overflow-x: hidden; max-width: 100%; }
      .pedido-cards { overflow-x: hidden; max-width: 100%; }
      .pedido-card { max-width: 100%; overflow: hidden; box-sizing: border-box; }
      html[data-skin="formigres"] .catalog-table-wrap,
      html[data-skin="arielle"] .catalog-table-wrap,
      html[data-skin="cejatel"] .catalog-table-wrap { display: none !important; }
      html[data-skin="pagleve"] .catalog-table-wrap { display: none !important; }
      html[data-skin="formigres"] .catalog-cards-wrap,
      html[data-skin="arielle"] .catalog-cards-wrap,
      html[data-skin="pagleve"] .catalog-cards-wrap,
      html[data-skin="cejatel"] .catalog-cards-wrap {
        display: block;
        padding: 0 0 10px;
        overflow-x: hidden;
        max-width: 100%;
      }
      html[data-skin="formigres"] .catalog-mobile-sticky-head,
      html[data-skin="arielle"] .catalog-mobile-sticky-head {
        display: grid;
        grid-template-columns: 72px minmax(0, 1fr);
        column-gap: 10px;
        align-items: end;
        position: sticky;
        top: var(--savane-masthead-h, 56px);
        z-index: 24;
        margin: 0 0 6px;
        padding: 10px 2px 10px;
        background: rgba(250, 249, 247, .94);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(0, 0, 0, .07);
        font-family: "Montserrat", sans-serif;
        font-size: .58rem;
        font-weight: 600;
        letter-spacing: .1em;
        text-transform: uppercase;
        color: var(--muted);
      }
      html[data-skin="formigres"] .catalog-cards-wrap > .catalog-cards-head,
      html[data-skin="arielle"] .catalog-cards-wrap > .catalog-cards-head {
        display: none !important;
      }
      html[data-skin="formigres"] .catalog-cards-head-main,
      html[data-skin="arielle"] .catalog-cards-head-main {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 0.9fr);
        column-gap: 6px;
        align-items: end;
        min-width: 0;
      }
      html[data-skin="formigres"] .catalog-cards-head-qty,
      html[data-skin="arielle"] .catalog-cards-head-qty {
        text-align: center;
        min-width: 52px;
      }
      html[data-skin="formigres"] .catalog-cards-head-preco,
      html[data-skin="arielle"] .catalog-cards-head-preco {
        text-align: right;
      }
      html[data-skin="formigres"] .catalog-card-qty-label,
      html[data-skin="arielle"] .catalog-card-qty-label {
        display: none !important;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-total-label,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-total-label {
        display: none;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-carmelo .pedido-card-spec,
      html[data-skin="savane"] .catalog-card.catalog-card-carmelo .pedido-card-spec,
      html[data-skin="cejatel"] .catalog-card.catalog-card-carmelo .pedido-card-spec,
      html[data-skin="arielle"] .catalog-card.catalog-card-carmelo .pedido-card-spec {
        display: table !important;
      }
      html[data-skin="formigres"] .acc-inner,
      html[data-skin="arielle"] .acc-inner {
        padding-left: 0;
        padding-right: 0;
      }
      html[data-skin="formigres"] .acc-acab,
      html[data-skin="arielle"] .acc-acab {
        --depth: 2;
      }
      html[data-skin="formigres"] details.acc > .catalog-items,
      html[data-skin="formigres"] .catalog-items,
      html[data-skin="arielle"] details.acc > .catalog-items,
      html[data-skin="arielle"] .catalog-items {
        padding-left: 0;
        padding-right: 0;
      }
      html[data-skin="formigres"] .model-gemeas-detail-card,
      html[data-skin="arielle"] .model-gemeas-detail-card {
        padding: 0 0 10px;
      }
      html[data-skin="formigres"] .catalog-cards,
      html[data-skin="arielle"] .catalog-cards {
        display: flex;
        flex-direction: column;
        max-width: 100%;
        padding: 0 2px 8px;
        gap: 0;
      }
      html[data-skin="formigres"] .wrap,
      html[data-skin="formigres"] .catalogo,
      html[data-skin="arielle"] .wrap,
      html[data-skin="arielle"] .catalogo {
        max-width: 100%;
      }
      html[data-skin="formigres"]:not([data-carmelo-marca]) .wrap,
      html[data-skin="formigres"]:not([data-carmelo-marca]) .catalogo,
      html[data-skin="arielle"]:not([data-carmelo-marca]) .wrap,
      html[data-skin="arielle"]:not([data-carmelo-marca]) .catalogo {
        overflow-x: hidden;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn,
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-thumb-empty,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-thumb-empty {
        width: 72px;
        height: 72px;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--surface-2, #f4f4f3);
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn .pedido-card-thumb,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn .pedido-card-thumb {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        object-position: center;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-head,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-head,
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-head-carmelo,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-head-carmelo {
        grid-template-columns: 72px minmax(0, 1fr);
        column-gap: 10px;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b .pedido-card-head-main,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b .pedido-card-head-main {
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 0.9fr);
        column-gap: 6px;
      }
      html[data-skin="formigres"] .catalog-card.catalog-card-b2b .catalog-card-qty-edit .qty-input,
      html[data-skin="arielle"] .catalog-card.catalog-card-b2b .catalog-card-qty-edit .qty-input {
        width: 52px;
        min-height: 40px;
      }
      html[data-skin="formigres"] .table-wrap,
      html[data-skin="arielle"] .table-wrap {
        overflow-x: hidden;
        max-width: 100%;
      }
      .pedido-card-head { column-gap: 8px; }
      .pedido-card-head-main { column-gap: 8px; }
      .pedido-card-hero { font-size: .82rem; font-weight: 700; line-height: 1.15; }
      .pedido-card-title.pedido-card-hero,
      .pedido-card-qty-main.pedido-card-hero,
      .pedido-card-total .pedido-card-hero { font-size: .82rem; }
      .pedido-card-spec-l,
      .pedido-card-spec-v,
      .pedido-card-spec-v.pedido-card-spec-preco:not(.has-desc),
      .pedido-card-spec-v.pedido-card-spec-palete { font-size: .58rem; line-height: 1.25; }
      .pedido-card-thumb-wrap { width: 48px; height: 48px; }
      .pedido-total {
        margin-top: 10px;
        padding: 10px 0 12px;
        border-top: 1px solid var(--pedido-divider);
        flex-direction: column;
        align-items: stretch;
        gap: 4px;
        font-size: .92rem;
      }
      .pedido-total strong { font-size: 1.08rem; }
      .pedido-desconto-note { text-align: left; margin-top: 4px; }
      .pedido-actions {
        flex-shrink: 0;
        margin-top: 0;
        padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
        border-top: 1px solid var(--border-subtle);
        background: var(--surface);
        gap: 8px;
      }
      .pedido-actions .btn {
        min-width: 0;
        padding: 11px 10px;
        font-size: .78rem;
      }
      details.acc > summary {
        padding: 10px 10px 10px calc(8px + var(--depth, 0) * 10px);
        gap: 6px;
      }
      .acc-inner { padding-left: calc(6px + var(--depth, 0) * 10px); }
      .acc-title { font-size: .88rem; }
      .acc-count { font-size: .7rem; padding: 2px 7px; }
      .model-meta-mobile {
        display: block;
        margin-top: 4px;
        font-size: .74rem;
        color: var(--muted);
        line-height: 1.3;
      }
      .col-pack, .col-preco,
      .model-table:not(.catalog-pedido-table) thead th:nth-child(3),
      .model-table:not(.catalog-pedido-table) thead th:nth-child(4) { display: none; }
      .model-table:not(.catalog-pedido-table) { font-size: .78rem; }
      .model-table td, .model-table th { padding: 8px 6px; }
      .col-foto { width: 44px; }
      .col-modelo { min-width: 0; max-width: 1px; }
      .col-modelo strong { font-size: .82rem; line-height: 1.25; }
      .col-modelo small { font-size: .7rem; }
      .thumb-btn, .thumb-empty { width: 40px; height: 40px; }
      .col-qty, .model-table:not(.catalog-pedido-table) thead th:nth-child(5) {
        position: sticky;
        right: 0;
        background: var(--surface);
        z-index: 1;
        width: 58px;
        min-width: 58px;
        padding-left: 4px;
        padding-right: 4px;
        box-shadow: -4px 0 6px rgba(0,0,0,.05);
      }
      .model-table:not(.catalog-pedido-table) thead th:nth-child(5) { background: var(--surface-2); z-index: 2; }
      .col-qty .qty-input {
        width: 48px;
        min-height: 40px;
        font-size: .92rem;
        padding: 6px 2px;
      }
      .lightbox { padding: 10px; }
      .gallery-nav { width: 36px; height: 36px; }
    }
    @media (min-width: 721px) {
      .toolbar-mobile-only { display: none !important; }
    }
    @media (max-width: 480px) {
      .stats { gap: 6px; }
      .stat { font-size: .75rem; padding: 5px 10px; }
      .model-table td, .model-table th { padding: 7px 5px; }
      .col-qty, .model-table:not(.catalog-pedido-table) thead th:nth-child(5) { width: 54px; min-width: 54px; }
      .col-qty .qty-input { width: 44px; min-height: 38px; }
      .lightbox-head h3 { font-size: .88rem; }
      .lightbox-stage { min-height: 220px; }
      .lightbox-stage img { max-height: 58vh; }
    }
  </style>
</head>
<body class="is-loading">
  <script>
    (function () {
      function forceReveal() {
        if (window.__tintaoBootDone) return;
        window.__tintaoBootDone = 1;
        document.body.classList.remove('is-loading');
        var shell = document.getElementById('app-shell');
        if (shell) shell.removeAttribute('aria-hidden');
        var overlay = document.getElementById('load-overlay');
        if (overlay) {
          overlay.setAttribute('aria-hidden', 'true');
          overlay.setAttribute('aria-busy', 'false');
        }
      }
      window.__tintaoForceReveal = forceReveal;
      var revealMs = ${isB2bSkin ? 500 : brandMarcaSplash ? 9000 : 2800};
      if (location.protocol === 'file:') revealMs = 150;
      setTimeout(forceReveal, revealMs);
      document.addEventListener('DOMContentLoaded', function () {
        if (location.protocol === 'file:' || /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) {
          setTimeout(forceReveal, 120);
        }
      });
    })();
  </script>
  <div class="load-overlay" id="load-overlay" role="status" aria-live="polite" aria-busy="true">
    <div class="load-panel">
      ${loaderHtml}
      ${brandMarcaSplash ? '' : `<div class="load-squares" id="load-squares" aria-hidden="true">${loadSquaresHtml}</div>`}
      <p class="load-hint" id="load-msg" aria-live="polite">${carmeloMarcaSplash ? 'A preparar catálogo…' : savaneMarcaSplash ? 'A preparar catálogo Savane…' : isB2bSkin ? 'A carregar catálogo…' : 'A abrir catálogo…'}</p>
    </div>
  </div>

  <div id="app-shell" class="app-shell${b2bFacetFilterLayout ? ' app-shell-b2b-facet' : ''}${savaneHeaderLayout ? ' app-shell-savane' : ''}" aria-hidden="true">
  ${b2bFacetMastheadHtml}
  ${b2bFacetFilterFabHtml}
  ${savaneFilterRailHtml}
  ${savaneExploreHeroHtml}
  ${b2bFacetFilterLayout ? '' : siteBarHtml}
  <div class="wrap${b2bFacetFilterLayout ? ' savane-wrap savane-wrap-with-filters' : ''}">
    ${savanePageHeadHtml}
    ${cfg.demoBanner ? `<p class="demo-banner" role="note">${escTpl(cfg.demoBanner)}</p>` : ''}
    ${regimePanelHtml}

    <div class="toolbar${carmeloMarcaLeanChrome ? ' toolbar-carmelo-lean' : ''}">
      <div class="toolbar-main">
        <input id="search" class="search" type="search" placeholder="${isPagleveSkin ? 'Código, modelo, formato ou marca…' : 'Código, modelo ou formato (ex.: 45x45)…'}" />
        ${gabrielaCatalogFiltersHtml}
        ${pagleveCatalogFiltersHtml}
        ${savaneToolbarFiltersHtml}
        ${carmeloMarcaLeanChrome ? '' : `<button type="button" class="btn btn-icon btn-clear-qty" id="clear-qty-main" aria-label="Limpar seleção" title="Limpar seleção">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/>
            <path d="M22 21H7"/>
            <path d="m5 11 9 9"/>
          </svg>
        </button>
        <button type="button" class="btn btn-icon toolbar-mobile-only" id="toolbar-more" aria-label="Mais opções">⋯</button>`}
      </div>
      ${carmeloMarcaLeanChrome ? '' : `<div class="toolbar-extra toolbar-mobile-only" id="toolbar-extra" hidden>
        <select id="group-by" class="select-group" title="Agrupar">
          <option value="formato-acabamento"${pagleveGroupFmtSel}>Formato › acabamento</option>
          <option value="acabamento-formato"${pagleveGroupAcabSel}>Acabamento › formato</option>
        </select>
        <button type="button" class="btn btn-primary" id="start-qty">${escTpl(qtyLabel)}</button>
        <button type="button" class="btn" id="filter-qty">Na seleção</button>
        <button type="button" class="btn" id="clear-qty">Limpar</button>
        <button type="button" class="btn" id="expand-all">Abrir</button>
        <button type="button" class="btn" id="collapse-all">Fechar</button>
      </div>
      <div class="toolbar-extra toolbar-desktop-only">
        <select id="group-by-desktop" class="select-group">
          <option value="formato-acabamento"${pagleveGroupFmtSel}>Agrupar: formato › acabamento</option>
          <option value="acabamento-formato"${pagleveGroupAcabSel}>Agrupar: acabamento › formato</option>
        </select>
        <button type="button" class="btn" id="filter-qty-d">Só na seleção</button>
        <button type="button" class="btn" id="clear-qty-d">Limpar seleção</button>
        <button type="button" class="btn btn-primary" id="start-qty-d">Preencher ${escTpl(qtyLabelPl)}</button>
        <button type="button" class="btn" id="expand-all-d">Abrir tudo</button>
        <button type="button" class="btn" id="collapse-all-d">Fechar tudo</button>
      </div>`}
    </div>
    ${savaneMobileQtyBarHtml}

    ${catalogMobileStickyHeadHtml}
    ${savaneVitrineMountHtml}
    ${savaneCatalogCrossLinkHtml ? '<div class="wrap savane-catalog-crosslink">' + savaneCatalogCrossLinkHtml + '</div>' : ''}
    <section class="catalogo${cfg.catalogLayout === 'vitrine' ? ' catalogo-classic-fallback' : ''}" id="catalogo"></section>
    <footer class="catalog-powered" aria-label="Créditos">
      Powered by <strong>P38 sistemas</strong>
    </footer>
  </div>
  ${savaneFilterSheetHtml}

  ${themeToggleHtml}

  ${catalogTourEnabled && !b2bFacetFilterLayout ? buildCatalogTourFabHtml() : ''}

  <div class="fab-stack" id="fab-stack">
    <button type="button" class="fab cart-fab" id="cart-fab" aria-label="Minha seleção">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>
        <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
      </svg>
      <span class="cart-fab-badge" id="cart-fab-badge" data-count="0">0</span>
    </button>
  </div>

  <div class="pedido-overlay${isB2bSkin && b2bFacetFilterLayout ? ' pedido-overlay--rich-cards' : ''}" id="pedido-overlay" role="dialog" aria-modal="true" aria-label="Minha seleção">
    <section class="pedido-panel" id="pedido-panel">
      <div class="pedido-head">
        <div>
          <h2>Minha seleção</h2>
          <p style="margin:4px 0 0;font-size:.78rem;color:var(--muted)">Revise ${escTpl(qtyLabelPl)}, m²${isB2bSkin ? ', peso' : ''} e total antes de exportar</p>
        </div>
        <button type="button" class="pedido-close" id="pedido-close" aria-label="Fechar">×</button>
      </div>
      <div class="pedido-scroll" id="pedido-scroll">
      <div class="pedido-resumo" id="pedido-resumo"></div>
      <div class="pedido-empty hidden" id="pedido-empty">Nenhum modelo na seleção — marque ${escTpl(qtyLabelPl)} na tabela.</div>
      <div class="pedido-list-wrap hidden" id="pedido-list-wrap">
        <div class="table-wrap pedido-table-wrap" id="pedido-table-wrap">
          <table class="pedido-table" id="pedido-table">
            ${pedidoTableColgroup}
            <thead>
              <tr>
                ${pedidoTableHead}
              </tr>
            </thead>
            <tbody id="pedido-body"></tbody>
          </table>
        </div>
        <div class="pedido-cards-wrap" id="pedido-cards-wrap">
          <div class="pedido-cards" id="pedido-cards"></div>
        </div>
      </div>
      <div class="pedido-total" id="pedido-total"></div>
      </div>
      <div class="pedido-actions">
        ${pedidoPdfLayoutHtml}
        <div class="pedido-actions-row">
          <button type="button" class="btn" id="clear-qty-panel">Limpar seleção</button>
          <button type="button" class="btn btn-primary" id="pdf-pedido-panel" disabled>PDF do pedido</button>
        </div>
      </div>
    </section>
  </div>

  ${regimeDialogHtml}
  ${catalogConfirmHtml}
  ${paglevePrecoDialogHtml}
  ${catalogTourEnabled ? buildCatalogTourHtml() : ''}

  <div id="pedido-print"></div>

  <div id="pedido-pdf-render-host" aria-hidden="true"></div>

  <div class="pedido-pdf-sheet" id="pedido-pdf-sheet" role="dialog" aria-modal="true" aria-label="PDF do pedido">
    <div class="pedido-pdf-sheet-panel">
      <h3>PDF pronto</h3>
      <p>O ficheiro deve baixar sozinho. Se não baixar, toque no botão abaixo.</p>
      <div class="pedido-pdf-sheet-actions">
        <button type="button" class="btn btn-primary" id="pedido-pdf-download">Baixar PDF</button>
        <button type="button" class="btn" id="pedido-pdf-close">Fechar</button>
      </div>
    </div>
  </div>

  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Galeria do produto">
    <div class="lightbox-panel">
      <div class="lightbox-head">
        <div style="min-width:0;flex:1">
          <h3 id="lightbox-title">Modelo</h3>
          <p class="lightbox-meta" id="lightbox-meta">Cerâmica</p>
        </div>
        <div class="lightbox-head-actions">
          <a class="lightbox-fabricante-link" id="lightbox-fabricante-link" href="#" target="_blank" rel="noopener noreferrer" aria-label="Abrir ficha no site do fabricante" title="Ficha no fabricante" hidden>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>
              <path d="M2 12h20"/>
            </svg>
          </a>
          <button type="button" class="lightbox-close" id="lightbox-close" aria-label="Fechar">×</button>
        </div>
      </div>
      <div class="lightbox-stage">
        <button type="button" class="gallery-nav prev" id="gallery-prev" aria-label="Foto anterior">‹</button>
        <img id="lightbox-img" src="" alt="" />
        <button type="button" class="gallery-nav next" id="gallery-next" aria-label="Próxima foto">›</button>
      </div>
      <div class="lightbox-dots" id="lightbox-dots" hidden></div>
    </div>
  </div>
  </div>

  <script id="pdf-thumbs-data" type="application/json">${pdfThumbsJson}</script>
  <script id="catalogo-data" type="application/json">${catalogoJson}</script>
  <script>
    let CATALOGO;
    let CFG;
    let itemsByCode;
    let TOTAL_MODELOS = 0;
    try {
      CATALOGO = JSON.parse(document.getElementById('catalogo-data').textContent);
      CFG = CATALOGO.config;
      itemsByCode = new Map(CATALOGO.itens.map((i) => [String(i.codigo_tintao), i]));
      TOTAL_MODELOS = CATALOGO.itens.length;
    } catch (bootParseErr) {
      console.error(bootParseErr);
      CATALOGO = { itens: [], config: { linhaOrder: [], linhaLabel: {}, tipoOrder: {}, tipoLabel: {}, acabOrder: [] } };
      CFG = CATALOGO.config;
      itemsByCode = new Map();
    }
    const PDF_TITLE = '${escTpl(cfg.h1)}';
    const PDF_FILENAME_PREFIX = ${pdfFilenamePrefixJs};
    const PDF_PRINT_TITLE = ${pdfPrintTitleJs};
    const PDF_BRAND_LOGO = ${pdfBrandLogoJs};
    const PDF_PRINT_ACCENT = ${pdfPrintAccentJs};
    const PDF_PRINT_HEAD = ${pdfPrintHeadJs};
    const CATALOG_SKIN = '${escTpl(cfg.skin || 'default')}';
    const PAGLEVE_TEXTURA_GRUPO_ORDER = ${JSON.stringify(PAGLEVE_TEXTURA_GRUPO_ORDER)};
    const PAGLEVE_PEI_USO_ORDER = ${JSON.stringify(PEI_USO_CLASSES)};
    const QTY_UNIT = CFG.qtyUnit || 'caixa';
    const QTY_LABEL = CFG.qtyLabel || 'Caixas';
    const QTY_LABEL_PL = CFG.qtyLabelPl || 'caixas';
    const TIPO_LABEL_GAL = {
      principal: 'Cerâmica',
      ambiente: 'Ambiente',
      aplicacao: 'Aplicação',
      showcase: 'Referência',
      paginacao: 'Galeria',
      piso: 'Piso',
      face: 'Face',
      detalhe: 'Imagem',
      outro: 'Imagem',
    };
    const QTY_KEY = '${cfg.qtyKey}';
    const PDF_LAYOUT_KEY = '${cfg.pdfLayoutKey || ''}';
    const PAGLEVE_PDF_LAYOUT = CATALOG_SKIN === 'pagleve' && !!PDF_LAYOUT_KEY;
    const MARK_KEY = '${cfg.markKey || ''}';
    const MARKS_ENABLED = CATALOG_SKIN === 'pagleve' && !!MARK_KEY;
    const THEME_KEY = '${cfg.themeKey}';
    const DESCONTO_KEY = '${cfg.descontoKey}';
    const REGIME_KEY = '${cfg.regimeKey || ''}';
    const IS_B2B_CATALOG = ${isB2bSkin};
    const B2B_REGIME_IN_SIDEBAR = ${b2bFacetLeanChrome && cfg.catalogLayout !== 'vitrine' ? 'true' : 'false'};
    const CARMELO_LOCAL_USO_LABELS = ${JSON.stringify(CARMELO_LOCAL_USO_LABELS)};
    const B2B_THUMB_SHADOW = ${b2bThumbShadowEnabled(cfg) ? 'true' : 'false'};
    const CARMELO_MARCA_SPLASH = ${carmeloMarcaSplash ? 'true' : 'false'};
    const CARMELO_MARCA_CATALOG = ${cfg.marcaSlug ? 'true' : 'false'};
    const B2B_RICH_CARD = ${b2bFacetFilterLayout && isB2bSkin ? 'true' : 'false'};
    const SAVANE_VITRINE_LAYOUT = ${cfg.catalogLayout === 'vitrine' ? 'true' : 'false'};
    const LIKE_KEY = ${JSON.stringify(
      cfg.likeKey ||
        (cfg.catalogLayout === 'vitrine' && cfg.skin === 'savane' ? 'savane-vitrine-likes-v1' : ''),
    )};
    const LIKES_ENABLED = SAVANE_VITRINE_LAYOUT && !!LIKE_KEY;
    const SAVANE_VITRINE_SPLASH = ${vitrineBootSplash ? 'true' : 'false'};
    const CARMELO_MARCA_SLUG = ${JSON.stringify(cfg.marcaSlug || '')};
    const CEJATEL_CONSOLIDADO = ${cfg.marcaFilter?.consolidado ? 'true' : 'false'};
    ${suframaClientJs ? `${suframaClientJs}\n    ` : ''}const GROUP_KEY = '${cfg.groupKey}';
    const PEDIDO_TABLE_COLGROUP_HTML = ${JSON.stringify(pedidoTableColgroup)};
    const PEDIDO_TABLE_HEAD_HTML = ${JSON.stringify(pedidoTableHead)};
    const CATALOG_TABLE_COLGROUP_HTML = PEDIDO_TABLE_COLGROUP_HTML;
    const CATALOG_TABLE_HEAD_HTML = PEDIDO_TABLE_HEAD_HTML;
    let qtyMap = {};
    try { qtyMap = JSON.parse(localStorage.getItem(QTY_KEY) || '{}'); } catch { qtyMap = {}; }
    let markSet = new Set();
    if (MARKS_ENABLED) {
      try {
        const rawMarks = JSON.parse(localStorage.getItem(MARK_KEY) || '[]');
        if (Array.isArray(rawMarks)) markSet = new Set(rawMarks.map((c) => String(c)));
      } catch { markSet = new Set(); }
    }
    let likeSet = new Set();
    if (LIKES_ENABLED) {
      try {
        const rawLikes = JSON.parse(localStorage.getItem(LIKE_KEY) || '[]');
        if (Array.isArray(rawLikes)) likeSet = new Set(rawLikes.map((c) => String(c)));
      } catch { likeSet = new Set(); }
    }
    let filterLikesOnly = false;
    let descontoComercialPct = 0;
    try {
      const d = Number(localStorage.getItem(DESCONTO_KEY));
      if (Number.isFinite(d) && d >= 0 && d <= 100) descontoComercialPct = d;
    } catch { descontoComercialPct = 0; }
    const REGIME_DESTINO_LABEL = {
      zfm: 'ZFM',
      alc: 'ALC',
      amoc: 'Amazônia Ocidental',
    };
    const REGIME_TRIBUTARIO_LABEL = {
      lucro_presumido: 'Lucro presumido/Simples',
      lucro_real: 'Lucro real',
    };
    let regimeState = { enabled: false, compradorUf: 'AM', destino: 'zfm', tributario: 'lucro_presumido' };
    let regimeDialogMode = null;
    function isValidRegimeUf(uf) {
      if (!IS_B2B_CATALOG || typeof REGIME_COMPRADOR_UF_LIST === 'undefined') return false;
      return REGIME_COMPRADOR_UF_LIST.some((row) => row.uf === String(uf || '').toUpperCase());
    }
    function loadRegimeState() {
      if (!IS_B2B_CATALOG || !REGIME_KEY) return;
      try {
        const raw = JSON.parse(localStorage.getItem(REGIME_KEY) || '{}');
        if (typeof raw.enabled === 'boolean') regimeState.enabled = raw.enabled;
        if (raw.destino === 'zfm' || raw.destino === 'alc' || raw.destino === 'amoc') regimeState.destino = raw.destino;
        if (raw.tributario === 'lucro_presumido' || raw.tributario === 'lucro_real') regimeState.tributario = raw.tributario;
        if (typeof raw.compradorUf === 'string' && isValidRegimeUf(raw.compradorUf)) {
          regimeState.compradorUf = raw.compradorUf.toUpperCase();
        }
      } catch { /* ignore */ }
    }
    function saveRegimeState() {
      if (!IS_B2B_CATALOG || !REGIME_KEY) return;
      localStorage.setItem(REGIME_KEY, JSON.stringify(regimeState));
    }
    function calcRegimeDescontoPct() {
      if (!IS_B2B_CATALOG || typeof calcRegimeIncentivoFromState !== 'function') return 0;
      if (!regimeState.compradorUf) return 0;
      return calcRegimeIncentivoFromState(regimeState).incentivo;
    }
    function regimeSummaryText() {
      const dest = REGIME_DESTINO_LABEL[regimeState.destino] || regimeState.destino;
      const trib = REGIME_TRIBUTARIO_LABEL[regimeState.tributario] || regimeState.tributario;
      return regimeState.compradorUf + ' · ' + dest + ' · ' + trib;
    }
    function readRegimeDialogForm() {
      const compradorEl = document.getElementById('regime-comprador-uf');
      const destinoEl = document.getElementById('regime-destino');
      const tributarioEl = document.getElementById('regime-tributario');
      const compradorUf = compradorEl?.value && isValidRegimeUf(compradorEl.value)
        ? compradorEl.value.toUpperCase()
        : 'AM';
      const destino = destinoEl?.value === 'alc' || destinoEl?.value === 'amoc' ? destinoEl.value : 'zfm';
      const tributario = tributarioEl?.value === 'lucro_real' ? 'lucro_real' : 'lucro_presumido';
      return { compradorUf, destino, tributario };
    }
    let regimeDialogHydrating = false;
    function setRegimeDialogEnabledChecked(on) {
      const enabledEl = document.getElementById('regime-dialog-enabled');
      if (!enabledEl) return;
      const next = !!on;
      if (enabledEl.checked === next) return;
      const wasHydrating = regimeDialogHydrating;
      regimeDialogHydrating = true;
      enabledEl.checked = next;
      regimeDialogHydrating = wasHydrating;
    }
    function syncRegimeDialogUi() {
      if (!IS_B2B_CATALOG) return;
      const enabledEl = document.getElementById('regime-dialog-enabled');
      const configEl = document.getElementById('regime-dialog-config');
      const on = !!enabledEl?.checked;
      if (configEl) configEl.classList.toggle('is-off', !on);
      syncRegimeDialogPreview();
    }
    function syncRegimeDialogPreview() {
      if (!IS_B2B_CATALOG) return;
      const enabledEl = document.getElementById('regime-dialog-enabled');
      const draft = readRegimeDialogForm();
      const merged = Object.assign({}, regimeState, draft, {
        enabled: !!enabledEl?.checked,
      });
      const breakdown = typeof calcRegimeIncentivoFromState === 'function'
        ? calcRegimeIncentivoFromState(merged)
        : { icms: 0, icmsDesconto: 0, pis: 0, cofins: 0, incentivo: 0 };
      const icms = breakdown.icms || 0;
      const incentivo = merged.enabled ? (breakdown.incentivo || 0) : 0;
      const icmsHint = document.getElementById('regime-icms-hint');
      const hintAmoc = document.getElementById('regime-hint-amoc');
      const summaryEl = document.getElementById('regime-dialog-summary');
      if (icmsHint) {
        if (!merged.enabled) {
          icmsHint.innerHTML = 'Com o incentivo desligado, os preços não incluem desconto Suframa.';
        } else {
          let hint = 'ICMS <strong>' + esc(FABRICANTE_UF) + ' → ' + esc(draft.compradorUf) + '</strong>: <strong>' + fmtDecimal(icms, 0) + '%</strong>';
          if (incentivo > 0) {
            hint += ' · incentivo total <strong>' + fmtDecimal(incentivo, 2) + '%</strong>';
          }
          icmsHint.innerHTML = hint;
        }
      }
      if (hintAmoc) hintAmoc.hidden = !merged.enabled || draft.destino !== 'amoc';
      if (summaryEl) {
        const com = descontoComercialPct;
        if (!merged.enabled) {
          summaryEl.hidden = com <= 0;
          summaryEl.innerHTML = com > 0
            ? 'Só desconto comercial: <strong>' + fmtDecimal(com, 2) + '%</strong>'
            : '';
        } else {
          const inc = incentivo;
          const acum = (() => {
            const c = com / 100;
            const i = inc / 100;
            return c || i ? Math.round((1 - (1 - c) * (1 - i)) * 10000) / 100 : 0;
          })();
          if (inc <= 0 && com <= 0) {
            summaryEl.hidden = true;
            summaryEl.textContent = '';
          } else {
            summaryEl.hidden = false;
            let html = 'Suframa <strong>' + fmtDecimal(inc, 2) + '%</strong>';
            if (com > 0) html += ' · comercial ' + fmtDecimal(com, 2) + '%';
            html += ' → total no preço <strong>' + fmtDecimal(acum, 2) + '%</strong>';
            summaryEl.innerHTML = html;
          }
        }
      }
      if (typeof savaneFilterUpdateSidebarSummary === 'function') savaneFilterUpdateSidebarSummary();
    }
    function populateRegimeDialogForm() {
      regimeDialogHydrating = true;
      try {
        const compradorEl = document.getElementById('regime-comprador-uf');
        const destinoEl = document.getElementById('regime-destino');
        const tributarioEl = document.getElementById('regime-tributario');
        const enabledEl = document.getElementById('regime-dialog-enabled');
        if (compradorEl) compradorEl.value = regimeState.compradorUf || 'AM';
        if (destinoEl) destinoEl.value = regimeState.destino;
        if (tributarioEl) tributarioEl.value = regimeState.tributario;
        if (enabledEl) setRegimeDialogEnabledChecked(!!regimeState.enabled);
      } finally {
        regimeDialogHydrating = false;
      }
      syncRegimeDialogUi();
    }
    function openRegimeDialog(mode) {
      if (!IS_B2B_CATALOG) return;
      regimeDialogMode = mode;
      populateRegimeDialogForm();
      if (typeof syncRegimeDialogUi === 'function') syncRegimeDialogUi();
      if (typeof B2B_REGIME_IN_SIDEBAR !== 'undefined' && B2B_REGIME_IN_SIDEBAR) {
        if (typeof savaneToggleFilterMenu === 'function' && savaneFilterMediaMobile && savaneFilterMediaMobile()) {
          savaneToggleFilterMenu(true);
        }
        if (typeof savaneFilterOpenDesktop === 'function') savaneFilterOpenDesktop('regime');
        return;
      }
      if (typeof savaneCloseFilterMenu === 'function') savaneCloseFilterMenu();
      document.getElementById('regime-overlay')?.classList.add('open');
    }
    function closeRegimeDialog() {
      regimeDialogMode = null;
      if (typeof B2B_REGIME_IN_SIDEBAR !== 'undefined' && B2B_REGIME_IN_SIDEBAR) {
        if (typeof savaneFilterCloseLevel2Panel === 'function') savaneFilterCloseLevel2Panel();
        return;
      }
      document.getElementById('regime-overlay')?.classList.remove('open');
    }
    function persistRegimeFromDialog() {
      if (regimeDialogHydrating) return;
      const draft = readRegimeDialogForm();
      const enabledEl = document.getElementById('regime-dialog-enabled');
      regimeState.compradorUf = draft.compradorUf;
      regimeState.destino = draft.destino;
      regimeState.tributario = draft.tributario;
      regimeState.enabled = !!enabledEl?.checked;
      commitRegimeChange();
      syncRegimeDialogPreview();
    }
    function applyRegimeDialog() {
      persistRegimeFromDialog();
      closeRegimeDialog();
    }
    function cancelRegimeDialog() {
      closeRegimeDialog();
      syncRegimePanelUi();
    }
    function descontoIncentivoPct() {
      return regimeState.enabled ? calcRegimeDescontoPct() : 0;
    }
    function descontoAcumuladoPct() {
      const com = descontoComercialPct / 100;
      const inc = descontoIncentivoPct() / 100;
      if (!com && !inc) return 0;
      return Math.round((1 - (1 - com) * (1 - inc)) * 10000) / 100;
    }
    function hasDescontoAtivo() {
      return descontoComercialPct > 0 || descontoIncentivoPct() > 0;
    }
    function descontoNoteText() {
      if (!hasDescontoAtivo()) return '';
      const com = descontoComercialPct;
      const inc = descontoIncentivoPct();
      const acum = descontoAcumuladoPct();
      if (com > 0 && inc > 0) {
        const dest = REGIME_DESTINO_LABEL[regimeState.destino] || regimeState.destino;
        const trib = REGIME_TRIBUTARIO_LABEL[regimeState.tributario] || regimeState.tributario;
        return 'Desconto comercial ' + com + '% + incentivo Suframa (' + dest + ' · ' + trib + ') ' + inc + '% sobre valor já descontado (acumulado ' + acum + '%)';
      }
      if (inc > 0) {
        const dest = REGIME_DESTINO_LABEL[regimeState.destino] || regimeState.destino;
        const trib = REGIME_TRIBUTARIO_LABEL[regimeState.tributario] || regimeState.tributario;
        return 'Incentivo Suframa (' + dest + ' · ' + trib + '): ' + inc + '%';
      }
      return 'Desconto comercial: ' + com + '%';
    }
    function syncDescontoInputUi() {
      const inp = document.getElementById('desconto-pct');
      if (!inp) return;
      if (document.activeElement !== inp) inp.value = descontoComercialPct ? String(descontoComercialPct) : '';
    }
    let regimeLegacyToggleHydrating = false;
    function setRegimeLegacyEnabledChecked(on) {
      const enabledEl = document.getElementById('regime-especial-enabled');
      if (!enabledEl) return;
      const next = !!on;
      if (enabledEl.checked === next) return;
      const wasHydrating = regimeLegacyToggleHydrating;
      regimeLegacyToggleHydrating = true;
      enabledEl.checked = next;
      regimeLegacyToggleHydrating = wasHydrating;
    }
    function syncRegimePanelUi() {
      if (!IS_B2B_CATALOG) return;
      const pillEl = document.getElementById('regime-aliquota-pill');
      const valEl = document.getElementById('regime-aliquota-val');
      const editBtn = document.getElementById('regime-edit-btn');
      const summaryEl = document.getElementById('regime-summary');
      const incentivo = descontoIncentivoPct();
      setRegimeLegacyEnabledChecked(regimeState.enabled);
      if (pillEl) pillEl.hidden = !regimeState.enabled || !incentivo;
      if (valEl) valEl.textContent = fmtDecimal(incentivo, 2) + '%';
      if (editBtn) editBtn.hidden = !regimeState.enabled;
      if (summaryEl) {
        summaryEl.hidden = true;
        summaryEl.textContent = '';
      }
      if (typeof savaneFilterUpdateRailState === 'function') savaneFilterUpdateRailState();
    }
    function refreshDescontoUi() {
      syncDescontoInputUi();
      syncRegimePanelUi();
      if (typeof savaneFilterUpdateSidebarSummary === 'function') savaneFilterUpdateSidebarSummary();
    }
    function commitRegimeChange() {
      saveRegimeState();
      refreshDescontoUi();
      renderCatalogo();
      renderPedido();
    }
    function initRegimeControls() {
      if (!IS_B2B_CATALOG) return;
      loadRegimeState();
      refreshDescontoUi();
      const enabledEl = document.getElementById('regime-especial-enabled');
      const compradorEl = document.getElementById('regime-comprador-uf');
      const destinoEl = document.getElementById('regime-destino');
      const tributarioEl = document.getElementById('regime-tributario');
      enabledEl?.addEventListener('change', () => {
        if (regimeLegacyToggleHydrating) return;
        if (enabledEl.checked) {
          setRegimeLegacyEnabledChecked(false);
          openRegimeDialog('edit');
        } else {
          regimeState.enabled = false;
          commitRegimeChange();
        }
      });
      bindClick('regime-edit-btn', () => openRegimeDialog('edit'));
      bindClick('regime-dialog-close', cancelRegimeDialog);
      document.getElementById('regime-dialog-enabled')?.addEventListener('change', () => {
        syncRegimeDialogUi();
        if (regimeDialogHydrating) return;
        persistRegimeFromDialog();
      });
      document.getElementById('regime-overlay')?.addEventListener('click', (e) => {
        if (e.target.id === 'regime-overlay') cancelRegimeDialog();
      });
      compradorEl?.addEventListener('change', persistRegimeFromDialog);
      destinoEl?.addEventListener('change', persistRegimeFromDialog);
      tributarioEl?.addEventListener('change', persistRegimeFromDialog);
    }
    let groupBy = CATALOG_SKIN === 'pagleve' ? 'acabamento-formato' : 'formato-acabamento';
    try {
      const savedGroup = localStorage.getItem(GROUP_KEY);
      groupBy = normalizeGroupBy(savedGroup);
    } catch { /* ignore */ }
    function normalizeGroupBy(val) {
      if (val === 'formato-acabamento' || val === 'acabamento-formato') return val;
      if (val === 'acabamento') return 'acabamento-formato';
      return CATALOG_SKIN === 'pagleve' ? 'acabamento-formato' : 'formato-acabamento';
    }
    let filterQtyOnly = false;
    let filterSuperficiesSelected = new Set();
    let filterPeiUsoSelected = new Set();
    let gabriellaFilterMaterial = '';
    let gabriellaFilterLinha = '';
    let gabriellaFilterFormato = '';
    ${b2bViewportClientJs}
    ${buildCatalogoThumbWindowClientJs()}
    ${savaneFilterClientJs}
    ${savaneVitrineClientJs}
    let precoCatalogBounds = { min: 0, max: 0, step: 1 };
    let filterPrecoMin = 0;
    let filterPrecoMax = 0;
    let filterPrecoActive = false;
    let pagLeveRefreshPrecoBounds = null;
    let pagLeveSuperficieCatalog = [];
    let pagLevePeiUsoCatalog = [];
    let pedidoOpen = false;
    let pedidoPdfSheetOpen = false;
    let dom = {};

    function esc(s) {
      return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }
    const PDF_THEME = 'light';
    function getPdfFontFaceCss() {
      const el = document.getElementById('pdf-font-face-embedded');
      return (el && el.textContent) || '';
    }
    let pdfThumbsCache = null;
    let pdfThumbsFetchPromise = null;
    function resolveCatalogAssetUrl(rel) {
      if (!rel) return '';
      if (/^https?:\\/\\//i.test(rel)) return rel;
      const rootPath = '/' + String(rel).replace(/^\\.\\//, '').replace(/^\\//, '');
      if (location.protocol === 'file:') {
        try {
          return new URL(String(rel).replace(/^\\//, ''), location.href).href;
        } catch { /* ignore */ }
      }
      return rootPath;
    }
    function loadPdfThumbs() {
      if (pdfThumbsCache) return pdfThumbsCache;
      try {
        const el = document.getElementById('pdf-thumbs-data');
        if (el && el.textContent) pdfThumbsCache = JSON.parse(el.textContent);
      } catch { /* ignore */ }
      if (!pdfThumbsCache) pdfThumbsCache = {};
      return pdfThumbsCache;
    }
    function pdfThumbsReadyCount(thumbs) {
      return Object.values(thumbs || {}).filter(isPdfDataUri).length;
    }
    async function ensurePdfThumbsCatalogLoaded() {
      const base = loadPdfThumbs();
      if (pdfThumbsReadyCount(base) >= 8) return base;
      const rel = CFG && CFG.pdfThumbsUrl;
      if (!rel) return base;
      if (!pdfThumbsFetchPromise) {
        const thumbsUrl = resolveCatalogAssetUrl(rel);
        pdfThumbsFetchPromise = fetch(thumbsUrl, { cache: 'force-cache' })
          .then((res) => (res.ok ? res.json() : {}))
          .catch(() => ({}));
      }
      const remote = await pdfThumbsFetchPromise;
      pdfThumbsCache = { ...base, ...remote };
      return pdfThumbsCache;
    }
    function pdfThumbFromDom(url) {
      if (!url) return '';
      const norm = String(url).split('?')[0];
      const imgs = document.querySelectorAll('.thumb-btn img, .pedido-col-foto img, .pedido-card-thumb, .col-foto img');
      for (const el of imgs) {
        const src = el.currentSrc || el.src || '';
        if (!src || src.startsWith('data:')) continue;
        if (src === url || src.split('?')[0] === norm) {
          if (el.complete && el.naturalWidth > 0) return rasterizePdfThumb(el, PDF_THUMB_PX);
        }
      }
      return '';
    }
    function pdfImgSrc(url, thumbs, item) {
      if (!url && item?.imagem_url) url = item.imagem_url;
      if (!url) return '';
      if (thumbs?.[url]) return thumbs[url];
      if (item?.imagem_url && thumbs?.[item.imagem_url]) return thumbs[item.imagem_url];
      return url;
    }
    function isPdfDataUri(src) {
      return typeof src === 'string' && src.startsWith('data:image/');
    }
    function pdfImgSrcForPrint(url, thumbs, item) {
      const src = pdfImgSrc(url, thumbs, item);
      return isPdfDataUri(src) ? src : '';
    }
    const PDF_THUMB_PX = 160;
    const PDF_PRINT_THUMB_PX = 64;
    const PDF_PAGE_WIDTH_MOBILE_PX = 390;
    const PDF_PAGE_WIDTH_DESKTOP_PX = 714;
    function prefersPdfMobileCanvas() {
      const w = window.innerWidth || PDF_PAGE_WIDTH_MOBILE_PX;
      if (w < 720) return true;
      return prefersFastBoot();
    }
    function defaultPedidoPdfLayout() {
      return prefersPdfMobileCanvas() ? 'mobile' : 'a4';
    }
    function getPedidoPdfLayout() {
      if (!PAGLEVE_PDF_LAYOUT) return defaultPedidoPdfLayout();
      try {
        const v = localStorage.getItem(PDF_LAYOUT_KEY);
        if (v === 'a4' || v === 'mobile') return v;
      } catch { /* ignore */ }
      return defaultPedidoPdfLayout();
    }
    function setPedidoPdfLayout(mode) {
      if (!PAGLEVE_PDF_LAYOUT) return;
      const next = mode === 'mobile' ? 'mobile' : 'a4';
      try { localStorage.setItem(PDF_LAYOUT_KEY, next); } catch { /* ignore */ }
      syncPedidoPdfLayoutUi();
    }
    function syncPedidoPdfLayoutUi() {
      if (!PAGLEVE_PDF_LAYOUT) return;
      const mode = getPedidoPdfLayout();
      document.querySelectorAll('.pedido-pdf-layout-opt[data-pdf-layout]').forEach((btn) => {
        const on = btn.getAttribute('data-pdf-layout') === mode;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function pedidoPdfUsesMobileLayout() {
      if (PAGLEVE_PDF_LAYOUT) return getPedidoPdfLayout() === 'mobile';
      if (typeof B2B_RICH_CARD !== 'undefined' && B2B_RICH_CARD) return false;
      return prefersPdfMobileCanvas();
    }
    function pdfCanvasScale() {
      return pedidoPdfUsesMobileLayout() ? 2 : 3;
    }
    function pedidoPdfImageUrls() {
      const urls = new Set();
      for (const { item } of pedidoItens()) {
        const imgs = getGaleria(item);
        const url = imgs[0]?.url || item.imagem_url;
        if (url) urls.add(url);
      }
      return [...urls];
    }
    function rasterizePdfThumb(img, size) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      try {
        return canvas.toDataURL('image/jpeg', 0.9);
      } catch {
        return '';
      }
    }
    async function loadPdfThumbFromUrlAsync(url) {
      if (!url) return '';
      const fromDom = pdfThumbFromDom(url);
      if (fromDom) return fromDom;
      const viaImage = () => new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => resolve(''), 15000);
        const done = (value) => {
          clearTimeout(timer);
          resolve(value || '');
        };
        img.onload = () => done(rasterizePdfThumb(img, PDF_THUMB_PX));
        img.onerror = () => done('');
        img.src = url;
      });
      let data = await viaImage();
      if (data) return data;
      try {
        const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (!res.ok) return '';
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        try {
          data = await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(rasterizePdfThumb(img, PDF_THUMB_PX) || '');
            img.onerror = () => resolve('');
            img.src = objUrl;
          });
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      } catch { /* ignore */ }
      return data || '';
    }
    async function ensurePedidoPdfThumbs(baseThumbs) {
      const thumbs = { ...(baseThumbs || {}) };
      const todo = pedidoPdfImageUrls().filter((url) => !isPdfDataUri(thumbs[url]));
      if (!todo.length) return thumbs;
      await Promise.all(todo.map(async (url) => {
        thumbs[url] = await loadPdfThumbFromUrlAsync(url);
      }));
      return thumbs;
    }
    function fmtMoney(v) {
      if (v == null || v === '') return '—';
      const n = Number(v);
      if (Number.isNaN(n)) return String(v);
      const parts = n.toFixed(2).split('.');
      parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
      return 'R$ ' + parts.join(',');
    }
    function fmtDecimal(v, digits) {
      if (v == null || v === '') return '—';
      const n = Number(v);
      if (Number.isNaN(n)) return String(v);
      const parts = n.toFixed(digits ?? 2).split('.');
      parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
      return parts.join(',');
    }
    function precoEfetivo(preco) {
      const base = Number(preco);
      if (!Number.isFinite(base) || base <= 0) return null;
      let v = base;
      if (descontoComercialPct) v = v * (1 - descontoComercialPct / 100);
      const incentivo = descontoIncentivoPct();
      if (incentivo) v = v * (1 - incentivo / 100);
      return Math.round(v * 100) / 100;
    }
    function fmtPrecoHtml(preco, opts) {
      const base = Number(preco);
      if (!Number.isFinite(base) || base <= 0) return '—';
      const eff = precoEfetivo(base);
      if (!hasDescontoAtivo()) return esc(fmtMoney(eff));
      const pdfStack = opts && opts.pdf;
      return '<span class="preco-stack' + (pdfStack ? ' preco-stack-pdf' : '') + '">' +
        '<span class="preco-orig">' + esc(fmtMoney(base)) + '</span>' +
        '<strong class="preco-desc">' + esc(fmtMoney(eff)) + '</strong></span>';
    }
    function setDesconto(val) {
      const n = Math.max(0, Math.min(100, Number(val) || 0));
      descontoComercialPct = Math.round(n * 10) / 10;
      localStorage.setItem(DESCONTO_KEY, String(descontoComercialPct));
      refreshDescontoUi();
      if (pagLeveRefreshPrecoBounds) pagLeveRefreshPrecoBounds();
      renderCatalogo();
      renderPedido();
    }
    function applyTheme(theme) {
      const next = theme === 'light' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(THEME_KEY, next);
    }
    function initTopControls() {
      applyTheme(localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');
      initRegimeControls();
      const inp = document.getElementById('desconto-pct');
      if (inp) {
        syncDescontoInputUi();
        inp.addEventListener('input', () => setDesconto(inp.value));
        inp.addEventListener('change', () => setDesconto(inp.value));
      }
    }
    function getQty(cod) {
      const n = Number(qtyMap[String(cod)] || 0);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
    function isMarked(cod) {
      return MARKS_ENABLED && markSet.has(String(cod));
    }
    function isLiked(cod) {
      return LIKES_ENABLED && likeSet.has(String(cod));
    }
    function saveLikes() {
      if (!LIKES_ENABLED) return;
      localStorage.setItem(LIKE_KEY, JSON.stringify([...likeSet]));
    }
    function syncLikeUi(cod) {
      if (!LIKES_ENABLED) return;
      const on = isLiked(cod);
      document.querySelectorAll('.savane-like-btn[data-cod="' + cod + '"]').forEach((btn) => {
        btn.classList.toggle('is-liked', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Remover dos curtidos' : 'Curtir para comparar depois');
      });
    }
    function toggleLike(cod) {
      if (!LIKES_ENABLED || cod == null || cod === '') return;
      const c = String(cod);
      if (likeSet.has(c)) likeSet.delete(c);
      else likeSet.add(c);
      saveLikes();
      syncLikeUi(c);
      if (filterLikesOnly) applySearch(document.getElementById('search')?.value || '');
      if (typeof savaneFilterUpdateRailState === 'function') savaneFilterUpdateRailState();
    }
    function toggleFilterLikesOnly() {
      if (!LIKES_ENABLED) return;
      if (filterLikesOnly) {
        filterLikesOnly = false;
        if (typeof savaneVitrineExitLikesBrowseMode === 'function') savaneVitrineExitLikesBrowseMode();
        else applySearch(document.getElementById('search')?.value || '');
      } else {
        filterLikesOnly = true;
        if (typeof savaneVitrineEnterLikesBrowseMode === 'function') savaneVitrineEnterLikesBrowseMode();
        else applySearch(document.getElementById('search')?.value || '');
      }
      if (typeof savaneFilterUpdateRailState === 'function') savaneFilterUpdateRailState();
    }
    function resetAllLikes() {
      if (!LIKES_ENABLED) return;
      const cods = [...likeSet];
      likeSet.clear();
      saveLikes();
      cods.forEach((cod) => syncLikeUi(cod));
      const wasBrowse = typeof filterLikesOnly !== 'undefined' && filterLikesOnly;
      if (wasBrowse) {
        filterLikesOnly = false;
        if (typeof savaneVitrineExitLikesBrowseMode === 'function') savaneVitrineExitLikesBrowseMode();
        else applySearch(document.getElementById('search')?.value || '');
      }
      if (typeof savaneFilterUpdateRailState === 'function') savaneFilterUpdateRailState();
    }
    let catalogConfirmResolver = null;
    function closeCatalogConfirm(result) {
      const root = document.getElementById('catalog-confirm');
      if (root) {
        root.hidden = true;
        root.classList.remove('open');
      }
      document.body.classList.remove('catalog-confirm-open');
      const resolve = catalogConfirmResolver;
      catalogConfirmResolver = null;
      if (resolve) resolve(!!result);
    }
    function openCatalogConfirm(opts) {
      opts = opts || {};
      const root = document.getElementById('catalog-confirm');
      if (!root) {
        return Promise.resolve(!!confirm(String(opts.message || opts.title || 'Confirmar?')));
      }
      return new Promise((resolve) => {
        catalogConfirmResolver = resolve;
        const titleEl = root.querySelector('[data-catalog-confirm-title]');
        const msgEl = root.querySelector('[data-catalog-confirm-msg]');
        const okBtn = root.querySelector('[data-catalog-confirm-ok]');
        const cancelBtn = root.querySelector('[data-catalog-confirm-cancel]');
        if (titleEl) titleEl.textContent = opts.title || 'Confirmar?';
        if (msgEl) msgEl.textContent = opts.message || '';
        if (okBtn) okBtn.textContent = opts.confirmLabel || 'Confirmar';
        if (cancelBtn) cancelBtn.textContent = opts.cancelLabel || 'Cancelar';
        root.hidden = false;
        root.classList.add('open');
        document.body.classList.add('catalog-confirm-open');
        cancelBtn?.focus();
      });
    }
    function initCatalogConfirmDialog() {
      const root = document.getElementById('catalog-confirm');
      if (!root || root.dataset.bound === '1') return;
      root.dataset.bound = '1';
      root.querySelector('[data-catalog-confirm-cancel]')?.addEventListener('click', () => closeCatalogConfirm(false));
      root.querySelector('[data-catalog-confirm-ok]')?.addEventListener('click', () => closeCatalogConfirm(true));
      root.addEventListener('click', (e) => {
        if (e.target === root) closeCatalogConfirm(false);
      });
    }
    function inSelection(cod) {
      return getQty(cod) > 0 || isMarked(cod);
    }
    function saveMarks() {
      if (!MARKS_ENABLED) return;
      localStorage.setItem(MARK_KEY, JSON.stringify([...markSet]));
    }
    function syncSelectionRowUi(cod) {
      const qty = getQty(cod);
      const marked = isMarked(cod);
      const on = qty > 0 || marked;
      document.querySelectorAll(modelRowSelectorForCod(cod)).forEach((row) => {
        row.dataset.qty = String(qty);
        row.dataset.marked = marked ? '1' : '0';
        row.classList.toggle('has-qty', qty > 0);
        row.classList.toggle('has-mark', marked);
        row.classList.toggle('has-selection', on);
      });
      document.querySelectorAll('.mark-btn[data-cod="' + cod + '"]').forEach((btn) => {
        btn.classList.toggle('is-marked', marked);
        btn.setAttribute('aria-pressed', marked ? 'true' : 'false');
        btn.setAttribute('aria-label', marked ? 'Remover favorito da seleção' : 'Marcar favorito sem informar caixas');
      });
    }
    function setMarked(cod, on) {
      if (!MARKS_ENABLED) return;
      const c = String(cod);
      if (on) markSet.add(c);
      else markSet.delete(c);
      saveMarks();
      syncSelectionRowUi(c);
      renderPedido();
      updateCartFab();
      if (filterQtyOnly) applySearch(document.getElementById('search').value);
    }
    function toggleMark(cod) {
      setMarked(cod, !isMarked(cod));
    }
    function renderMarkButtonHtml(cod, marked) {
      const fill = marked ? 'currentColor' : 'none';
      return '<button type="button" class="mark-btn' + (marked ? ' is-marked' : '') + '" data-cod="' + esc(String(cod)) + '" aria-pressed="' + (marked ? 'true' : 'false') + '" aria-label="' + (marked ? 'Remover favorito da seleção' : 'Marcar favorito sem informar caixas') + '" title="Favorito (sem caixas)">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + fill + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>';
    }
    function setQty(cod, val) {
      const n = Math.max(0, Math.floor(Number(val) || 0));
      if (n > 0) qtyMap[String(cod)] = n;
      else delete qtyMap[String(cod)];
      localStorage.setItem(QTY_KEY, JSON.stringify(qtyMap));
      syncSelectionRowUi(cod);
      document.querySelectorAll('.qty-input[data-cod="' + cod + '"]').forEach((input) => {
        if (document.activeElement !== input) input.value = n || '';
      });
      updateModelRowCalcs(cod);
      renderPedido();
      updateCartFab();
      if (filterQtyOnly) applySearch(document.getElementById('search').value);
    }
    function clearAllQty() {
      const hasQty = Object.keys(qtyMap).length > 0
        || [...document.querySelectorAll('.qty-input')].some((el) => Number(el.value) > 0)
        || (MARKS_ENABLED && markSet.size > 0);
      if (!hasQty) return;
      const msg = LIKES_ENABLED
        ? 'Zera as quantidades de ' + QTY_LABEL_PL + ' no pedido. Suas curtidas no catálogo continuam salvas para comparar modelos.'
        : MARKS_ENABLED
          ? 'Favoritos ♥ e quantidades de ' + QTY_LABEL_PL + ' serão removidos do pedido.'
          : 'Todas as quantidades de ' + QTY_LABEL_PL + ' serão zeradas.';
      openCatalogConfirm({
        title: 'Limpar seleção do pedido?',
        message: msg,
        confirmLabel: 'Limpar pedido',
        cancelLabel: 'Manter',
      }).then((ok) => {
        if (!ok) return;
        clearAllQtyConfirmed();
      });
    }
    function clearAllQtyConfirmed() {
      qtyMap = {};
      localStorage.removeItem(QTY_KEY);
      if (MARKS_ENABLED) {
        markSet = new Set();
        localStorage.removeItem(MARK_KEY);
      }
      document.querySelectorAll('.qty-input').forEach((input) => {
        input.value = '';
      });
      document.querySelectorAll('.model-row').forEach((row) => {
        row.dataset.qty = '0';
        row.dataset.marked = '0';
        row.classList.remove('has-qty', 'has-mark', 'has-selection');
        row.querySelector('.model-col-m2') && (row.querySelector('.model-col-m2').textContent = '');
        row.querySelector('.model-col-cx') && (row.querySelector('.model-col-cx').textContent = '');
        row.querySelector('.model-col-peso') && (row.querySelector('.model-col-peso').textContent = '');
        row.querySelector('.model-col-sub') && (row.querySelector('.model-col-sub').textContent = '');
        row.querySelector('.catalog-card-spec-peso') && (row.querySelector('.catalog-card-spec-peso').textContent = '—');
      });
      document.querySelectorAll('.catalog-card.model-row').forEach((row) => {
        if (row.dataset.cod) updateModelRowCalcs(row.dataset.cod);
      });
      renderPedido();
      updateCartFab();
      if (filterQtyOnly) applySearch(document.getElementById('search').value);
      if (typeof savaneVitrineRenderDock === 'function') savaneVitrineRenderDock();
    }
    function visibleQtyInputs() {
      return [...document.querySelectorAll('#catalogo ' + catalogRowSelector() + ':not(.hidden) .qty-input')];
    }
    function visibleRows() {
      return [...document.querySelectorAll('#catalogo ' + catalogRowSelector() + ':not(.hidden)')];
    }
    function clearQtyFocusRows() {
      document.querySelectorAll('.model-row.qty-focus-row').forEach((r) => r.classList.remove('qty-focus-row'));
    }
    function focusQtyInput(input, { select = true } = {}) {
      if (!input) return;
      let el = input.parentElement;
      while (el) {
        if (el.tagName === 'DETAILS' && !el.open) el.open = true;
        el = el.parentElement;
      }
      clearQtyFocusRows();
      input.closest('.model-row')?.classList.add('qty-focus-row');
      input.focus({ preventScroll: true });
      if (select) input.select();
      input.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function moveQtyFocus(input, delta) {
      const list = visibleQtyInputs();
      const idx = list.indexOf(input);
      if (idx < 0 || !list.length) return;
      let nextIdx = idx + delta;
      if (nextIdx < 0) nextIdx = list.length - 1;
      else if (nextIdx >= list.length) nextIdx = 0;
      focusQtyInput(list[nextIdx]);
    }
    function saveAndMoveQtyFocus(input, delta) {
      if (!input) return;
      setQty(input.dataset.cod, input.value);
      moveQtyFocus(input, delta);
    }
    function handleQtyKeyboardNav(e) {
      if (window.matchMedia('(max-width: 720px)').matches) return;
      const input = e.target.closest('.qty-input');
      if (!input) return;
      let delta = 0;
      if (e.key === 'Tab') {
        e.preventDefault();
        delta = e.shiftKey ? -1 : 1;
      } else if (e.key === 'Enter') {
        e.preventDefault();
        delta = e.shiftKey ? -1 : 1;
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        delta = 1;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        delta = -1;
      } else {
        return;
      }
      saveAndMoveQtyFocus(input, delta);
    }
    function startQtyEntry() {
      dom.allDetails.forEach((d) => { d.open = true; });
      applySearch(document.getElementById('search').value);
      const rows = visibleRows();
      const empty = rows.find((r) => !getQty(r.dataset.cod));
      const target = empty || rows[0];
      if (!target) return;
      focusQtyInput(target.querySelector('.qty-input'));
    }
    function syncBodyScrollLock() {
      const locked = pedidoOpen
        || pedidoPdfSheetOpen
        || document.getElementById('lightbox')?.classList.contains('open')
        || document.getElementById('filter-preco-overlay')?.classList.contains('open');
      document.body.style.overflow = locked ? 'hidden' : '';
    }
    function fmtKg(v) {
      if (v == null || v === '') return '—';
      return fmtDecimal(v, 1) + ' kg';
    }
    function parseM2Caixa(item) {
      if (item.m2_por_caixa) return Number(item.m2_por_caixa);
      const m = String(item.unidade || item.descricao || '').match(/CX\\s*([\\d,]+)\\s*M2/i) || String(item.descricao || '').match(/([\\d,]+)\\s*M2/i);
      return m ? Number(m[1].replace(',', '.')) : null;
    }
    function itemEmbalagem(item) {
      const m2cx = parseM2Caixa(item);
      const cxpl = item.caixas_por_palete ? Number(item.caixas_por_palete) : null;
      const m2pl = item.m2_por_palete ? Number(item.m2_por_palete) : (m2cx && cxpl ? Math.round(m2cx * cxpl * 100) / 100 : null);
      let pesoPl = item.peso_kg_palete ? Number(item.peso_kg_palete) : null;
      let pesoCx = item.peso_kg_caixa ? Number(item.peso_kg_caixa) : null;
      if (!pesoPl && pesoCx && cxpl) {
        pesoPl = Math.round(pesoCx * cxpl * 10) / 10;
      }
      const KG_ESTIMADO_POR_M2 = 19;
      if (!pesoCx && m2cx) {
        pesoCx = Math.round(m2cx * KG_ESTIMADO_POR_M2 * 10) / 10;
      }
      if (!pesoPl && m2pl) {
        pesoPl = Math.round(m2pl * KG_ESTIMADO_POR_M2 * 10) / 10;
      }
      return { m2cx, cxpl, m2pl, pesoPl, pesoCx };
    }
    function itemM2Unit(item) {
      if (QTY_UNIT === 'palete') {
        const { m2pl } = itemEmbalagem(item);
        return m2pl;
      }
      return parseM2Caixa(item);
    }
    function itemM2Total(item, qty) {
      const m2unit = itemM2Unit(item);
      if (!qty || !m2unit) return null;
      return Math.round(qty * m2unit * 100) / 100;
    }
    function itemPesoUnit(item) {
      if (QTY_UNIT !== 'palete') return null;
      const { pesoPl } = itemEmbalagem(item);
      return pesoPl;
    }
    function itemPesoTotal(item, qty) {
      const pesoUnit = itemPesoUnit(item);
      if (!qty || !pesoUnit) return null;
      return Math.round(qty * pesoUnit * 10) / 10;
    }
    function itemCaixasTotal(item, qty) {
      if (!qty) return null;
      if (QTY_UNIT === 'palete') {
        const { cxpl } = itemEmbalagem(item);
        if (!cxpl) return null;
        return qty * cxpl;
      }
      return qty;
    }
    function itemSubtotal(item, qty) {
      const m2tot = itemM2Total(item, qty);
      const preco = precoEfetivo(item.preco_m2);
      if (!qty || !m2tot || !preco) return null;
      return Math.round(m2tot * preco * 100) / 100;
    }
    function fmtAreaKey(fmt) {
      const m = String(fmt || '').match(/(\\d+)\\s*x\\s*(\\d+)/i);
      if (!m) return Number.MAX_SAFE_INTEGER;
      return Number(m[1]) * Number(m[2]);
    }
    function compareFormato(a, b) {
      const fa = fmtAreaKey(a);
      const fb = fmtAreaKey(b);
      if (fa !== fb) return fa - fb;
      return String(a || '').localeCompare(String(b || ''), 'pt-BR');
    }
    function itemTitulo(item) {
      if (CATALOG_SKIN === 'pagleve') {
        return item.formigres_titulo || item.catalogo_nome_modelo || item.modelo || item.descricao || '';
      }
      if (CATALOG_SKIN === 'rocha' || CATALOG_SKIN === 'alfagres') {
        const raw =
          item.catalogo_nome_modelo || item.formigres_titulo || item.descricao || '';
        return String(raw).replace(/\s*·\s*\d+\s*[x×]\s*\d+\s*$/i, '').trim() || raw;
      }
      return item.formigres_titulo || item.descricao || '';
    }
    function referenciaRochaprimeErpCliente(descricao) {
      const raw = String(descricao || '');
      if (!/ROCHAPRIME|ROCHAMAXX|ROCHAFORTE/i.test(raw)) return '';
      const m = raw.match(/\\b(PR|R)(\\d{3,})\\b/i);
      if (!m) return '';
      return (m[1] + m[2]).toUpperCase();
    }
    function referenciaRochaprimeCatalogoCliente(descricao) {
      const erp = referenciaRochaprimeErpCliente(descricao);
      if (!erp) return '';
      const m = erp.match(/^(PR|R)(\\d+)$/i);
      if (!m) return erp;
      let digits = m[2];
      if (digits.length >= 5 && digits.endsWith('1')) digits = digits.slice(0, -1);
      return (m[1] + digits).toUpperCase();
    }
    function pagLeveBuscaExtra(item) {
      if (CATALOG_SKIN !== 'pagleve') return '';
      let extra = String(item.descricao_erp || '');
      const erp = referenciaRochaprimeErpCliente(extra);
      const cat = referenciaRochaprimeCatalogoCliente(extra);
      if (cat && erp && cat !== erp) extra += ' ' + cat;
      return extra;
    }
    function compareItensFormatoNome(a, b) {
      const byFmt = compareFormato(a.formato, b.formato);
      if (byFmt !== 0) return byFmt;
      return itemTitulo(a).localeCompare(itemTitulo(b), 'pt-BR');
    }
    function sortItemList(items) {
      return [...items].sort((a, b) => itemTitulo(a).localeCompare(itemTitulo(b), 'pt-BR'));
    }
    function sortAcabKeys(keys) {
      const order = CFG.acabOrder || [];
      return [...keys].sort((a, b) => {
        const ia = order.indexOf(a); const ib = order.indexOf(b);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1; if (ib >= 0) return 1;
        return a.localeCompare(b, 'pt-BR');
      });
    }
    function pedidoItens() {
      return CATALOGO.itens
        .map((item) => ({
          item,
          qty: getQty(item.codigo_tintao),
          marked: isMarked(item.codigo_tintao),
        }))
        .filter((x) => x.qty > 0 || (MARKS_ENABLED && x.marked))
        .sort((a, b) => compareItensFormatoNome(a.item, b.item));
    }
    function fmtPedidoQtyCell(qty, marked) {
      if (qty > 0) return String(qty);
      if (marked) return '<span class="pedido-qty-fav" title="Só favorito — informe caixas depois">—</span>';
      return '—';
    }
    function tipoKey(item) {
      if (item.linha === 'polida') return 'polida';
      if (item.linha === 'retificada' && item.subtipo === 'lisa') {
        return item.variante_lisa ? 'lisa_' + item.variante_lisa : 'lisa';
      }
      return item.subtipo || 'outros';
    }
    function acabKey(item) {
      const label = String(item.acabamento_label || '').trim();
      if (label) return label;
      const a = String(item.formigres_acabamento || '').trim();
      return a || 'Sem acabamento';
    }
    function nestPolidaInRetificada() {
      return !!CFG.polidaDentroRetificada;
    }
    function gabrielaColecaoCatalog() {
      return CATALOG_SKIN === 'gabriela';
    }
    function gabrielaColecaoSlug(item) {
      const slug = String(item.colecao_slug || '').trim();
      if (slug) return slug;
      const name = String(item.colecao || item.marca_nome || 'gabriella').trim();
      return name.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    function catalogLinhaKey(item) {
      if (gabrielaColecaoCatalog()) return gabrielaColecaoSlug(item);
      const linha = item.linha || 'desconhecida';
      if (!nestPolidaInRetificada()) return linha;
      if (linha === 'polida') return 'retificada';
      const acabNorm = String(acabKey(item)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (acabNorm === 'polido' || acabNorm === 'polida') return 'retificada';
      const blob = (String(item.descricao_erp || item.descricao) + ' ' + item.formigres_titulo + ' ' + item.formigres_acabamento).toUpperCase();
      if (linha !== 'bold' && (/\bRT\s*POLIDO\b|\bPOLIDO\b/.test(blob))) return 'retificada';
      return linha;
    }
    function catalogAcabKey(item) {
      if (nestPolidaInRetificada() && (item.linha === 'polida' || /^polid/i.test(String(acabKey(item)).normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) {
        const cur = acabKey(item);
        if (/^polid/i.test(String(cur).normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return cur;
        return 'Polido';
      }
      return acabKey(item);
    }
    const PEI_USO_CLASSES = ['LA', 'LB', 'LC', 'LD', 'LE', 'LCI', 'LEI'];
    function normPagLeveBlob(s) {
      return String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
    }
    function isPeiUsoClasse(token) {
      const t = String(token || '').trim().toUpperCase().replace(/^PEI\\s+/, '');
      return PEI_USO_CLASSES.indexOf(t) >= 0;
    }
    function inferTexturaBlobPagLeve(blob) {
      if (/\\bantiderrap/.test(blob) || /\\bgranilh/.test(blob)) return 'antiderrapante';
      if (/\\bsemiderrap/.test(blob) || /\\bprotetiva\\b/.test(blob) || /\\baderente\\b/.test(blob) || /\\bgotej/.test(blob) || /\\bmre\\b/.test(blob)) {
        return 'semiderrapante';
      }
      if (/\\bmate\\b/.test(blob) || /\\bacetinad/.test(blob)) return 'mate';
      if (/\\bbrilh/.test(blob) || /\\besmalt/.test(blob)) return 'brilhante';
      if (/\\bpolid/.test(blob) || /\\brt\\s*polid/.test(blob)) return 'polido';
      return '';
    }
    function catalogTexturaGrupo(item) {
      if (CATALOG_SKIN !== 'pagleve') return catalogAcabKey(item);
      const rawLabel = String(item.acabamento_label || item.formigres_acabamento || '').trim();
      const label = isPeiUsoClasse(rawLabel) ? '' : normPagLeveBlob(rawLabel);
      const blob = normPagLeveBlob(
        (item.descricao_erp || item.descricao || '') + ' ' + (item.formigres_titulo || '') + ' ' + (item.rotulo || '') + ' ' + (item.subtipo || ''),
      );
      const inferred = !label ? inferTexturaBlobPagLeve(blob) : '';
      if (
        label.includes('antiderrap') || label.includes('granilh')
        || item.subtipo === 'antiderrapante' || inferred === 'antiderrapante'
      ) return 'Antiderrapante';
      if (
        label.includes('semiderrap') || item.subtipo === 'semiderrapante'
        || label.includes('protetiva') || label.includes('aderente')
        || label.includes('gotej')
        || /\\bmre\\b/.test(blob) || inferred === 'semiderrapante'
      ) return 'Semiderrapante · Protetiva · MRE';
      if (label.includes('mate') || label.includes('acetinad') || inferred === 'mate') return 'Mate · Acetinado';
      if (label.includes('brilh') || label.includes('esmalt') || inferred === 'brilhante') return 'Brilhante · Esmaltado';
      if (label.includes('polid') || item.linha === 'polida' || item.subtipo === 'polida' || inferred === 'polido') return 'Polido';
      if (rawLabel && !isPeiUsoClasse(rawLabel)) return 'Outros';
      return 'Outros';
    }
    function pagLeveMarcaKey(item) {
      const m = String(item.marca_nome || '').trim();
      return m || '__sem_marca__';
    }
    function pagLeveMarcaLabel(key) {
      return key === '__sem_marca__' ? 'Sem marca' : key;
    }
    function grupoLabelFormato(key) {
      return 'Formato ' + key;
    }
    function pagLeveAgrupamentoPlano() {
      return CATALOG_SKIN === 'pagleve' && groupBy === 'acabamento-formato';
    }
    /** Catálogos B2B facet (sidebar): lista só por formato — textura só no filtro, rótulo do fabricante. */
    function b2bFacetCatalogoSoFormato() {
      return typeof b2bFacetFiltersEnabled === 'function' && b2bFacetFiltersEnabled();
    }
    function sortGruposNivel1(keys) {
      if (groupBy === 'formato-acabamento' || pagLeveAgrupamentoPlano() || b2bFacetCatalogoSoFormato()) {
        return [...keys].sort(compareFormato);
      }
      return sortAcabKeys(keys);
    }
    function buildTree(itens) {
      const tree = {};
      if (gabrielaColecaoCatalog()) {
        for (const item of itens) {
          const col = catalogLinhaKey(item);
          tree[col] ??= {};
          tree[col]['__all__'] ??= [];
          tree[col]['__all__'].push(item);
        }
        for (const col of Object.keys(tree)) {
          tree[col]['__all__'] = sortItemList(tree[col]['__all__']);
        }
        return tree;
      }
      if (b2bFacetCatalogoSoFormato()) {
        for (const item of itens) {
          const linha = catalogLinhaKey(item);
          const fmt = item.formato || '—';
          tree[linha] ??= {};
          tree[linha][fmt] ??= [];
          tree[linha][fmt].push(item);
        }
        for (const linha of Object.keys(tree)) {
          for (const fmt of Object.keys(tree[linha])) {
            tree[linha][fmt] = sortItemList(tree[linha][fmt]);
          }
        }
        return tree;
      }
      if (pagLeveAgrupamentoPlano()) {
        for (const item of itens) {
          const linha = catalogLinhaKey(item);
          const fmt = item.formato || '—';
          tree[linha] ??= {};
          tree[linha][fmt] ??= [];
          tree[linha][fmt].push(item);
        }
        for (const linha of Object.keys(tree)) {
          for (const fmt of Object.keys(tree[linha])) {
            tree[linha][fmt] = sortItemList(tree[linha][fmt]);
          }
        }
        return tree;
      }
      if (groupBy === 'formato-acabamento') {
        for (const item of itens) {
          const linha = catalogLinhaKey(item);
          const fmt = item.formato || '—';
          const acab = catalogAcabKey(item);
          tree[linha] ??= {};
          tree[linha][fmt] ??= {};
          tree[linha][fmt][acab] ??= [];
          tree[linha][fmt][acab].push(item);
        }
        for (const linha of Object.keys(tree)) {
          for (const fmt of Object.keys(tree[linha])) {
            for (const acab of Object.keys(tree[linha][fmt])) {
              tree[linha][fmt][acab] = sortItemList(tree[linha][fmt][acab]);
            }
          }
        }
        return tree;
      }
      for (const item of itens) {
        const linha = catalogLinhaKey(item);
        const acab = catalogAcabKey(item);
        const formato = item.formato || '—';
        tree[linha] ??= {};
        tree[linha][acab] ??= {};
        tree[linha][acab][formato] ??= [];
        tree[linha][acab][formato].push(item);
      }
      for (const linha of Object.keys(tree)) {
        for (const acab of Object.keys(tree[linha])) {
          for (const formato of Object.keys(tree[linha][acab])) {
            tree[linha][acab][formato] = sortItemList(tree[linha][acab][formato]);
          }
        }
      }
      return tree;
    }
    function fmtPorPaleteText(item) {
      const emb = itemEmbalagem(item);
      const m2unit = itemM2Unit(item);
      const parts = [];
      if (emb.cxpl) parts.push(emb.cxpl + ' cx/pl');
      if (m2unit) parts.push(fmtDecimal(m2unit) + ' m²/pl');
      return parts.length ? parts.join(' · ') : '—';
    }
    function updateModelRowCalcs(cod) {
      if (!IS_B2B_CATALOG && CATALOG_SKIN !== 'pagleve') return;
      const item = itemsByCode.get(String(cod));
      if (!item) return;
      const qty = getQty(cod);
      const m2tot = qty ? itemM2Total(item, qty) : null;
      const cxTot = qty ? itemCaixasTotal(item, qty) : null;
      const pesoTot = qty ? itemPesoTotal(item, qty) : null;
      const sub = qty ? itemSubtotal(item, qty) : null;
      document.querySelectorAll(modelRowSelectorForCod(cod)).forEach((row) => {
        const setCell = (sel, text) => {
          const el = row.querySelector(sel);
          if (el) el.textContent = text;
        };
        if (row.classList.contains('catalog-card')) {
          const m2Lbl = m2tot != null ? fmtDecimal(m2tot) : '—';
          const m2LblLong = m2tot != null ? fmtDecimal(m2tot) + ' m²' : '—';
          const pesoLbl = pesoTot != null ? fmtKg(pesoTot) : '—';
          setCell('.catalog-card-qty-m2', m2LblLong);
          setCell('.catalog-card-spec-m2', m2Lbl);
          setCell('.catalog-card-spec-cx', cxTot != null ? fmtDecimal(cxTot, 0) : '—');
          setCell('.catalog-card-spec-peso', pesoLbl);
          setCell('.catalog-card-spec-sub', sub != null ? fmtMoney(sub) : '—');
          setCell('.pagleve-card-m2hint', m2tot ? fmtDecimal(m2tot) + ' m²' : '—');
          setCell('.model-col-sub', sub ? fmtMoney(sub) : '—');
          setCell('.model-col-cx', cxTot ? fmtDecimal(cxTot, 0) : '—');
          setCell('.model-col-peso', pesoLbl);
        } else {
          setCell('.model-col-m2', m2tot ? fmtDecimal(m2tot) : '');
          setCell('.model-col-cx', cxTot ? fmtDecimal(cxTot, 0) : '');
          setCell('.model-col-peso', pesoTot ? fmtKg(pesoTot) : '');
          setCell('.model-col-sub', sub ? fmtMoney(sub) : '');
        }
      });
    }
    function fmtEmbalagemText(item) {
      const emb = itemEmbalagem(item);
      if (QTY_UNIT === 'palete') {
        const parts = [];
        if (emb.cxpl) parts.push(emb.cxpl + ' cx/pl');
        if (emb.m2pl) parts.push(fmtDecimal(emb.m2pl) + ' m²/pl');
        if (emb.pesoPl) parts.push(fmtDecimal(emb.pesoPl, 1) + ' kg/pl');
        return parts.length ? parts.join(' · ') : '—';
      }
      const m2cx = parseM2Caixa(item);
      if (m2cx) return fmtDecimal(m2cx) + ' m²/cx';
      const un = String(item.unidade || '').trim();
      return un || '—';
    }
    function catalogUrlLooksCejatelStudioFace(url) {
      return /_F[C]?\\d+_T\\d+/i.test(String(url || ''));
    }
    function catalogGalleryHasCejatelStudioFaces(item) {
      if (CATALOG_SKIN !== 'cejatel' || !item) return false;
      const imgs = Array.isArray(item.imagens) ? item.imagens : [];
      return imgs.some((im) => im?.url && catalogUrlLooksCejatelStudioFace(im.url));
    }
    function catalogCejatelSceneFaceMarkedAsAmbiente(item, imOrUrl) {
      if (!catalogGalleryHasCejatelStudioFaces(item)) return false;
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u || catalogUrlLooksCejatelStudioFace(u)) return false;
      if (im.tipo !== 'face') return false;
      return true;
    }
    function catalogUrlLooksAmbiente(url) {
      const u = String(url || '').toLowerCase();
      if (!u) return false;
      if (
        u.includes('/ambients/') ||
        u.includes('/ambient/') ||
        u.includes('imgamb') ||
        u.includes('-amb.') ||
        u.includes('ambiente')
      ) {
        return true;
      }
      if (u.includes('cena-') || u.includes('cena_')) return true;
      return false;
    }
    function catalogImageLooksAmbiente(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || catalogUrlLooksAmbiente(u)) return true;
      return catalogCejatelSceneFaceMarkedAsAmbiente(item, im);
    }
    function getGaleriaSortRank(im, item) {
      const t = String(im?.tipo || '').toLowerCase();
      const u = String(im?.url || '');
      if (catalogImageLooksAmbiente(item, im)) return 100;
      if (t === 'principal') return 0;
      if (t === 'face' || t === 'detalhe' || t === 'piso' || t === 'showcase' || t === 'aplicacao') return 10;
      if (!catalogUrlLooksAmbiente(u)) return 10;
      return 50;
    }
    function getGaleria(item) {
      const imgs = Array.isArray(item.imagens) ? item.imagens.filter((i) => i && i.url) : [];
      if (imgs.length) {
        return imgs.slice().sort((a, b) => {
          const ra = getGaleriaSortRank(a, item);
          const rb = getGaleriaSortRank(b, item);
          if (ra !== rb) return ra - rb;
          return 0;
        });
      }
      return item.imagem_url ? [{ url: item.imagem_url, tipo: 'principal' }] : [];
    }
    function galeriaUrlKey(url) {
      const raw = String(url || '').trim();
      if (!raw) return '';
      try {
        return new URL(raw, location.href).pathname;
      } catch {
        return raw.split('?')[0].split('#')[0];
      }
    }
    function galeriaIndexForUrl(imagens, urlHint) {
      if (!Array.isArray(imagens) || !imagens.length) return -1;
      const key = galeriaUrlKey(urlHint);
      if (!key) return -1;
      return imagens.findIndex((im) => galeriaUrlKey(im?.url) === key);
    }
    function galeriaOpenIndexForItem(item, imagens, urlHint) {
      const gal = imagens?.length ? imagens : item ? getGaleria(item) : [];
      if (!gal.length) return 0;
      if (urlHint) {
        const byHint = galeriaIndexForUrl(gal, urlHint);
        if (byHint >= 0) return byHint;
      }
      if (item && typeof catalogExhibitImageForItem === 'function') {
        const exhibit = catalogExhibitImageForItem(item, gal[0]?.url || item.imagem_url || '');
        const byExhibit = galeriaIndexForUrl(gal, exhibit);
        if (byExhibit >= 0) return byExhibit;
      }
      const nonAmb = gal.findIndex((im) => im && !catalogImageLooksAmbiente(item, im));
      return nonAmb >= 0 ? nonAmb : 0;
    }
    function gemeasSearchText(item) {
      if (!item.gemeas || !item.gemeas.length) return '';
      return item.gemeas.map((g) => [g.marca, g.referencia, g.codigo].join(' ')).join(' ');
    }
    function catalogPeiUso(item) {
      const p = String(item.pei_uso || '').trim().toUpperCase();
      if (p) return p;
      const ref = String(item.referencia || '').trim().toUpperCase();
      const m = ref.match(/PEI\\s+(LEI|LCI|LA|LB|LC|LD|LE)\\b/) || ref.match(/^\\b(LEI|LCI|LA|LB|LC|LD|LE)\\b$/);
      return m ? m[1] : '';
    }
    function modelResistencia(item) {
      if (CATALOG_SKIN === 'pagleve') {
        const u = catalogPeiUso(item);
        return u ? ('PEI ' + u) : '';
      }
      const r = String(item.referencia || '').trim();
      return r && r !== '—' ? r : '';
    }
    function renderResistenciaBold(item) {
      const resist = modelResistencia(item);
      return resist ? '<strong class="pedido-meta-resist">' + esc(resist) + '</strong> ' : '';
    }
    function b2bFacetCardSkins() {
      return (
        CATALOG_SKIN === 'arielle' ||
        CATALOG_SKIN === 'savane' ||
        CATALOG_SKIN === 'rocha' ||
        CATALOG_SKIN === 'formigres' ||
        CATALOG_SKIN === 'alfagres' ||
        CATALOG_SKIN === 'cejatel' ||
        CATALOG_SKIN === 'gabriela'
      );
    }
    function b2bFormatoDisplay(item) {
      const f = String(item.formato || '—').trim();
      if (!f || f === '—') return '—';
      var out = '';
      for (var i = 0; i < f.length; i++) {
        var c = f.charAt(i);
        if (c === '.') out += ',';
        else if (c === 'x' || c === 'X') out += '\u00d7';
        else out += c;
      }
      return out;
    }
    function catalogUsoCodesFromItem(item) {
      const peiNum = String(item.pei_uso || '').trim();
      if (/^[1-5]$/.test(peiNum)) return [peiNum];
      const raw = String(item.pei_uso || item.local_uso || item.filter_uso || '').trim().toUpperCase();
      const found = raw.match(/\\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\\b/g);
      if (found?.length) return [...new Set(found)];
      if (/^[A-Z]{2,3}$/.test(raw)) return [raw];
      return [];
    }
    function catalogUsoCodeFromItem(item) {
      const codes = catalogUsoCodesFromItem(item);
      return codes[0] || '';
    }
    function catalogTexturaBadgeLabel(item) {
      if (!b2bFacetCardSkins()) return '';
      if (CATALOG_SKIN === 'alfagres') {
        const chip = String(item.textura_chip_label || '').trim();
        if (chip) return chip;
        const linha = String(item.textura_label || item.linha_label || '').trim();
        const acab = String(item.acabamento_label || item.formigres_acabamento || '').trim();
        if (linha && acab && linha.toLowerCase() !== acab.toLowerCase()) return linha + ' · ' + acab;
        return linha || acab;
      }
      if (CATALOG_SKIN === 'savane') {
        const tip = String(item.tipologia || item.textura_fabricante || '').trim();
        if (tip) return tip;
      }
      if (CATALOG_SKIN === 'gabriela') {
        const tip = String(item.tipologia || item.textura_label || '').trim();
        if (tip) return tip;
        const acab = String(item.acabamento_label || item.formigres_acabamento || '').trim();
        if (acab && !/^bold$/i.test(acab) && !/^retificad/i.test(acab)) return acab;
      }
      const lbl = String(item.textura_label || '').trim();
      if (lbl) return lbl;
      const fab = String(item.textura_fabricante || '').trim();
      if (fab) return fab;
      if (CATALOG_SKIN === 'alfagres') return '';
      return String(item.acabamento_label || item.formigres_acabamento || '').trim();
    }
    function renderAlfagresAcabamentoBadge(item) {
      return '';
    }
    function catalogLinhaBadgeLabel(item) {
      if (CATALOG_SKIN === 'rocha') {
        const lbl = String(item.linha_label || '').trim();
        return lbl && lbl.toLowerCase() !== 'outros' ? lbl : '';
      }
      const l = String(item.linha || '').toLowerCase();
      if (l === 'bold') return 'BOLD';
      if (l === 'retificada' || l === 'polida') return 'RET';
      return '';
    }
    function renderFormatoBadge(item) {
      return '<span class="pedido-meta-formato">' + esc(b2bFormatoDisplay(item)) + '</span>';
    }
    function renderLinhaBadge(item) {
      const lbl = catalogLinhaBadgeLabel(item);
      if (!lbl) return '';
      const tip = lbl === 'BOLD' ? 'Linha Bold' : 'Linha retificada';
      return '<strong class="pedido-meta-linha-text" title="' + esc(tip) + '">' + esc(lbl) + '</strong>';
    }
    function catalogUsoSquareTitle(code) {
      if (!code) return '';
      if (
        (CATALOG_SKIN === 'arielle' || (typeof CARMELO_MARCA_CATALOG !== 'undefined' && CARMELO_MARCA_CATALOG))
        && CARMELO_LOCAL_USO_LABELS[code]
      ) {
        return CARMELO_LOCAL_USO_LABELS[code];
      }
      if (typeof SAVANE_FILTER_META !== 'undefined' && SAVANE_FILTER_META?.usos) {
        const hit = SAVANE_FILTER_META.usos.find((u) => String(u.id) === String(code) || String(u.id).toUpperCase() === String(code).toUpperCase());
        if (hit?.detail) return hit.detail;
        if (hit?.label) return hit.label;
      }
      if (CATALOG_SKIN === 'alfagres' && /^[1-5]$/.test(String(code))) {
        return 'Classe ' + code + ' — local de uso Alfagrês';
      }
      return 'Local de uso ' + code;
    }
    function renderUsoCodeSquare(item) {
      if (!b2bFacetCardSkins()) return '';
      const codes =
        CATALOG_SKIN === 'gabriela' || CATALOG_SKIN === 'rocha' || CATALOG_SKIN === 'formigres'
          ? catalogUsoCodesFromItem(item)
          : catalogUsoCodeFromItem(item)
            ? [catalogUsoCodeFromItem(item)]
            : [];
      if (!codes.length) return '';
      return codes
        .map(
          (code) =>
            '<span class="pedido-meta-uso-sq" title="' +
            esc(catalogUsoSquareTitle(code)) +
            '">' +
            esc(code) +
            '</span>',
        )
        .join('');
    }
    function catalogFacetTextureBadgeTitle(item) {
      const raw = CATALOG_SKIN === 'savane'
        ? (item.tipologia || item.textura_fabricante || '')
        : CATALOG_SKIN === 'gabriela'
          ? (item.tipologia || item.textura_label || item.acabamento_label || item.formigres_acabamento || '')
          : CATALOG_SKIN === 'alfagres'
            ? (item.textura_chip_label || item.textura_label || item.linha_label || '')
            : (item.textura_fabricante || item.textura_label || '');
      const noun = CATALOG_SKIN === 'savane'
        ? 'Tipologia'
        : CATALOG_SKIN === 'gabriela'
          ? 'Acabamento'
          : CATALOG_SKIN === 'alfagres'
            ? 'Textura e acabamento'
            : 'Textura / superfície';
      return raw ? (noun + ' — ' + raw) : (noun + ' — especificação de fábrica');
    }
    function renderTexturaBadge(item) {
      const label = catalogTexturaBadgeLabel(item);
      if (!label) return '';
      const chipCls =
        CATALOG_SKIN === 'alfagres' ? ' pedido-meta-textura catalog-textura-badge' : ' pedido-meta-textura';
      return (
        '<span class="' +
        chipCls.trim() +
        '" title="' +
        esc(catalogFacetTextureBadgeTitle(item)) +
        '">' +
        esc(label) +
        '</span>'
      );
    }
    function renderMarcaNomeBadge(item) {
      if (CATALOG_SKIN !== 'cejatel' || !CEJATEL_CONSOLIDADO) return '';
      const m = String(item.marca_nome || '').trim();
      if (!m) return '';
      return '<span class="pedido-meta-marca" title="Linha / marca">' + esc(m) + '</span>';
    }
    function renderAlfagresCardSpecBlock(item) {
      const fmt = renderFormatoBadge(item);
      const uso = renderUsoCodeSquare(item);
      const tex = renderTexturaBadge(item);
      if (!fmt && !uso && !tex) return '';
      const usoSlot = uso || '<span class="pedido-meta-uso-sq catalog-card-alfagres-uso-ph" aria-hidden="true">&nbsp;</span>';
      return (
        '<div class="catalog-card-alfagres-spec" aria-label="Formato, local de uso e textura">' +
        '<div class="catalog-card-alfagres-fmt-uso">' +
        '<div class="catalog-card-alfagres-fmt">' +
        fmt +
        '</div>' +
        '<div class="catalog-card-alfagres-uso">' +
        usoSlot +
        '</div>' +
        '</div>' +
        (tex ? '<div class="catalog-card-alfagres-textura-row">' + tex + '</div>' : '') +
        '</div>'
      );
    }
    function renderCatalogCardBadgeRow(item) {
      if (!b2bFacetCardSkins()) return '';
      if (CATALOG_SKIN === 'alfagres') return renderAlfagresCardSpecBlock(item);
      const parts = [
        renderMarcaNomeBadge(item),
        renderFormatoBadge(item),
        renderLinhaBadge(item),
        renderUsoCodeSquare(item),
        renderTexturaBadge(item),
        renderAlfagresAcabamentoBadge(item),
      ].filter(Boolean);
      if (!parts.length) return '';
      const texWord = CATALOG_SKIN === 'savane' ? 'tipologia' : 'textura';
      return (
        '<div class="catalog-card-badge-row" aria-label="Formato, linha, uso e ' + texWord + '">' +
        parts.join('') +
        '</div>'
      );
    }
    /** Código que o representante usa no lançamento — por marca (nunca id interno P38 / «tintão»). */
    function alfagresCodigoModelo(item) {
      if (!item) return '';
      const idPart = String(item.formigres_id || item.codigo_tintao || '')
        .split(':')[0]
        .trim();
      if (/^(\\d{2,6})$/.test(idPart)) return idPart;
      const m = String(item.produto_url || '').match(/\\/produto\\/([^/]+)\\/?/i);
      const slug = m ? m[1].trim() : '';
      if (/^(\\d{2,6})$/.test(slug)) return slug;
      return idPart || slug || '';
    }
    function catalogCodigoFabricante(item) {
      if (!item) return '';
      if (CATALOG_SKIN === 'alfagres') {
        return alfagresCodigoModelo(item);
      }
      if (CATALOG_SKIN === 'savane') {
        return String(item.referencia || '').trim();
      }
      if (CATALOG_SKIN === 'rocha') {
        const ref = String(item.referencia || '').trim();
        if (/^\d{5,}$/.test(ref)) return ref;
        const fromUrl = String(item.produto_url || '').match(/[?&]c=(\d{5,})/)?.[1] || '';
        return fromUrl;
      }
      if (CATALOG_SKIN === 'formigres') {
        return String(item.formigres_id || '').trim();
      }
      if (CATALOG_SKIN === 'arielle' || CATALOG_SKIN === 'cejatel') {
        return String(item.referencia || item.formigres_id || '').trim();
      }
      if (b2bFacetCardSkins()) {
        return String(item.referencia || item.formigres_id || '').trim();
      }
      return String(item.codigo_tintao || '').trim();
    }
    function renderGabriellaCatalogMeta(item) {
      const col = String(item.colecao || item.marca_nome || '').trim();
      if (!col) return '';
      return '<span class="catalog-meta-colecao" title="Coleção / linha">' + esc(col) + '</span>';
    }
    function renderFabricanteCatalogMeta(item) {
      if (CATALOG_SKIN === 'alfagres') {
        const code = alfagresCodigoModelo(item);
        if (!code) return '';
        return (
          '<span class="catalog-meta-fabricante catalog-meta-alfagres-cod" title="Código do modelo Alfagrês (site / pedido)">Cód. ' +
          esc(code) +
          '</span>'
        );
      }
      if (CATALOG_SKIN === 'gabriela') return renderGabriellaCatalogMeta(item);
      if (CATALOG_SKIN === 'rocha') {
        const ref = catalogCodigoFabricante(item);
        if (!ref) return '';
        return (
          '<span class="catalog-meta-fabricante catalog-meta-ref-rocha" title="Referência Grupo Rocha (pedido / PDF)">Ref. ' +
          esc(ref) +
          '</span>'
        );
      }
      const code = catalogCodigoFabricante(item);
      if (!code) return '';
      const titulo = itemTitulo(item);
      if (code === titulo) return '';
      return '<span class="catalog-meta-fabricante" title="Código do fabricante para o pedido / PDF">' + esc(code) + '</span>';
    }
    function renderB2bCardMetaParts(item, cod) {
      const codStr = cod != null ? cod : item.codigo_tintao;
      if (b2bFacetCardSkins()) {
        const fab = renderFabricanteCatalogMeta(item);
        return fab ? [fab] : [];
      }
      return [
        '<span class="catalog-meta-cod">#' + esc(codStr) + '</span>',
        '<span class="catalog-meta-part">' + esc(item.formato || '—') + '</span>',
      ];
    }
    function renderItemMetaHtml(item, cod) {
      const codStr = cod != null ? cod : item.codigo_tintao;
      if (b2bFacetCardSkins()) {
        return renderFabricanteCatalogMeta(item);
      }
      const parts = ['#' + esc(codStr)];
      if (!item.gemeas || item.gemeas.length < 2) {
        if (item.marca_nome) parts.push(esc(item.marca_nome));
      }
      parts.push(esc(item.formato || '—'));
      return renderResistenciaBold(item) + parts.join(' · ');
    }
    function catalogCodigoFabricanteByInterno(codigoInterno) {
      const item = itemsByCode && itemsByCode.get(String(codigoInterno));
      return item ? catalogCodigoFabricante(item) : '';
    }
    function renderGemeasMarcasLine(item, kind) {
      const g = item.gemeas;
      if (!g || g.length < 2) return '';
      const parts = g.map((row) => {
        if (b2bFacetCardSkins()) {
          const fab = catalogCodigoFabricanteByInterno(row.codigo) || String(row.codigo || '');
          return esc(fab) + ' · ' + esc(row.marca);
        }
        return '#' + esc(row.codigo) + ' ' + esc(row.marca);
      });
      const pdf = kind === 'pdf';
      const cls = pdf ? 'print-pedido-item-gemeas' : 'pedido-row-gemeas';
      return '<div class="' + cls + '">' + parts.join(' · ') + '</div>';
    }
    function renderGemeasTrigger(item, cod) {
      const g = item.gemeas;
      if (!g || g.length < 2) return '';
      const n = g.length;
      const tip = 'Mesmo modelo em ' + n + ' marcas — toque para ver códigos';
      return '<button type="button" class="model-gemeas-badge model-gemeas-trigger" data-cod="' + esc(cod) + '" aria-expanded="false" aria-controls="gemeas-panel-' + esc(cod) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + n + '</button>';
    }
    function renderGemeasDetailInner(item) {
      const g = item.gemeas;
      if (!g || g.length < 2) return '';
      const cod = item.codigo_tintao;
      const rows = g.map((row) => {
        const isCurrent = String(row.codigo) === String(cod);
        const codCell = b2bFacetCardSkins()
          ? esc(catalogCodigoFabricanteByInterno(row.codigo) || row.codigo || '—')
          : '#' + esc(row.codigo);
        return '<tr class="' + (isCurrent ? 'gemeas-row-current' : '') + '">' +
          '<td class="gemeas-col-marca">' + esc(row.marca) + '</td>' +
          '<td class="gemeas-col-cod">' + codCell + '</td></tr>';
      }).join('');
      return '<div class="model-gemeas-wrap">' +
        '<p class="model-gemeas-caption">Mesmo modelo nestas marcas</p>' +
        '<table class="model-gemeas-table"><thead><tr><th>Marca</th><th>Código</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>';
    }
    function renderGemeasDetailRow(item, cod) {
      const inner = renderGemeasDetailInner(item);
      if (!inner) return '';
      return '<tr class="model-gemeas-detail hidden" data-gemeas-for="' + esc(cod) + '">' +
        '<td colspan="9">' + inner + '</td></tr>';
    }
    function renderGemeasDetailCard(item, cod) {
      const inner = renderGemeasDetailInner(item);
      if (!inner) return '';
      return '<div class="model-gemeas-detail model-gemeas-detail-card hidden" data-gemeas-for="' + esc(cod) + '">' +
        inner + '</div>';
    }
    function toggleGemeasPanel(cod) {
      const panels = document.querySelectorAll('.model-gemeas-detail[data-gemeas-for="' + cod + '"]');
      const btn = document.querySelector('.model-gemeas-trigger[data-cod="' + cod + '"]');
      if (!panels.length) return;
      const wasHidden = [...panels].every((p) => p.classList.contains('hidden'));
      if (wasHidden) closeAllGemeasPanels();
      const isOpen = wasHidden;
      panels.forEach((panel) => panel.classList.toggle('hidden', !isOpen));
      if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
    function closeAllGemeasPanels() {
      document.querySelectorAll('.model-gemeas-detail:not(.hidden)').forEach((el) => el.classList.add('hidden'));
      document.querySelectorAll('.model-gemeas-trigger[aria-expanded="true"]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
    }
    function migrateHiddenTwinQty() {
      if (!IS_B2B_CATALOG) return;
      let changed = false;
      for (const item of CATALOGO.itens) {
        if (!item.gemeas || item.gemeas.length < 2) continue;
        const canonical = String(item.codigo_tintao);
        for (const g of item.gemeas) {
          const cod = String(g.codigo);
          if (cod === canonical) continue;
          const q = Number(qtyMap[cod] || 0);
          if (q > 0) {
            qtyMap[canonical] = (Number(qtyMap[canonical] || 0) || 0) + q;
            delete qtyMap[cod];
            changed = true;
          }
        }
      }
      if (changed) localStorage.setItem(QTY_KEY, JSON.stringify(qtyMap));
    }
    function renderTableRow(item) {
      const imgs = getGaleria(item);
      const img = imgs[0]?.url || item.imagem_url || '';
      const titulo = itemTitulo(item);
      const cod = item.codigo_tintao;
      const qty = getQty(cod);
      const pack = fmtEmbalagemText(item);
      const warn = item.match_status !== 'encontrado' ? ' <span class="badge warn">sem match</span>' : '';
      if (IS_B2B_CATALOG) {
        const foto = img
          ? renderCatalogCardThumb(item, cod, titulo, imgs, img)
          : '<span class="thumb-empty">—</span>';
        const m2tot = qty ? itemM2Total(item, qty) : null;
        const cxTot = qty ? itemCaixasTotal(item, qty) : null;
        const pesoTot = qty ? itemPesoTotal(item, qty) : null;
        const sub = qty ? itemSubtotal(item, qty) : null;
        const rowMeta = renderItemMetaHtml(item, cod);
        const gemeasMarcasHtml = renderGemeasMarcasLine(item, 'catalog');
        const gemeasTrigger = renderGemeasTrigger(item, cod);
        const searchExtra = gemeasSearchText(item);
        const resistSearch = modelResistencia(item);
        const porPalete = fmtPorPaleteText(item);
        const titleHtml = gemeasTrigger
          ? '<span class="pedido-row-title-line"><span class="pedido-row-title catalog-title-versalete">' + esc(titulo) + '</span>' + gemeasTrigger + '</span>'
          : '<span class="pedido-row-title catalog-title-versalete">' + esc(titulo) + '</span>';
        const texturaSearch =
          CATALOG_SKIN === 'arielle' || CATALOG_SKIN === 'cejatel'
            ? (' ' + catalogTexturaBadgeLabel(item))
            : '';
        const searchCod = b2bFacetCardSkins() ? (catalogCodigoFabricante(item) || cod) : cod;
        return '<tr class="model-row' + (qty > 0 ? ' has-qty' : '') + '" data-cod="' + esc(cod) + '" data-search="' + esc(normalize((titulo + texturaSearch + ' ' + pagLeveBuscaExtra(item) + ' ' + item.formigres_acabamento + ' ' + item.formato + ' ' + formatSearchBlob(item.formato) + ' ' + searchCod + ' ' + pack + ' ' + resistSearch + ' ' + searchExtra))) + '" data-qty="' + qty + '"' + (typeof savaneDataAttrs === 'function' ? savaneDataAttrs(item) : '') + '>' +
          '<td class="pedido-col-foto col-foto">' + foto + '</td>' +
          '<td class="pedido-col-modelo col-modelo">' + titleHtml + warn + gemeasMarcasHtml + '<div class="pedido-row-meta">' + rowMeta + '</div></td>' +
          '<td class="pedido-col-qty col-qty">' +
            '<input type="number" class="qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" tabindex="0" value="' + (qty || '') + '" data-cod="' + esc(cod) + '" aria-label="' + esc(QTY_LABEL) + '" placeholder="" />' +
          '</td>' +
          '<td class="pedido-col-num model-col-m2">' + (m2tot ? fmtDecimal(m2tot) : '') + '</td>' +
          '<td class="pedido-col-num model-col-cx">' + (cxTot ? fmtDecimal(cxTot, 0) : '') + '</td>' +
          '<td class="pedido-col-num pedido-col-peso model-col-peso">' + (pesoTot ? fmtKg(pesoTot) : '') + '</td>' +
          '<td class="pedido-col-emb">' + esc(porPalete) + '</td>' +
          '<td class="pedido-col-num pedido-col-preco col-preco' + (hasDescontoAtivo() ? ' has-desc' : '') + '">' + fmtPrecoHtml(item.preco_m2) + '</td>' +
          '<td class="pedido-col-num col-subtotal model-col-sub">' + (sub ? esc(fmtMoney(sub)) : '') + '</td></tr>';
      }
      const foto = img
        ? '<button type="button" class="thumb-btn' + (imgs.length > 1 ? ' has-gallery' : '') + '" tabindex="-1" data-cod="' + esc(cod) + '" data-title="' + esc(titulo) + '" title="Ver fotos"><img src="' + esc(img) + '" alt="" loading="lazy" />' + (imgs.length > 1 ? '<span class="thumb-more" aria-hidden="true">▦</span>' : '') + '</button>'
        : '<span class="thumb-empty">—</span>';
      const marcaGrupoCols = CATALOG_SKIN === 'pagleve'
        ? '<td class="col-marca" title="' + esc(item.marca_nome || '') + '">' + esc(item.marca_nome || '—') + '</td>' +
          '<td class="col-grupo" title="' + esc(item.fabricante_grupo || '') + '">' + esc(item.fabricante_grupo || '—') + '</td>'
        : '';
      const marcaGrupoMobile = CATALOG_SKIN === 'pagleve'
        ? esc(item.marca_nome || '—') + ' · ' + esc(item.fabricante_grupo || '—') + ' · '
        : '';
      const metaMobile = '<div class="model-meta-mobile">' + marcaGrupoMobile + esc(pack) + ' · ' + fmtPrecoHtml(item.preco_m2) + '</div>';
      const searchBlob = (titulo + ' ' + pagLeveBuscaExtra(item) + ' ' + item.formigres_acabamento + ' ' + item.formato + ' ' + cod + ' ' + pack + ' ' + (item.marca_nome || '') + ' ' + (item.fabricante_grupo || '')).toLowerCase();
      const marked = isMarked(cod);
      const selected = qty > 0 || marked;
      const pagLeveAttrs = CATALOG_SKIN === 'pagleve'
        ? ' data-textura="' + esc(catalogTexturaGrupo(item)) + '" data-pei-uso="' + esc(catalogPeiUso(item)) + '"'
        : '';
      const heartCol = CATALOG_SKIN === 'pagleve'
        ? '<td class="col-sel">' + renderMarkButtonHtml(cod, marked) + '</td>'
        : '';
      return '<tr class="model-row' + (qty > 0 ? ' has-qty' : '') + (marked ? ' has-mark' : '') + (selected ? ' has-selection' : '') + '" data-cod="' + esc(cod) + '" data-search="' + esc(searchBlob) + '" data-qty="' + qty + '" data-marked="' + (marked ? '1' : '0') + '"' + pagLeveAttrs + '>' +
        '<td class="col-foto">' + foto + '</td>' +
        '<td class="col-modelo"><strong>' + esc(titulo) + '</strong>' + warn + '<br><small style="color:var(--muted)">#' + esc(cod) + '</small>' + metaMobile + '</td>' +
        marcaGrupoCols +
        '<td class="col-pack">' + esc(pack) + '</td>' +
        '<td class="col-preco' + (hasDescontoAtivo() ? ' has-desc' : '') + '">' + fmtPrecoHtml(item.preco_m2) + '</td>' +
        heartCol +
        '<td class="col-qty">' +
        '<input type="number" class="qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" tabindex="0" value="' + (qty || '') + '" data-cod="' + esc(cod) + '" aria-label="' + esc(QTY_LABEL) + '" placeholder="0" />' +
        '</td></tr>';
    }
    function formigresItemSearchKey(item, cod, pack, titulo, extra) {
      const fabCod = b2bFacetCardSkins() ? catalogCodigoFabricante(item) : '';
      const resistSearch = b2bFacetCardSkins() ? '' : modelResistencia(item);
      const fmtBlob = formatSearchBlob(item.formato);
      const codeSearch = fabCod || cod;
      return normalize(titulo + ' ' + pagLeveBuscaExtra(item) + ' ' + item.formigres_acabamento + ' ' + item.formato + ' ' + fmtBlob + ' ' + codeSearch + ' ' + pack + ' ' + resistSearch + ' ' + (extra || ''));
    }
    function formatSearchBlob(fmt) {
      const raw = String(fmt || '').trim();
      if (!raw) return '';
      const m = raw.match(/(\\d+)\\s*[x×X]\\s*(\\d+)/i);
      if (!m) return raw;
      const a = m[1];
      const b = m[2];
      return [a + 'x' + b, a + ' x ' + b, a + '×' + b, 'formato ' + a + 'x' + b].join(' ');
    }
    function searchTermsFromQuery(termRaw) {
      const term = normalize(String(termRaw || '').trim());
      if (!term) return [];
      const terms = new Set([term]);
      terms.add(term.replace(/(\\d+)\\s*[x×]\\s*(\\d+)/gi, (_, a, b) => a + 'x' + b));
      const re = /(\\d+)\\s*[x×X]\\s*(\\d+)/gi;
      let match;
      while ((match = re.exec(String(termRaw || ''))) !== null) {
        terms.add(normalize(match[1] + 'x' + match[2]));
      }
      return [...terms].filter(Boolean);
    }
    function rowMatchesSearch(row, terms) {
      if (!terms.length) return true;
      const hay = normalize((row.dataset.search || '') + ' ' + (row.textContent || ''));
      return terms.some((t) => hay.includes(t));
    }
    function catalogFormatoSides(fmt) {
      const raw = String(fmt || '').trim();
      const m = raw.match(/(\\d+(?:[.,]\\d+)?)\\s*[x×X]\\s*(\\d+(?:[.,]\\d+)?)/i);
      if (!m) return null;
      const w = parseFloat(m[1].replace(',', '.'));
      const h = parseFloat(m[2].replace(',', '.'));
      if (!w || !h) return null;
      return { w, h };
    }
    function catalogFormatoAspectRatio(fmt) {
      const sides = catalogFormatoSides(fmt);
      if (!sides) return '';
      return sides.w + ' / ' + sides.h;
    }
    /** Moldura do thumb: Alfagrês fotografa a face com o lado maior na horizontal (ex. 31×60 → 60/31). */
    function catalogFormatoIsRuler(fmtRaw) {
      const sides = catalogFormatoSides(fmtRaw);
      if (!sides) return false;
      const ratio = Math.max(sides.w, sides.h) / Math.min(sides.w, sides.h);
      const m = String(fmtRaw || '').toLowerCase().match(/(\d+[,.]?\d*)\s*[x×]\s*(\d+[,.]?\d*)/i);
      const fmtKey = m ? m[1].replace(',', '.') + 'x' + m[2].replace(',', '.') : '';
      const rulerFmt = { '27x113': 1, '18x113': 1, '56x113': 1 };
      return ratio > 3 || Object.prototype.hasOwnProperty.call(rulerFmt, fmtKey);
    }
    function catalogThumbDisplayAspect(fmtRaw) {
      const sides = catalogFormatoSides(fmtRaw);
      if (!sides) return '';
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      if (major / minor <= 1.12) return '';
      return major + ' / ' + minor;
    }
    function catalogExhibitImageForItem(item, fallback) {
      const urls = [];
      const push = (u) => {
        const s = String(u || '').trim();
        if (s && !urls.includes(s) && !catalogImageLooksAmbiente(item, s)) urls.push(s);
      };
      const gal = item && (typeof getGaleria === 'function' ? getGaleria(item) : item.imagens);
      if (Array.isArray(gal)) {
        gal.forEach((im) => {
          if (!im || catalogImageLooksAmbiente(item, im)) return;
          push(im.url);
        });
      }
      push(fallback);
      if (!urls.length && item && item.imagem_url && !catalogImageLooksAmbiente(item, item.imagem_url)) {
        push(item.imagem_url);
      }
      const scoreUrl = (u) => {
        const x = String(u || '').toLowerCase();
        if (!x) return -999;
        if (catalogImageLooksAmbiente(item, u)) return -999;
        if (x.includes('-f1-') || x.includes('f1-')) return 90;
        if (x.includes('-site-')) return 55;
        if (x.includes('-baixa-')) return 40;
        if (x.includes('_original')) return 5;
        if (x.startsWith('data:image/')) return -80;
        return 20;
      };
      const ranked = urls.map((url) => ({ url, score: scoreUrl(url) })).sort((a, b) => b.score - a.score);
      const best = ranked[0];
      if (best && best.score > 0 && !best.url.includes('_original')) return best.url;
      const orig = urls.find((u) => u.includes('_original') && !u.includes('/ambients/'));
      if (orig) return orig;
      if (item && item.thumb_card_src) return String(item.thumb_card_src);
      return best ? best.url : String(fallback || '');
    }
    function catalogThumbFixRulerLandscapeImgs(root) {
      catalogBindThumbWindowImgs(root);
    }
    function catalogFormatoIsSquareish(fmt) {
      const sides = catalogFormatoSides(fmt);
      if (!sides) return false;
      const ratio = sides.w / sides.h;
      return ratio >= 0.88 && ratio <= 1.12;
    }
    function catalogFormatoRawFromItem(item) {
      const fields = [
        item?.formato,
        item?.formato_label,
        item?.dimensao,
        item?.formigres_titulo,
        item?.descricao,
      ];
      for (const f of fields) {
        if (catalogFormatoSides(f)) return String(f);
      }
      return String(item?.formato || item?.formato_label || item?.dimensao || '');
    }
    function catalogThumbFormatForItem(item) {
      if (!b2bFacetCardSkins()) return { cls: '', style: '' };
      const fmtRaw = catalogFormatoRawFromItem(item);
      if (catalogFormatoIsSquareish(fmtRaw)) {
        return { cls: ' catalog-card-thumb-square', style: '' };
      }
      const fmtAspect =
        catalogThumbDisplayAspect(fmtRaw) ||
        catalogThumbDisplayAspect(item?.formato_label) ||
        catalogThumbDisplayAspect(item?.dimensao) ||
        '';
      if (fmtAspect) {
        const rulerCls = catalogFormatoIsRuler(fmtRaw) ? ' catalog-card-thumb-ruler' : '';
        return {
          cls: ' catalog-card-thumb-formato' + rulerCls,
          style: ' style="--thumb-aspect: ' + fmtAspect + ';"',
        };
      }
      return { cls: '', style: '' };
    }
    function renderCatalogCardThumb(item, cod, titulo, imgs, img) {
      const fmt = catalogThumbFormatForItem(item);
      const fmtCls = fmt.cls;
      const fmtStyle = fmt.style;
      if (!img) {
        return '<span class="pedido-card-thumb pedido-card-thumb-empty' + fmtCls + '"' + fmtStyle + ' aria-hidden="true">—</span>';
      }
      const fmtRaw = catalogFormatoRawFromItem(item);
      const cardSrc =
        fmt.cls.indexOf('catalog-card-thumb-square') >= 0 && img
          ? img
          : catalogExhibitImageForItem(item, img);
      const thumbShadow = B2B_THUMB_SHADOW && CATALOG_SKIN !== 'alfagres';
      const thumbCls = 'pedido-card-thumb' + (thumbShadow ? ' pedido-card-thumb-shadow' : '');
      return '<button type="button" class="thumb-btn catalog-card-thumb-btn' + fmtCls + (imgs.length > 1 ? ' has-gallery' : '') + '"' + fmtStyle + ' data-catalog-fmt="' + esc(fmtRaw) + '" tabindex="-1" data-cod="' + esc(cod) + '" data-title="' + esc(titulo) + '" title="Ver fotos"><img class="' + thumbCls + '" src="' + esc(cardSrc) + '" alt="" loading="lazy" />' + (imgs.length > 1 ? '<span class="thumb-more" aria-hidden="true">▦</span>' : '') + '</button>';
    }
    function renderCatalogCardQtyEdit(cod, qty, m2tot) {
      return '<div class="pedido-card-qty catalog-card-qty-edit">' +
        '<span class="catalog-card-qty-label">' + esc(QTY_LABEL) + '</span>' +
        '<input type="number" class="qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" tabindex="0" value="' + (qty || '') + '" data-cod="' + esc(cod) + '" aria-label="' + esc(QTY_LABEL) + '" placeholder="" />' +
        '<span class="pedido-card-qty-sub catalog-card-qty-m2">' + esc(m2tot ? fmtDecimal(m2tot) + ' m²' : '—') + '</span>' +
      '</div>';
    }
    function renderCatalogCardPagLeve(item) {
      const imgs = getGaleria(item);
      const img = imgs[0]?.url || item.imagem_url || '';
      const titulo = itemTitulo(item);
      const cod = item.codigo_tintao;
      const qty = getQty(cod);
      const pack = fmtEmbalagemText(item);
      const marked = isMarked(cod);
      const m2tot = qty ? itemM2Total(item, qty) : null;
      const warn = item.match_status !== 'encontrado' ? ' <span class="badge warn">sem match</span>' : '';
      const thumb = renderCatalogCardThumb(item, cod, titulo, imgs, img);
      const searchBlob = (titulo + ' ' + pagLeveBuscaExtra(item) + ' ' + item.formigres_acabamento + ' ' + item.formato + ' ' + cod + ' ' + pack + ' ' + (item.marca_nome || '') + ' ' + (item.fabricante_grupo || '')).toLowerCase();
      const pagLeveAttrs = ' data-textura="' + esc(catalogTexturaGrupo(item)) + '" data-pei-uso="' + esc(catalogPeiUso(item)) + '"';
      const metaLines = esc(item.marca_nome || '—') + ' · ' + esc(item.fabricante_grupo || '—') + '<br>' + esc(pack);
      const precoHtml = '<div class="pagleve-card-preco">' + fmtPrecoHtml(item.preco_m2) + '</div>';
      return '<article class="catalog-card catalog-card-pagleve model-row' + (qty > 0 ? ' has-qty' : '') + (marked ? ' has-mark' : '') + ((qty > 0 || marked) ? ' has-selection' : '') + '" data-cod="' + esc(cod) + '" data-search="' + esc(searchBlob) + '" data-qty="' + qty + '" data-marked="' + (marked ? '1' : '0') + '"' + pagLeveAttrs + '>' +
        '<div class="pagleve-card-grid">' +
          '<div class="pagleve-card-slot-foto">' + thumb + '</div>' +
          '<div class="pagleve-card-slot-body">' +
            '<div class="pagleve-card-title">' + esc(titulo) + warn + '</div>' +
            '<div class="pagleve-card-code">#' + esc(cod) + '</div>' +
            '<div class="pagleve-card-meta">' + metaLines + precoHtml + '</div>' +
          '</div>' +
          '<div class="pagleve-card-slot-qty">' +
            '<div class="pagleve-card-qty-stack">' +
              '<span class="pagleve-card-qty-label">' + esc(QTY_LABEL) + '</span>' +
              '<input type="number" class="qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" tabindex="0" value="' + (qty || '') + '" data-cod="' + esc(cod) + '" aria-label="' + esc(QTY_LABEL) + '" placeholder="0" />' +
              '<span class="pagleve-card-m2hint catalog-card-qty-m2">' + esc(m2tot ? fmtDecimal(m2tot) + ' m²' : '—') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="pagleve-card-slot-heart">' + renderMarkButtonHtml(cod, marked) + '</div>' +
        '</div></article>';
    }
    function renderB2bCatalogCardMeta(item, cod) {
      return renderB2bCardMetaParts(item, cod)
        .join('<span class="meta-sep" aria-hidden="true">·</span>');
    }
    function renderCarmeloCatalogMeta(item, cod) {
      if (CATALOG_SKIN === 'gabriela') return renderGabriellaCatalogMeta(item);
      if (b2bFacetCardSkins()) return renderFabricanteCatalogMeta(item);
      const parts = renderB2bCardMetaParts(item, cod);
      if (item.acabamento_label && !catalogTexturaBadgeLabel(item)) {
        parts.push('<span class="catalog-meta-part">' + esc(item.acabamento_label) + '</span>');
      }
      return renderResistenciaBold(item) + parts.join(' · ');
    }
    function pedidoPdfThumbSlotHtml(imgSrc) {
      if (!imgSrc) {
        return '<span class="pedido-card-thumb-slot" aria-hidden="true"><span class="pedido-card-thumb pedido-card-thumb-empty">—</span></span>';
      }
      return '<span class="pedido-card-thumb-slot"><img class="pedido-card-thumb" src="' + esc(imgSrc) + '" alt="" /></span>';
    }
    function renderCatalogCardThumbPdf(img, thumbs, item) {
      const imgSrc = pdfImgSrcForPrint(img, thumbs, item);
      return pedidoPdfThumbSlotHtml(imgSrc);
    }
    function renderCatalogCardCarmelo(item, opts) {
      opts = opts || {};
      const imgs = getGaleria(item);
      const img = imgs[0]?.url || item.imagem_url || '';
      const titulo = itemTitulo(item);
      const cod = item.codigo_tintao;
      const qty = opts.qty != null ? Number(opts.qty) || 0 : getQty(cod);
      const pack = fmtEmbalagemText(item);
      const m2tot = qty ? itemM2Total(item, qty) : null;
      const cxTot = qty ? itemCaixasTotal(item, qty) : null;
      const sub =
        opts.sub != null ? opts.sub : qty ? itemSubtotal(item, qty) : null;
      const gemeasTrigger = opts.pdf ? '' : renderGemeasTrigger(item, cod);
      const searchExtra = gemeasSearchText(item);
      const warn = item.match_status !== 'encontrado' ? ' <span class="badge warn">sem match</span>' : '';
      const thumb = opts.pdf
        ? renderCatalogCardThumbPdf(img, opts.thumbs, item)
        : renderCatalogCardThumb(item, cod, titulo, imgs, img);
      const titleCls = 'pedido-card-title pedido-card-hero catalog-title-versalete';
      const titleLine = gemeasTrigger
        ? '<span class="pedido-row-title-line"><span class="' + titleCls + '">' + esc(titulo) + '</span>' + gemeasTrigger + '</span>' + warn
        : '<div class="' + titleCls + '">' + esc(titulo) + warn + '</div>';
      const qtyInput = opts.pdf
        ? esc(String(qty || 0))
        : '<input type="number" class="qty-input catalog-card-spec-qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" tabindex="0" value="' +
          (qty || '') +
          '" data-cod="' +
          esc(cod) +
          '" aria-label="' +
          esc(QTY_LABEL) +
          '" placeholder="0" />';
      const pesoTot = qty ? itemPesoTotal(item, qty) : null;
      const specCells = [
        { label: 'Preço/m²', preco: true, html: fmtPrecoHtml(item.preco_m2, opts.pdf ? { pdf: true } : null) },
        { label: QTY_LABEL, qty: true, html: qtyInput },
        { label: 'm²', text: m2tot ? fmtDecimal(m2tot) : '—', valueClass: 'catalog-card-spec-m2' },
        { label: 'Caixas', text: cxTot ? fmtDecimal(cxTot, 0) : '—', valueClass: 'catalog-card-spec-cx' },
      ];
      if (QTY_UNIT === 'palete') {
        specCells.push({
          label: 'Peso',
          text: pesoTot ? fmtKg(pesoTot) : '—',
          valueClass: 'catalog-card-spec-peso',
        });
      }
      specCells.push({
        label: 'Total',
        text: sub != null ? fmtMoney(sub) : '—',
        valueClass: 'catalog-card-spec-sub',
      });
      const spec = renderPedidoSpecTable(specCells, { pdf: !!opts.pdf });
      const carmeloMeta = renderCarmeloCatalogMeta(item, cod);
      const gemeasLine = renderGemeasMarcasLine(item, 'catalog');
      const embHint =
        CATALOG_SKIN === 'gabriela' ? '' : '<p class="catalog-card-emb-hint">' + esc(fmtPorPaleteText(item)) + '</p>';
      const metaInner = (gemeasLine || carmeloMeta)
        ? gemeasLine + (carmeloMeta ? '<div class="pedido-card-meta">' + carmeloMeta + '</div>' : '')
        : '';
      const metaBlock = metaInner || embHint ? '<div class="catalog-card-meta-block">' + metaInner + embHint + '</div>' : '';
      const head =
        '<div class="pedido-card-head catalog-card-head-carmelo">' +
        thumb +
        '<div class="pedido-card-desc catalog-card-desc-carmelo">' +
        '<div class="catalog-card-text-col">' +
        titleLine +
        '<div class="catalog-card-spec-block">' + renderCatalogCardBadgeRow(item) + '</div>' +
        metaBlock +
        '</div></div></div>';
      return (
        '<article class="catalog-card catalog-card-b2b catalog-card-carmelo pedido-card model-row' +
        (qty > 0 ? ' has-qty' : '') +
        '" data-cod="' +
        esc(cod) +
        '" data-search="' +
        esc(formigresItemSearchKey(item, cod, pack, titulo, searchExtra)) +
        '" data-qty="' +
        qty +
        '"' +
        (typeof savaneDataAttrs === 'function' ? savaneDataAttrs(item) : '') +
        '><div class="pedido-card-layout">' +
        head +
        spec +
        '</div></article>'
      );
    }
    /** Card mobile B2B — Formigres mantém layout compacto; Carmelo usa cart. */
    function renderCatalogCardFormigres(item) {
      if (
        (typeof B2B_RICH_CARD !== 'undefined' && B2B_RICH_CARD) ||
        (typeof CARMELO_MARCA_CATALOG !== 'undefined' && CARMELO_MARCA_CATALOG)
      ) {
        return renderCatalogCardCarmelo(item);
      }
      const imgs = getGaleria(item);
      const img = imgs[0]?.url || item.imagem_url || '';
      const titulo = itemTitulo(item);
      const cod = item.codigo_tintao;
      const qty = getQty(cod);
      const pack = fmtEmbalagemText(item);
      const m2tot = qty ? itemM2Total(item, qty) : null;
      const gemeasTrigger = renderGemeasTrigger(item, cod);
      const searchExtra = gemeasSearchText(item);
      const warn = item.match_status !== 'encontrado' ? ' <span class="badge warn">sem match</span>' : '';
      const thumb = renderCatalogCardThumb(item, cod, titulo, imgs, img);
      const titleLine = gemeasTrigger
        ? '<span class="pedido-row-title-line"><span class="pedido-card-title pedido-card-hero">' + esc(titulo) + '</span>' + gemeasTrigger + '</span>' + warn
        : '<div class="pedido-card-title pedido-card-hero">' + esc(titulo) + warn + '</div>';
      const row1 = '<div class="pedido-card-head">' + thumb +
        '<div class="pedido-card-head-main">' +
          '<div class="pedido-card-desc">' +
            titleLine +
            renderCatalogCardBadgeRow(item) +
            '<div class="pedido-card-meta">' + renderB2bCatalogCardMeta(item, cod) + '</div>' +
          '</div>' +
          renderCatalogCardQtyEdit(cod, qty, m2tot) +
          '<div class="pedido-card-preco catalog-card-preco">' +
            '<span class="pedido-card-preco-val">' + fmtPrecoHtml(item.preco_m2) + '</span>' +
            '<span class="pedido-card-total-label">Preço/m²</span>' +
          '</div>' +
        '</div>' +
      '</div>';
      const gabrielaAttrs = CATALOG_SKIN === 'gabriela'
        ? ' data-filter-linha="' + esc(item.linha || '') + '" data-filter-material="' + esc(String(item.filter_material || item.subtipo || '').toLowerCase()) + '" data-filter-fmt="' + esc(item.filter_fmt || '') + '" data-pei-uso="' + esc(catalogPeiUso(item)) + '"'
        : '';
      return '<article class="catalog-card catalog-card-b2b pedido-card model-row' + (qty > 0 ? ' has-qty' : '') + '" data-cod="' + esc(cod) + '" data-search="' + esc(formigresItemSearchKey(item, cod, pack, titulo, searchExtra)) + '" data-qty="' + qty + '"' + gabrielaAttrs + (typeof savaneDataAttrs === 'function' ? savaneDataAttrs(item) : '') + '>' +
        '<div class="pedido-card-layout">' + row1 + '</div></article>';
    }
    function renderItemsTable(items) {
      if (IS_B2B_CATALOG) {
        const body = items.map((item) => {
          const cod = item.codigo_tintao;
          return renderTableRow(item) + renderGemeasDetailRow(item, cod);
        }).join('');
        const cards = items.map((item) => {
          const cod = item.codigo_tintao;
          return renderCatalogCardFormigres(item) + renderGemeasDetailCard(item, cod);
        }).join('');
        return '<div class="catalog-items">' +
          '<div class="catalog-table-wrap table-wrap"><table class="model-table catalog-pedido-table">' +
          CATALOG_TABLE_COLGROUP_HTML +
          '<thead><tr>' + CATALOG_TABLE_HEAD_HTML + '</tr></thead><tbody>' +
          body + '</tbody></table></div>' +
          '<div class="catalog-cards-wrap"><div class="catalog-cards">' + cards + '</div></div>' +
          '</div>';
      }
      const retailExtraHead = CATALOG_SKIN === 'pagleve' ? '<th class="col-marca">Marca</th><th class="col-grupo">Grupo</th>' : '';
      const retailHead = CATALOG_SKIN === 'pagleve'
        ? '<th class="col-foto">Foto</th><th class="col-modelo">Modelo</th>' + retailExtraHead + '<th class="col-pack">Embalagem</th><th class="col-preco">Preço/m²</th><th class="col-sel" title="Favorito sem caixas">♥</th><th class="col-qty">' + esc(QTY_LABEL) + '</th>'
        : '<th>Foto</th><th>Modelo</th>' + retailExtraHead + '<th>Embalagem</th><th>Preço/m²</th><th>' + esc(QTY_LABEL) + '</th>';
      const colgroup = CATALOG_SKIN === 'pagleve'
        ? '<colgroup><col class="col-foto"><col class="col-modelo"><col class="col-marca"><col class="col-grupo"><col class="col-pack"><col class="col-preco"><col class="col-sel"><col class="col-qty"></colgroup>'
        : '';
      if (CATALOG_SKIN === 'pagleve') {
        const body = items.map(renderTableRow).join('');
        const cards = items.map(renderCatalogCardPagLeve).join('');
        return '<div class="catalog-items">' +
          '<div class="catalog-table-wrap table-wrap"><table class="model-table">' + colgroup + '<thead><tr>' + retailHead + '</tr></thead><tbody>' +
          body + '</tbody></table></div>' +
          '<div class="catalog-cards-wrap"><div class="catalog-cards">' + cards + '</div></div>' +
          '</div>';
      }
      return '<div class="table-wrap"><table class="model-table">' + colgroup + '<thead><tr>' + retailHead + '</tr></thead><tbody>' +
        items.map(renderTableRow).join('') + '</tbody></table></div>';
    }
    function renderAcabamentoLeaf(acab, items) {
      const n = items.length;
      return '<details class="acc acc-acab" open><summary><span class="acc-title">' + esc(acab) + '</span><span class="acc-count" data-total="' + n + '">' + n + '</span></summary>' +
        renderItemsTable(items) + '</details>';
    }
    function renderFormatoComAcab(formato, acabMap, linha) {
      const acabs = sortAcabKeys(Object.keys(acabMap));
      const flatPolida = linha === 'polida' || (acabs.length === 1 && /^polida?$/i.test(String(acabs[0]).normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
      if (flatPolida) {
        const items = acabs.flatMap((a) => acabMap[a]);
        return renderFormato(formato, items);
      }
      const n = acabs.reduce((s, a) => s + acabMap[a].length, 0);
      return '<details class="acc acc-grupo acc-grupo-formato" open><summary><span class="acc-title">' + esc(grupoLabelFormato(formato)) + '</span><span class="acc-count" data-total="' + n + '" data-suffix="itens">' + n + ' itens</span></summary>' +
        '<div class="acc-inner">' + acabs.map((a) => renderAcabamentoLeaf(a, acabMap[a])).join('') + '</div></details>';
    }
    function renderFormato(formato, items) {
      const n = items.length;
      return '<details class="acc acc-formato" open><summary><span class="acc-title">' + esc(grupoLabelFormato(formato)) + '</span><span class="acc-count" data-total="' + n + '">' + n + '</span></summary>' +
        renderItemsTable(items) + '</details>';
    }
    function renderGrupoAcab(acab, formatosMap) {
      const formatos = Object.keys(formatosMap).sort(compareFormato);
      const n = formatos.reduce((s, f) => s + formatosMap[f].length, 0);
      return '<details class="acc acc-grupo" open><summary><span class="acc-title">' + esc(acab) + '</span><span class="acc-count" data-total="' + n + '" data-suffix="itens">' + n + ' itens</span></summary>' +
        '<div class="acc-inner">' + formatos.map((f) => renderFormato(f, formatosMap[f])).join('') + '</div></details>';
    }
    function countLinhaMap(gruposMap) {
      if (gabrielaColecaoCatalog()) {
        return Array.isArray(gruposMap['__all__']) ? gruposMap['__all__'].length : 0;
      }
      if (pagLeveAgrupamentoPlano() || b2bFacetCatalogoSoFormato()) {
        return Object.keys(gruposMap).reduce((s, f) => s + gruposMap[f].length, 0);
      }
      if (groupBy === 'formato-acabamento') {
        return Object.keys(gruposMap).reduce((s, fmt) =>
          s + Object.keys(gruposMap[fmt]).reduce((a, ac) => a + gruposMap[fmt][ac].length, 0), 0);
      }
      return Object.keys(gruposMap).reduce((s, ac) =>
        s + Object.keys(gruposMap[ac]).reduce((a, f) => a + gruposMap[ac][f].length, 0), 0);
    }
    function renderLinha(linha, gruposMap) {
      const keys = sortGruposNivel1(Object.keys(gruposMap));
      const n = countLinhaMap(gruposMap);
      const label = (CATALOGO.config?.linhaLabel?.[linha]) || linha;
      let inner;
      if (gabrielaColecaoCatalog()) {
        inner = renderItemsTable(gruposMap['__all__'] || []);
      } else if (pagLeveAgrupamentoPlano() || b2bFacetCatalogoSoFormato()) {
        inner = keys.map((f) => renderFormato(f, gruposMap[f])).join('');
      } else if (groupBy === 'formato-acabamento') {
        inner = keys.map((k) => renderFormatoComAcab(k, gruposMap[k], linha)).join('');
      } else if (linha === 'polida') {
        inner = keys.flatMap((acab) => {
          const formatos = Object.keys(gruposMap[acab]).sort(compareFormato);
          return formatos.map((f) => renderFormato(f, gruposMap[acab][f]));
        }).join('');
      } else {
        inner = keys.map((k) => renderGrupoAcab(k, gruposMap[k])).join('');
      }
      return '<details class="acc acc-linha" open><summary><span class="acc-title linha-' + esc(linha) + '">' + esc(label) + '</span><span class="acc-count" data-total="' + n + '">' + n + '</span></summary>' +
        '<div class="acc-inner">' + inner + '</div></details>';
    }
    function renderCatalogoClassicBody() {
      const cat = document.getElementById('catalogo');
      if (!cat) return;
      if (cat.dataset.savaneClassicBuilt === '1') {
        refreshDom();
        applySearch(document.getElementById('search').value);
        catalogBindThumbWindowImgs(cat);
        return;
      }
      const tree = buildTree(CATALOGO.itens);
      const order = (CATALOGO.config && CATALOGO.config.linhaOrder) || [];
      const keys = gabrielaColecaoCatalog()
        ? [...order.filter((l) => tree[l]), ...Object.keys(tree).filter((k) => !order.includes(k)).sort((a, b) => a.localeCompare(b, 'pt'))]
        : order.filter((l) => tree[l]);
      const html = keys.map((l) => renderLinha(l, tree[l])).join('');
      cat.innerHTML = html;
      cat.dataset.savaneClassicBuilt = '1';
      refreshDom();
      applySearch(document.getElementById('search').value);
      catalogBindThumbWindowImgs(cat);
    }
    function renderCatalogo() {
      if (typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT) {
        if (typeof savaneVitrineGetUiMode === 'function' && savaneVitrineGetUiMode() === 'classic') {
          renderCatalogoClassicBody();
          if (typeof savaneVitrineBootstrapMobileSearch === 'function') savaneVitrineBootstrapMobileSearch();
          return;
        }
        if (typeof savaneVitrineInit === 'function') savaneVitrineInit();
        return;
      }
      renderCatalogoClassicBody();
    }
    function catalogUsesMobileLayout() {
      if (typeof b2bCatalogViewportMobile === 'function') return b2bCatalogViewportMobile();
      return window.matchMedia('(max-width: 720px)').matches;
    }
    function catalogPrefersCardsLayout() {
      if (typeof B2B_RICH_CARD !== 'undefined' && B2B_RICH_CARD) {
        if (
          CATALOG_SKIN === 'gabriela'
          || CATALOG_SKIN === 'formigres'
          || CATALOG_SKIN === 'arielle'
          || CATALOG_SKIN === 'cejatel'
          || CATALOG_SKIN === 'rocha'
          || (typeof CARMELO_MARCA_CATALOG !== 'undefined' && CARMELO_MARCA_CATALOG)
        ) {
          return true;
        }
      }
      return catalogUsesMobileLayout();
    }
    function catalogRowSelector() {
      if (IS_B2B_CATALOG || CATALOG_SKIN === 'pagleve') {
        return catalogPrefersCardsLayout()
          ? '.catalog-cards-wrap .model-row'
          : '.catalog-table-wrap .model-row';
      }
      return '.model-row';
    }
    function modelRowSelectorForCod(cod) {
      const id = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(String(cod)) : String(cod).replace(/"/g, '\\"');
      return '.model-row[data-cod="' + id + '"]';
    }
    function catalogModelRows() {
      return [...document.querySelectorAll('#catalogo ' + catalogRowSelector())];
    }
    function accHasVisibleModelRows(acc) {
      return acc.querySelectorAll(catalogRowSelector() + ':not(.hidden)').length > 0;
    }
    function refreshDom() {
      dom.rows = catalogModelRows();
      dom.formatos = [...document.querySelectorAll('.acc-formato, .acc-grupo-formato')];
      dom.grupos = [...document.querySelectorAll('.acc-grupo, .acc-acab')];
      dom.linhas = [...document.querySelectorAll('.acc-linha')];
      dom.allDetails = [...document.querySelectorAll('details.acc')];
    }
    function normalize(s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    }
    function applySearch(termRaw) {
      const terms = searchTermsFromQuery(termRaw);
      for (const row of document.querySelectorAll('#catalogo .model-row')) {
        const cod = row.dataset.cod || '';
        const showQty = !filterQtyOnly || inSelection(cod);
        const showTerm = rowMatchesSearch(row, terms);
        const showSuperficie = !filterSuperficiesSelected.size || filterSuperficiesSelected.has(row.dataset.textura || '');
        const showPei = !filterPeiUsoSelected.size || filterPeiUsoSelected.has(row.dataset.peiUso || '');
        const showSavane = typeof savaneRowPassesFacetFilters === 'function' ? savaneRowPassesFacetFilters(row) : true;
        let showGabriela = true;
        if (CATALOG_SKIN === 'gabriela') {
          const matOk = !gabriellaFilterMaterial || row.dataset.filterMaterial === gabriellaFilterMaterial;
          const linOk = !gabriellaFilterLinha || row.dataset.filterLinha === gabriellaFilterLinha;
          const fmtOk = !gabriellaFilterFormato || row.dataset.filterFmt === gabriellaFilterFormato;
          const peiOk = !filterPeiUsoSelected.size || filterPeiUsoSelected.has(row.dataset.peiUso || '');
          showGabriela = matOk && linOk && fmtOk && peiOk;
        }
        let showPreco = true;
        if (CATALOG_SKIN === 'pagleve' && filterPrecoActive) {
          const item = itemsByCode.get(String(row.dataset.cod || ''));
          const eff = item ? precoEfetivo(item.preco_m2) : null;
          showPreco = eff != null && eff >= filterPrecoMin && eff <= filterPrecoMax;
        }
        const showLikes =
          typeof filterLikesOnly === 'undefined' || !filterLikesOnly
            ? true
            : typeof isLiked === 'function'
              ? isLiked(cod)
              : true;
        const show = showQty && showTerm && showSuperficie && showPei && showPreco && showSavane && showGabriela && showLikes;
        row.classList.toggle('hidden', !show);
        if (cod && !show) {
          document.querySelectorAll('.model-gemeas-detail[data-gemeas-for="' + cod + '"]').forEach((el) => el.classList.add('hidden'));
          document.querySelector('.model-gemeas-trigger[data-cod="' + cod + '"]')?.setAttribute('aria-expanded', 'false');
        }
      }
      dom.rows = catalogModelRows();
      for (const fmt of dom.formatos) {
        fmt.classList.toggle('hidden', !accHasVisibleModelRows(fmt));
      }
      for (const g of dom.grupos) {
        g.classList.toggle('hidden', !accHasVisibleModelRows(g));
      }
      for (const l of dom.linhas) {
        l.classList.toggle('hidden', !accHasVisibleModelRows(l));
      }
      updateModelosCount();
      updateAccordionCounts();
      if (typeof savaneFilterUpdateSidebarSummary === 'function') savaneFilterUpdateSidebarSummary();
      catalogBindThumbWindowImgs(document.getElementById('catalogo'));
    }
    function formatAccCount(visible, total, suffix) {
      if (visible === total) return suffix ? (visible + ' ' + suffix) : String(visible);
      return suffix ? (visible + ' de ' + total + ' ' + suffix) : (visible + ' de ' + total);
    }
    function updateAccordionCounts() {
      for (const acc of dom.allDetails) {
        const el = acc.querySelector(':scope > summary .acc-count[data-total]');
        if (!el) continue;
        const total = Number(el.dataset.total || 0);
        const suffix = el.dataset.suffix || '';
        const visible = acc.querySelectorAll(catalogRowSelector() + ':not(.hidden)').length;
        el.textContent = formatAccCount(visible, total, suffix);
      }
    }
    function updateModelosCount() {
      const visible = dom.rows.length
        ? dom.rows.filter((r) => !r.classList.contains('hidden')).length
        : TOTAL_MODELOS;
      const countEl = document.getElementById('stat-modelos-count');
      const labelEl = document.getElementById('stat-modelos-label');
      if (countEl) countEl.textContent = String(visible);
      if (labelEl) {
        labelEl.textContent = visible === TOTAL_MODELOS
          ? 'modelos na lista'
          : ('de ' + TOTAL_MODELOS + ' modelos');
      }
    }

    function pedidoSpecValueHtml(c, pdfGrid) {
      const val = c.html != null ? c.html : esc(c.text ?? '—');
      if (pdfGrid) {
        const cls = [
          c.preco ? ' pedido-pdf-spec-v-preco' + (hasDescontoAtivo() ? ' has-desc' : '') : '',
          c.valueClass ? ' ' + c.valueClass : '',
        ].join('');
        return '<span class="pedido-pdf-spec-v' + cls + '">' + val + '</span>';
      }
      const cls = [
        c.preco ? ' pedido-card-spec-preco' + (hasDescontoAtivo() ? ' has-desc' : '') : '',
        c.palete ? ' pedido-card-spec-palete' : '',
        c.qty ? ' pedido-card-spec-qty' : '',
        c.extraClass ? ' ' + c.extraClass : '',
      ].join('');
      const vCls = c.valueClass ? ' ' + c.valueClass : '';
      return '<span class="pedido-card-spec-v' + cls + vCls + '">' + val + '</span>';
    }
    function renderPedidoPdfSpecGrid(cells) {
      const n = cells.length;
      const colCls = n >= 6 ? 'pedido-pdf-spec-cols-6' : n === 5 ? 'pedido-pdf-spec-cols-5' : 'pedido-pdf-spec-cols-4';
      return (
        '<div class="pedido-pdf-spec ' +
        colCls +
        '" role="group">' +
        cells
          .map(
            (c) =>
              '<div class="pedido-pdf-spec-cell' +
              (c.qty ? ' pedido-pdf-spec-cell-qty' : '') +
              '"><span class="pedido-pdf-spec-l">' +
              esc(c.label) +
              '</span>' +
              pedidoSpecValueHtml(c, true) +
              '</div>',
          )
          .join('') +
        '</div>'
      );
    }
    function renderPedidoSpecTable(cells, opts) {
      if (opts && opts.pdf) {
        return renderPedidoPdfSpecGrid(cells);
      }
      const pdfFlat = opts && opts.pdf;
      if (typeof B2B_RICH_CARD !== 'undefined' && B2B_RICH_CARD && !pdfFlat) {
        return (
          '<table class="pedido-card-spec pedido-card-spec-stacked" role="presentation">' +
          '<thead><tr>' +
          cells.map((c) => '<th scope="col" class="pedido-card-spec-l">' + esc(c.label) + '</th>').join('') +
          '</tr></thead><tbody><tr>' +
          cells
            .map(
              (c) =>
                '<td class="pedido-card-spec-td' +
                (c.qty ? ' pedido-card-spec-td-qty' : '') +
                '">' +
                pedidoSpecValueHtml(c) +
                '</td>',
            )
            .join('') +
          '</tr></tbody></table>'
        );
      }
      const colN = cells.length;
      const colCls = colN >= 6 ? ' pedido-card-spec-cols-6' : colN === 5 ? ' pedido-card-spec-cols-5' : '';
      return (
        '<table class="pedido-card-spec' +
        colCls +
        '" role="presentation"><tr>' +
        cells.map((c) => '<td><span class="pedido-card-spec-l">' + esc(c.label) + '</span>' + pedidoSpecValueHtml(c) + '</td>').join('') +
        '</tr></table>'
      );
    }
    function renderPedidoCardRow1({ thumb, titulo, item, qty, marked, m2tot, sub }) {
      const qtyShort = QTY_UNIT === 'palete' ? 'pl' : 'cx';
      const qtyMain = qty > 0
        ? (qty + ' <span>' + esc(qtyShort) + '</span>')
        : (marked ? '<span class="pedido-qty-fav">♥</span> <span title="Sem caixas">fav</span>' : '—');
      return '<div class="pedido-card-head">' + thumb +
        '<div class="pedido-card-head-main">' +
          '<div class="pedido-card-desc">' +
            '<div class="pedido-card-title pedido-card-hero">' + esc(titulo) + '</div>' +
            renderGemeasMarcasLine(item, 'catalog') +
            '<div class="pedido-card-meta">' + renderItemMetaHtml(item) + '</div>' +
          '</div>' +
          '<div class="pedido-card-qty">' +
            '<span class="pedido-card-qty-main pedido-card-hero">' + qtyMain + '</span>' +
            '<span class="pedido-card-qty-sub">' + esc(m2tot ? fmtDecimal(m2tot) + ' m²' : '—') + '</span>' +
          '</div>' +
          '<div class="pedido-card-total">' +
            '<strong class="pedido-card-hero">' + esc(sub != null ? fmtMoney(sub) : '—') + '</strong>' +
            '<span class="pedido-card-total-label">Subtotal</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    }
    function renderPedidoTableRow({ item, qty, marked, img, titulo, m2unit, m2tot, pesoTot, cxTot, cxpl, sub }, thumbs, opts) {
      const qtyCell = MARKS_ENABLED ? fmtPedidoQtyCell(qty, marked) : String(qty);
      const forPdf = opts && opts.pdf;
      const emb = itemEmbalagem(item);
      const rowMeta = renderItemMetaHtml(item);
      const imgSrc = forPdf ? pdfImgSrcForPrint(img, thumbs, item) : pdfImgSrc(img, thumbs, item) || img;
      const thumbCell = forPdf
        ? (imgSrc ? pedidoPdfThumbSlotHtml(imgSrc) : '—')
        : imgSrc
          ? '<span class="thumb-window-slot pedido-card-thumb-wrap" style="width:48px;height:48px;border-radius:6px"><img class="pedido-card-thumb" src="' +
            esc(imgSrc) +
            '" alt="" loading="lazy" /></span>'
          : '—';
      const precoCell = fmtPrecoHtml(item.preco_m2, forPdf ? { pdf: true } : null);
      if (QTY_UNIT === 'palete') {
        const embParts = [];
        if (cxpl || emb.cxpl) embParts.push((cxpl || emb.cxpl) + ' cx/pl');
        if (m2unit) embParts.push(fmtDecimal(m2unit) + ' m²/pl');
        return '<tr>' +
          '<td class="pedido-col-foto">' + thumbCell + '</td>' +
          '<td class="pedido-col-modelo"><span class="pedido-row-title">' + esc(titulo) + '</span><div class="pedido-row-meta">' + rowMeta + '</div></td>' +
          '<td class="pedido-col-qty">' + qtyCell + '</td>' +
          '<td class="pedido-col-num">' + (m2tot ? fmtDecimal(m2tot) : '—') + '</td>' +
          '<td class="pedido-col-num">' + (cxTot ? fmtDecimal(cxTot, 0) : '—') + '</td>' +
          '<td class="pedido-col-num pedido-col-peso">' + (pesoTot ? fmtKg(pesoTot) : '—') + '</td>' +
          '<td class="pedido-col-emb">' + esc(embParts.length ? embParts.join(' · ') : '—') + '</td>' +
          '<td class="pedido-col-num pedido-col-preco ' + (hasDescontoAtivo() ? 'has-desc' : '') + '">' + precoCell + '</td>' +
          '<td class="pedido-col-num col-subtotal">' + esc(sub != null ? fmtMoney(sub) : '—') + '</td></tr>';
      }
      return '<tr>' +
        '<td class="pedido-col-foto">' + thumbCell + '</td>' +
        '<td class="pedido-col-modelo"><span class="pedido-row-title">' + esc(titulo) + '</span><div class="pedido-row-meta">' + rowMeta + '</div></td>' +
        '<td class="pedido-col-qty">' + qtyCell + '</td>' +
        '<td class="pedido-col-num">' + (m2unit ? fmtDecimal(m2unit) : '—') + '</td>' +
        '<td class="pedido-col-num">' + (m2tot ? fmtDecimal(m2tot) : '—') + '</td>' +
        '<td class="pedido-col-num pedido-col-preco ' + (hasDescontoAtivo() ? 'has-desc' : '') + '">' + precoCell + '</td>' +
        '<td class="pedido-col-num col-subtotal">' + esc(sub != null ? fmtMoney(sub) : '—') + '</td></tr>';
    }
    function renderPedidoSelectionCard(rowData, opts) {
      if (IS_B2B_CATALOG && typeof B2B_RICH_CARD !== 'undefined' && B2B_RICH_CARD) {
        const cardOpts = {
          pdf: opts && opts.pdf,
          thumbs: opts && opts.thumbs,
          qty: rowData.qty,
          sub: rowData.sub,
        };
        let html = renderCatalogCardCarmelo(rowData.item, cardOpts);
        if (opts && opts.pdf) {
          html = html.replace(
            'class="catalog-card catalog-card-b2b catalog-card-carmelo pedido-card model-row',
            'class="catalog-card catalog-card-b2b catalog-card-carmelo pedido-card pedido-card-pdf catalog-card-print model-row',
          );
        }
        return html;
      }
      return renderPedidoCard(rowData, opts);
    }
    function renderPedidoCardThumbSlot(item, imgSrc, forPdf, thumbs) {
      if (forPdf) return pedidoPdfThumbSlotHtml(imgSrc);
      const fmt = item ? catalogThumbFormatForItem(item) : { cls: '', style: '' };
      const fmtRaw = item ? catalogFormatoRawFromItem(item) : '';
      if (!imgSrc) {
        return (
          '<span class="pedido-card-thumb pedido-card-thumb-empty thumb-window-slot' +
          fmt.cls +
          '"' +
          fmt.style +
          ' aria-hidden="true">—</span>'
        );
      }
      return (
        '<span class="thumb-window-slot pedido-card-thumb-wrap' +
        fmt.cls +
        '"' +
        fmt.style +
        ' data-catalog-fmt="' +
        esc(fmtRaw) +
        '"><img class="pedido-card-thumb" src="' +
        esc(imgSrc) +
        '" alt="" loading="lazy" /></span>'
      );
    }
    function renderPedidoCard({ item, qty, marked, img, titulo, m2unit, m2tot, pesoUnit, pesoTot, cxTot, cxpl, sub }, opts) {
      const forPdf = opts && opts.pdf;
      const thumbs = opts && opts.thumbs;
      const imgSrc = forPdf ? (pdfImgSrcForPrint(img, thumbs, item) || '') : img;
      const thumb = renderPedidoCardThumbSlot(item, imgSrc || img, forPdf, thumbs);
      const row1 = renderPedidoCardRow1({ thumb, titulo, item, qty, marked, m2tot, sub });
      const precoOpts = forPdf ? { pdf: true } : null;
      const cardClass = 'pedido-card' + (forPdf ? ' pedido-card-pdf' : '');

      if (QTY_UNIT === 'palete') {
        const embParts = [];
        if (cxpl) embParts.push(cxpl + ' cx/pl');
        if (m2unit) embParts.push(fmtDecimal(m2unit) + ' m²/pl');
        const spec = renderPedidoSpecTable(
          [
            { label: 'Preço/m²', preco: true, html: fmtPrecoHtml(item.preco_m2, precoOpts) },
            { label: 'Caixas', text: cxTot ? fmtDecimal(cxTot, 0) : '—' },
            { label: 'Peso', peso: true, text: pesoTot ? fmtKg(pesoTot) : '—' },
            { label: 'Por palete', palete: true, text: embParts.length ? embParts.join(' · ') : '—' },
          ],
          { pdf: forPdf },
        );
        return '<article class="' + cardClass + '"><div class="pedido-card-layout">' + row1 + spec + '</div></article>';
      }

      const spec = renderPedidoSpecTable([
        { label: 'Preço/m²', preco: true, html: fmtPrecoHtml(item.preco_m2, precoOpts) },
        { label: 'm²/cx', text: m2unit ? fmtDecimal(m2unit) : '—' },
        { label: 'm² total', text: m2tot ? fmtDecimal(m2tot) : '—' },
        { label: 'Embalagem', text: fmtEmbalagemText(item) },
      ]);
      return '<article class="' + cardClass + '"><div class="pedido-card-layout">' + row1 + spec + '</div></article>';
    }
    function renderPedido() {
      const rows = pedidoItens();
      let totalQty = 0;
      let totalM2 = 0;
      let totalPeso = 0;
      let totalCaixas = 0;
      let totalValor = 0;
      const bodyRows = [];
      const cardRows = [];
      for (const { item, qty, marked } of rows) {
        const emb = itemEmbalagem(item);
        const m2unit = itemM2Unit(item);
        const m2tot = itemM2Total(item, qty);
        const pesoUnit = itemPesoUnit(item);
        const pesoTot = itemPesoTotal(item, qty);
        const cxTot = itemCaixasTotal(item, qty);
        const sub = itemSubtotal(item, qty);
        totalQty += qty;
        if (m2tot) totalM2 += m2tot;
        if (pesoTot) totalPeso += pesoTot;
        if (cxTot) totalCaixas += cxTot;
        if (sub) totalValor += sub;
        const imgs = getGaleria(item);
        const img = imgs[0]?.url || '';
        const titulo = itemTitulo(item);
        const rowData = { item, qty, marked, img, titulo, m2unit, m2tot, pesoUnit, pesoTot, cxTot, cxpl: emb.cxpl, sub };
        if (!(IS_B2B_CATALOG && B2B_RICH_CARD)) {
          bodyRows.push(renderPedidoTableRow(rowData, null, null));
        }
        cardRows.push(renderPedidoSelectionCard(rowData));
      }
      document.getElementById('pedido-body').innerHTML = bodyRows.join('');
      const pedidoCards = document.getElementById('pedido-cards');
      pedidoCards.innerHTML = cardRows.join('');
      catalogBindThumbWindowImgs(document.getElementById('pedido-panel') || document.body);
      document.getElementById('pedido-empty')?.classList.toggle('hidden', rows.length > 0);
      document.getElementById('pedido-list-wrap')?.classList.toggle('hidden', rows.length === 0);
      const caixasStat = QTY_UNIT === 'palete' && totalCaixas
        ? '<span class="stat"><strong>' + fmtDecimal(totalCaixas, 0) + '</strong> caixas</span>'
        : '';
      const pesoStat = QTY_UNIT === 'palete' && totalPeso
        ? '<span class="stat"><strong>' + fmtDecimal(totalPeso, 1) + '</strong> kg</span>'
        : '';
      document.getElementById('pedido-resumo').innerHTML = rows.length
        ? '<span class="stat"><strong>' + rows.length + '</strong> modelos</span>' +
          '<span class="stat"><strong>' + totalQty + '</strong> ' + QTY_LABEL_PL + '</span>' +
          caixasStat +
          '<span class="stat"><strong>' + fmtDecimal(totalM2) + '</strong> m²</span>' +
          pesoStat
        : '';
      const pesoTotalLine = QTY_UNIT === 'palete' && totalPeso
        ? '<p class="pedido-peso-note">Peso estimado: <strong>' + fmtKg(totalPeso) + '</strong></p>'
        : '';
      document.getElementById('pedido-total').innerHTML = rows.length
        ? '<span>Total estimado: <strong>' + fmtMoney(totalValor) + '</strong></span>' +
          pesoTotalLine +
          (hasDescontoAtivo() ? '<p class="pedido-desconto-note">' + esc(descontoNoteText()) + '</p>' : '')
        : '';
      document.getElementById('pdf-pedido-panel')?.toggleAttribute('disabled', rows.length === 0);
      updateCartFab();
    }

    function updateCartFab() {
      const rows = pedidoItens();
      let totalQty = 0;
      for (const { qty } of rows) totalQty += qty;
      const count = rows.length;
      const favOnly = rows.filter((r) => r.marked && r.qty <= 0).length;
      const badge = document.getElementById('cart-fab-badge');
      const fab = document.getElementById('cart-fab');
      if (badge) {
        badge.textContent = String(count);
        badge.dataset.count = String(count);
      }
      if (fab) {
        fab.classList.toggle('has-items', count > 0);
        let label = 'Minha seleção vazia';
        if (count) {
          label = 'Minha seleção — ' + count + ' modelos';
          if (totalQty) label += ', ' + totalQty + ' ' + QTY_LABEL_PL;
          else if (favOnly) label += ', só favoritos ♥';
        }
        fab.setAttribute('aria-label', label);
      }
      document.body.classList.toggle('has-selection', count > 0);
    }

    function openPedidoPanel() {
      pedidoOpen = true;
      document.getElementById('pedido-overlay').classList.add('open');
      renderPedido();
      syncPedidoPdfLayoutUi();
      syncBodyScrollLock();
    }

    function closePedidoPanel() {
      pedidoOpen = false;
      document.getElementById('pedido-overlay').classList.remove('open');
      syncBodyScrollLock();
    }

    function pxToMm(px) {
      return Math.ceil(Number(px || 0) * 25.4 / 96);
    }
    function printPdfLayout() {
      const mobile = pedidoPdfUsesMobileLayout();
      const pageWpx = mobile ? PDF_PAGE_WIDTH_MOBILE_PX : PDF_PAGE_WIDTH_DESKTOP_PX;
      const pageWmm = mobile ? Math.max(88, pxToMm(pageWpx)) : 210;
      return { marginMm: mobile ? 3 : 8, pageWmm, pageWpx, mobile, orientation: 'portrait' };
    }
    function printPageWidthPx() {
      return printPdfLayout().pageWpx;
    }
    function printPageWidthMm() {
      return printPdfLayout().pageWmm;
    }
    function buildPrintFormatoResumoHtml(rows) {
      if (!rows.length) return '';
      const groups = new Map();
      for (const { item, qty } of rows) {
        const fmt = item.formato || '—';
        if (!groups.has(fmt)) groups.set(fmt, { qty: 0, m2: 0, cx: 0, peso: 0 });
        const g = groups.get(fmt);
        g.qty += qty;
        const m2 = itemM2Total(item, qty);
        if (m2) g.m2 += m2;
        const cx = itemCaixasTotal(item, qty);
        if (cx) g.cx += cx;
        const pt = itemPesoTotal(item, qty);
        if (pt) g.peso += pt;
      }
      const fmtKeys = [...groups.keys()].sort(compareFormato);
      let totQty = 0;
      let totM2 = 0;
      let totCx = 0;
      let totPeso = 0;
      if (QTY_UNIT === 'palete') {
        const bodyRows = fmtKeys.map((fmt) => {
          const g = groups.get(fmt);
          totQty += g.qty;
          totM2 += g.m2;
          totCx += g.cx;
          totPeso += g.peso;
          return '<tr>' +
            '<td class="print-fmt-resumo-fmt">' + esc(grupoLabelFormato(fmt)) + '</td>' +
            '<td class="print-fmt-resumo-num">' + g.qty + '</td>' +
            '<td class="print-fmt-resumo-num">' + (g.m2 ? fmtDecimal(g.m2) : '—') + '</td>' +
            '<td class="print-fmt-resumo-num">' + (g.cx ? fmtDecimal(g.cx, 0) : '—') + '</td>' +
            '<td class="print-fmt-resumo-num">' + (g.peso ? fmtKg(g.peso) : '—') + '</td>' +
          '</tr>';
        }).join('');
        const totalRow = '<tr class="print-fmt-resumo-total">' +
          '<td class="print-fmt-resumo-fmt"><strong>Total</strong></td>' +
          '<td class="print-fmt-resumo-num"><strong>' + totQty + '</strong></td>' +
          '<td class="print-fmt-resumo-num"><strong>' + fmtDecimal(totM2) + '</strong></td>' +
          '<td class="print-fmt-resumo-num"><strong>' + fmtDecimal(totCx, 0) + '</strong></td>' +
          '<td class="print-fmt-resumo-num"><strong>' + fmtKg(totPeso) + '</strong></td>' +
        '</tr>';
        return '<section class="print-fmt-resumo-wrap">' +
          '<p class="print-fmt-resumo-title">Resumo por formato</p>' +
          '<table class="print-fmt-resumo-table">' +
            '<colgroup><col class="col-fmt-res-fmt"><col class="col-fmt-res-num"><col class="col-fmt-res-num"><col class="col-fmt-res-num"><col class="col-fmt-res-num"></colgroup>' +
            '<thead><tr>' +
              '<th>Formato</th><th>Paletes</th><th>m²</th><th>Caixas</th><th>Peso</th>' +
            '</tr></thead>' +
            '<tbody>' + bodyRows + totalRow + '</tbody>' +
          '</table>' +
        '</section>';
      }
      const bodyRows = fmtKeys.map((fmt) => {
        const g = groups.get(fmt);
        totQty += g.qty;
        totM2 += g.m2;
        totCx += g.cx;
        return '<tr>' +
          '<td class="print-fmt-resumo-fmt">' + esc(grupoLabelFormato(fmt)) + '</td>' +
          '<td class="print-fmt-resumo-num">' + g.qty + '</td>' +
          '<td class="print-fmt-resumo-num">' + (g.m2 ? fmtDecimal(g.m2) : '—') + '</td>' +
          '<td class="print-fmt-resumo-num">' + (g.cx ? fmtDecimal(g.cx, 0) : '—') + '</td>' +
        '</tr>';
      }).join('');
      const totalRow = '<tr class="print-fmt-resumo-total">' +
        '<td class="print-fmt-resumo-fmt"><strong>Total</strong></td>' +
        '<td class="print-fmt-resumo-num"><strong>' + totQty + '</strong></td>' +
        '<td class="print-fmt-resumo-num"><strong>' + fmtDecimal(totM2) + '</strong></td>' +
        '<td class="print-fmt-resumo-num"><strong>' + fmtDecimal(totCx, 0) + '</strong></td>' +
      '</tr>';
      return '<section class="print-fmt-resumo-wrap">' +
        '<p class="print-fmt-resumo-title">Resumo por formato</p>' +
        '<table class="print-fmt-resumo-table print-fmt-resumo-caixa">' +
          '<colgroup><col class="col-fmt-res-fmt"><col class="col-fmt-res-num"><col class="col-fmt-res-num"><col class="col-fmt-res-num"></colgroup>' +
          '<thead><tr>' +
            '<th>Formato</th><th>Caixas</th><th>m²</th><th>Cx total</th>' +
          '</tr></thead>' +
          '<tbody>' + bodyRows + totalRow + '</tbody>' +
        '</table>' +
      '</section>';
    }
    function buildPedidoPrintHtml(thumbs) {
      const rows = pedidoItens();
      let totalQty = 0, totalM2 = 0, totalPeso = 0, totalCaixas = 0, totalValor = 0;
      const cards = [];
      for (const { item, qty, marked } of rows) {
        const emb = itemEmbalagem(item);
        const m2unit = itemM2Unit(item);
        const m2tot = itemM2Total(item, qty);
        const pesoUnit = itemPesoUnit(item);
        const pesoTot = itemPesoTotal(item, qty);
        const cxTot = itemCaixasTotal(item, qty);
        const sub = itemSubtotal(item, qty);
        totalQty += qty;
        if (m2tot) totalM2 += m2tot;
        if (pesoTot) totalPeso += pesoTot;
        if (cxTot) totalCaixas += cxTot;
        if (sub) totalValor += sub;
        const imgs = getGaleria(item);
        const img = imgs[0]?.url || '';
        const titulo = itemTitulo(item);
        const rowData = { item, qty, marked, img, titulo, m2unit, m2tot, pesoUnit, pesoTot, cxTot, cxpl: emb.cxpl, sub };
        cards.push(renderPedidoSelectionCard(rowData, { pdf: true, thumbs }));
      }
      const descNote = hasDescontoAtivo() ? '<p class="print-note">' + esc(descontoNoteText()) + ' sobre a tabela.</p>' : '';
      const caixasResumo = QTY_UNIT === 'palete' && totalCaixas
        ? '<span class="print-resumo-stat"><strong>' + fmtDecimal(totalCaixas, 0) + '</strong> caixas</span>'
        : '';
      const pesoResumo = QTY_UNIT === 'palete' && totalPeso
        ? '<span class="print-resumo-stat"><strong>' + fmtDecimal(totalPeso, 1) + '</strong> kg</span>'
        : '';
      const resumo = rows.length
        ? '<div class="print-resumo">' +
            '<span class="print-resumo-stat"><strong>' + rows.length + '</strong> modelos</span>' +
            '<span class="print-resumo-stat"><strong>' + totalQty + '</strong> ' + QTY_LABEL_PL + '</span>' +
            caixasResumo +
            '<span class="print-resumo-stat"><strong>' + fmtDecimal(totalM2) + '</strong> m²</span>' +
            pesoResumo +
          '</div>'
        : '';
      const pesoPrintLine = QTY_UNIT === 'palete' && totalPeso
        ? '<p class="print-peso">Peso estimado: <strong>' + fmtKg(totalPeso) + '</strong></p>'
        : '';
      const formatoResumoHtml = buildPrintFormatoResumoHtml(rows);
      const footerHtml = rows.length
        ? '<footer class="print-footer">' +
            '<p class="print-totals">Total estimado: <strong>' + esc(fmtMoney(totalValor)) + '</strong></p>' +
            pesoPrintLine +
            descNote +
          '</footer>'
        : '';
      const printTitle = (PDF_PRINT_TITLE && String(PDF_PRINT_TITLE).trim()) ? PDF_PRINT_TITLE : PDF_TITLE;
      const brandLogoHtml = (PDF_BRAND_LOGO && String(PDF_BRAND_LOGO).length)
        ? '<div class="print-brand-row"><img class="print-brand-logo" src="' + PDF_BRAND_LOGO + '" alt="" /></div>'
        : '';
      return '<div class="print-sheet">' +
        '<header class="print-head">' +
          brandLogoHtml +
          '<h1>' + esc(printTitle) + '</h1>' +
          '<p class="print-meta">1ª via · Gerado em ' + esc(new Date().toLocaleString('pt-BR')) + '</p>' +
        '</header>' +
        resumo +
        '<div class="print-cards">' + cards.join('') + '</div>' +
        formatoResumoHtml +
        footerHtml +
      '</div>';
    }
    function printPedidoPrintCss(pageWmm, pageHmm) {
      const savanePdf = CATALOG_SKIN === 'savane';
      const alfagresPdf = CATALOG_SKIN === 'alfagres';
      const accent = PDF_PRINT_ACCENT ? PDF_PRINT_ACCENT : '#b01219';
      const headColor = PDF_PRINT_HEAD ? PDF_PRINT_HEAD : '#2f2f2f';
      const fontStack = savanePdf
        ? '"Montserrat", "Segoe UI", system-ui, -apple-system, sans-serif'
        : '"Libre Franklin", "Segoe UI", system-ui, -apple-system, sans-serif';
      const rowLine = savanePdf ? '#e0dbd6' : '#d5d5d5';
      const desktopA4 = pageWmm >= 200;
      const thumbPx = desktopA4 ? 64 : 48;
      const titlePx = desktopA4 ? 13 : 12;
      const specValPx = desktopA4 ? 10 : 9;
      const pageRule = pageHmm != null
        ? '@page { size: ' + pageWmm + 'mm ' + pageHmm + 'mm; margin: 3mm 2mm; }'
        : '@page { size: A4 portrait; margin: 8mm 6mm; }';
      const printColorExact =
        '.print-sheet, .print-sheet * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }';
      const alfagresPdfBadgeCss = alfagresPdf
        ? '.print-cards .catalog-card-print .catalog-card-alfagres-uso-ph { display: none !important; visibility: hidden !important; }' +
          '.print-cards .catalog-card-print .catalog-card-alfagres-spec { display: block !important; width: 100%; margin-top: 5px; }' +
          '.print-cards .catalog-card-print .catalog-card-alfagres-fmt-uso { display: flex !important; align-items: center; justify-content: space-between; gap: 8px; }' +
          '.print-cards .catalog-card-print .pedido-meta-uso-sq { display: inline-flex !important; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 3px; background: ' +
          accent +
          ' !important; color: #fff !important; font-family: Montserrat, sans-serif; font-weight: 700; font-size: 9px; line-height: 1; border-radius: 2px; }' +
          '.print-cards .catalog-card-print .catalog-card-alfagres-textura-row { display: block !important; margin-top: 4px; }' +
          '.print-cards .catalog-card-print .catalog-card-alfagres-textura-row .pedido-meta-textura,' +
          '.print-cards .catalog-card-print .catalog-card-alfagres-textura-row .catalog-textura-badge { display: inline-block !important; font-size: 8px; font-weight: 600; padding: 2px 6px; line-height: 1.25; color: ' +
          accent +
          ' !important; background: rgba(235,49,55,.12) !important; border: 1px solid rgba(235,49,55,.28) !important; border-radius: 999px; }' +
          '.print-cards .catalog-card-print .catalog-meta-alfagres-cod { display: block !important; font-size: 9px; font-weight: 700; color: #5a5a5a; margin-top: 3px; letter-spacing: .04em; }'
        : '';
      return pageRule +
        printColorExact +
        alfagresPdfBadgeCss +
        '*, *::before, *::after { box-sizing: border-box; }' +
        'html { margin: 0; padding: 0; color-scheme: only light; background: #ffffff !important; }' +
        'body { margin: 0; padding: 0; background: #ffffff !important; color: #5a5a5a !important; }' +
        '.print-render-root { background: #ffffff; color: #5a5a5a; font-family: ' + fontStack + '; font-size: 13px; -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; width: 100%; }' +
        '.print-sheet { width: 100%; max-width: 100%; margin: 0 auto; box-sizing: border-box; background: #ffffff; color: #5a5a5a; padding: 4px 12px 8px; overflow: hidden; }' +
        '.print-head { margin-bottom: 10px; }' +
        '.print-brand-row { margin-bottom: 8px; }' +
        '.print-brand-logo { display: block; max-height: 42px; width: auto; max-width: min(220px, 70vw); object-fit: contain; }' +
        'h1 { margin: 0 0 4px; font-size: 16px; letter-spacing: .06em; text-transform: uppercase; color: ' + headColor + '; font-weight: 600; }' +
        '.print-meta, .print-note { margin: 0 0 6px; color: #767676; font-size: 10px; line-height: 1.35; }' +
        '.print-resumo { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }' +
        '.print-resumo-stat { flex: 1 1 28%; min-width: 0; text-align: center; padding: 7px 4px; border: 1px solid ' + rowLine + '; background: #f7f7f7; font-size: 9px; color: #767676; }' +
        '.print-resumo-stat strong { display: block; font-size: 13px; color: ' + headColor + '; margin-bottom: 2px; font-weight: 600; }' +
        '.print-cards { display: flex; flex-direction: column; width: 100%; max-width: 100%; }' +
        '.pedido-card-pdf { width: 100%; max-width: 100%; padding: 12px 0; break-inside: avoid; page-break-inside: avoid; background: #ffffff; border-top: 1px solid ' + rowLine + '; overflow: hidden; }' +
        '.print-cards > .pedido-card-pdf:first-child { border-top: none; }' +
        '.print-cards .catalog-card-print.pedido-card-pdf { padding: 10px 0 12px; margin: 0; border-radius: 0; box-shadow: none; }' +
        '.print-cards .catalog-card-print .catalog-meta-fabricante { font-size: 10px; font-weight: 600; color: #767676; }' +
        '.pedido-card-pdf .pedido-card-layout { width: 100%; max-width: 100%; }' +
        '.pedido-card-pdf .pedido-card-head { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; align-items: start; }' +
        '.pedido-card-pdf .pedido-card-head-main { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(68px, 0.95fr); column-gap: 6px; align-items: start; min-width: 0; }' +
        '.pedido-card-pdf .pedido-card-desc { min-width: 0; overflow: hidden; }' +
        '.pedido-card-pdf .pedido-card-title { font-size: ' + titlePx + 'px; font-weight: 700; line-height: 1.2; color: ' + headColor + '; word-break: break-word; }' +
        '.pedido-card-pdf .pedido-card-meta { margin-top: 2px; font-size: 10px; color: #767676; line-height: 1.3; word-break: break-word; }' +
        '.pedido-card-pdf .pedido-card-qty { text-align: center; min-width: 0; }' +
        '.pedido-card-pdf .pedido-card-qty-main { display: block; font-size: 12px; font-weight: 700; color: ' + headColor + '; line-height: 1.15; font-variant-numeric: tabular-nums; }' +
        '.pedido-card-pdf .pedido-card-qty-sub { display: block; margin-top: 2px; font-size: 10px; color: #767676; font-variant-numeric: tabular-nums; }' +
        '.pedido-card-pdf .pedido-card-total { text-align: right; min-width: 0; }' +
        '.pedido-card-pdf .pedido-card-total .pedido-card-hero { display: block; font-size: 12px; font-weight: 700; color: ' + accent + '; white-space: nowrap; font-variant-numeric: tabular-nums; }' +
        '.pedido-card-pdf .pedido-card-total-label { display: block; font-size: 8px; text-transform: uppercase; letter-spacing: .05em; color: #767676; margin-top: 2px; }' +
        '.pedido-card-pdf .pedido-card-thumb-slot { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: ' + thumbPx + 'px; height: ' + thumbPx + 'px; border-radius: 6px; background: #fafafa; overflow: hidden; box-sizing: border-box; }' +
        '.pedido-card-pdf .pedido-card-thumb-slot .pedido-card-thumb { width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain; object-position: center; display: block; border-radius: 0; background: transparent; filter: none; }' +
        '.pedido-card-pdf .pedido-card-thumb-slot .pedido-card-thumb-empty { width: 100%; height: 100%; border-radius: 0; }' +
        '.pedido-card-pdf > .pedido-card-thumb, .pedido-card-pdf .pedido-card-head > .pedido-card-thumb { width: ' + thumbPx + 'px; height: ' + thumbPx + 'px; object-fit: contain; }' +
        '.pedido-card-pdf .pedido-card-spec { width: 100%; max-width: 100%; box-sizing: border-box; border-collapse: collapse; margin-top: 10px; padding-top: 10px; border-top: 1px solid ' + rowLine + '; table-layout: fixed; }' +
        '.pedido-card-pdf .pedido-card-spec td { width: 25%; padding: 6px 3px; vertical-align: top; text-align: left; border: 0; overflow: hidden; word-break: break-word; }' +
        '.pedido-card-pdf .pedido-card-spec.pedido-card-spec-cols-5 td { width: 20%; }' +
        '.pedido-card-pdf .pedido-card-spec.pedido-card-spec-cols-6 td { width: 16.666%; }' +
        '.pedido-card-pdf .pedido-card-spec td + td { border-left: 1px solid ' + rowLine + '; }' +
        '.pedido-card-pdf .pedido-card-spec-l { display: block; font-size: 8px; font-weight: 500; color: #767676; margin-bottom: 4px; line-height: 1.2; text-transform: none; letter-spacing: 0; }' +
        '.pedido-card-pdf .pedido-card-spec-v { display: block; font-size: ' + specValPx + 'px; font-weight: 500; color: #2f2f2f; font-variant-numeric: tabular-nums; line-height: 1.25; margin-top: 4px; padding-top: 4px; border-top: 1px solid ' + rowLine + '; word-break: break-word; }' +
        '.pedido-card-pdf .pedido-card-spec-v.pedido-card-spec-preco .preco-orig { display: block; font-size: 8px; text-decoration: line-through; color: #767676; line-height: 1.1; }' +
        '.pedido-card-pdf .pedido-card-spec-v.pedido-card-spec-preco .preco-desc { display: block; font-size: 9px; font-weight: 600; color: #2f2f2f; }' +
        '.print-cards .pedido-pdf-spec { display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: stretch !important; width: 100% !important; max-width: 100% !important; margin-top: 10px; padding-top: 10px; border-top: 1px solid ' + rowLine + '; box-sizing: border-box; }' +
        '.print-cards .pedido-pdf-spec-cell { flex: 1 1 0 !important; min-width: 0 !important; max-width: 100% !important; padding: 6px 4px; box-sizing: border-box; text-align: center; }' +
        '.print-cards .pedido-pdf-spec-cell + .pedido-pdf-spec-cell { border-left: 1px solid ' + rowLine + '; }' +
        '.print-cards .pedido-pdf-spec-l { display: block !important; font-size: 8px; font-weight: 500; color: #767676; margin: 0 0 4px; line-height: 1.2; text-align: center; }' +
        '.print-cards .pedido-pdf-spec-v { display: block !important; font-size: ' + specValPx + 'px; font-weight: 500; color: #2f2f2f; font-variant-numeric: tabular-nums; line-height: 1.25; word-break: break-word; text-align: center; }' +
        '.print-cards .pedido-pdf-spec-v.pedido-pdf-spec-v-preco .preco-orig { display: block; font-size: 8px; text-decoration: line-through; color: #767676; text-align: center; }' +
        '.print-cards .pedido-pdf-spec-v.pedido-pdf-spec-v-preco .preco-desc { display: block; font-size: 9px; font-weight: 600; color: #2f2f2f; text-align: center; }' +
        '.print-cards .pedido-pdf-spec-v.catalog-card-spec-sub { font-weight: 700; color: ' + accent + '; }' +
        '.print-cards .catalog-card-print .pedido-card-spec-stacked thead th { font-size: 7px; font-weight: 600; padding: 4px 2px; line-height: 1.15; white-space: normal; vertical-align: bottom; }' +
        '.print-cards .catalog-card-print .pedido-card-spec-stacked tbody td { padding: 5px 2px; vertical-align: middle; }' +
        '.print-cards .catalog-card-print .pedido-card-spec-stacked .pedido-card-spec-v { display: flex; align-items: center; justify-content: center; margin-top: 0; min-height: 0; padding-top: 3px; font-size: ' + Math.max(8, specValPx - 1) + 'px; }' +
        '.print-cards .catalog-card-print .catalog-card-spec-sub { font-weight: 700; color: ' + accent + '; }' +
        '.print-cards .catalog-card-print .catalog-card-head-carmelo { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; align-items: start; }' +
        '.print-cards .catalog-card-print .catalog-card-desc-carmelo { min-width: 0; }' +
        '.print-cards .catalog-card-print .catalog-card-text-col { min-width: 0; }' +
        '.print-cards .catalog-card-print .catalog-card-spec-block { margin-top: 5px; }' +
        '.print-cards .catalog-card-print .catalog-card-badge-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; max-width: 100%; }' +
        '.print-cards .catalog-card-print .catalog-card-badge-row .pedido-meta-formato,' +
        '.print-cards .catalog-card-print .catalog-card-badge-row .pedido-meta-linha-text,' +
        '.print-cards .catalog-card-print .catalog-card-badge-row .pedido-meta-uso-sq,' +
        '.print-cards .catalog-card-print .catalog-card-badge-row .catalog-textura-badge { flex: 0 0 auto; }' +
        '.print-cards .catalog-card-print .pedido-card-title { margin-bottom: 3px; }' +
        '.print-cards .catalog-card-print .pedido-card-meta { display: block; margin-top: 3px; line-height: 1.35; }' +
        '.print-cards .catalog-card-print .catalog-card-emb-hint { margin: 4px 0 0; font-size: 9px; color: #767676; line-height: 1.25; }' +
        '.print-cards .catalog-card-print .catalog-card-spec-block .catalog-textura-badge { font-size: 8px; padding: 2px 5px; }' +
        '.print-cards .catalog-card-print .pedido-card-spec-stacked td { width: 20%; }' +
        '.print-cards .catalog-card-print .catalog-card-thumb-btn, .print-cards .catalog-card-print button.thumb-btn { display: none !important; }' +
        '.print-footer { margin-top: 12px; padding-top: 10px; border-top: 1px solid ' + rowLine + '; text-align: right; break-inside: avoid; page-break-inside: avoid; }' +
        '.print-peso { margin: 6px 0 0; font-size: 11px; color: #767676; text-align: right; }' +
        '.print-peso strong { color: #2f2f2f; font-weight: 600; }' +
        '.print-totals { margin: 0; font-size: 13px; color: #5a5a5a; text-align: right; }' +
        '.print-totals strong { font-size: 16px; color: ' + accent + '; font-weight: 700; }' +
        '.print-footer .print-note { margin: 8px 0 0; text-align: right; font-size: 9px; color: #767676; }' +
        '.print-fmt-resumo-wrap { margin-top: 14px; break-inside: avoid; page-break-inside: avoid; width: 100%; max-width: 100%; overflow: hidden; }' +
        '.print-fmt-resumo-title { margin: 0 0 6px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: #767676; }' +
        '.print-fmt-resumo-table { width: 100%; max-width: 100%; border-collapse: collapse; font-size: 9px; table-layout: fixed; }' +
        '.print-fmt-resumo-table th, .print-fmt-resumo-table td { padding: 4px 6px; border-bottom: 1px solid ' + rowLine + '; vertical-align: middle; font-variant-numeric: tabular-nums; overflow: hidden; }' +
        '.print-fmt-resumo-table thead th { font-size: 8px; font-weight: 500; text-transform: uppercase; letter-spacing: .04em; color: #767676; text-align: right; border-bottom: 1px solid ' + rowLine + '; white-space: nowrap; }' +
        '.print-fmt-resumo-table thead th:first-child, .print-fmt-resumo-table .print-fmt-resumo-fmt { text-align: left; }' +
        '.print-fmt-resumo-table .print-fmt-resumo-num { text-align: right; color: #2f2f2f; white-space: nowrap; }' +
        '.print-fmt-resumo-table .print-fmt-resumo-fmt { color: #2f2f2f; font-weight: 600; letter-spacing: .03em; }' +
        '.print-fmt-resumo-table .print-fmt-resumo-total td { border-top: 2px solid ' + rowLine + '; border-bottom: 0; padding-top: 6px; font-weight: 600; }' +
        '.print-fmt-resumo-table col.col-fmt-res-fmt { width: 30%; }' +
        '.print-fmt-resumo-table col.col-fmt-res-num { width: 17.5%; }' +
        '.print-fmt-resumo-caixa col.col-fmt-res-fmt { width: 34%; }' +
        '.print-fmt-resumo-caixa col.col-fmt-res-num { width: 22%; }';
    }
    function pdfCanvasBackground(theme) {
      return '#ffffff';
    }
    const HTML2PDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    let pedidoPdfBlob = null;
    let pedidoPdfBlobUrl = null;

    function pedidoPdfFilename() {
      const date = new Date().toISOString().slice(0, 10);
      if (PDF_FILENAME_PREFIX && String(PDF_FILENAME_PREFIX).trim()) {
        return String(PDF_FILENAME_PREFIX).trim() + '-' + date + '.pdf';
      }
      if (CARMELO_MARCA_SLUG) {
        return 'pedido-' + CARMELO_MARCA_SLUG + '-carmelo-fior-' + date + '.pdf';
      }
      const prefix = CATALOG_SKIN === 'pagleve'
        ? 'pedido-pague-leve'
        : CATALOG_SKIN === 'savane'
          ? 'pedido-savane-ceramica'
          : CATALOG_SKIN === 'arielle'
            ? 'pedido-arielle'
            : 'pedido-formigres';
      return prefix + '-' + date + '.pdf';
    }
    function revokePedidoPdfBlob() {
      if (pedidoPdfBlobUrl) {
        URL.revokeObjectURL(pedidoPdfBlobUrl);
        pedidoPdfBlobUrl = null;
      }
      pedidoPdfBlob = null;
    }
    function pedidoPdfIframeHead(pageWmm) {
      return '<meta charset="utf-8"><meta name="color-scheme" content="light">' +
        '<style>' + getPdfFontFaceCss() + printPedidoPrintCss(pageWmm, null) + '</style>';
    }
    function injectPdfFontClone(clonedDoc) {
      const css = getPdfFontFaceCss();
      if (!clonedDoc || !css) return;
      const style = clonedDoc.createElement('style');
      style.textContent = css;
      clonedDoc.head.appendChild(style);
      clonedDoc.documentElement.style.fontFamily = "'Libre Franklin', system-ui, sans-serif";
    }
    function injectPdfPrintClone(clonedDoc) {
      injectPdfFontClone(clonedDoc);
      if (!clonedDoc) return;
      const accent = PDF_PRINT_ACCENT ? PDF_PRINT_ACCENT : '#b01219';
      const headColor = PDF_PRINT_HEAD ? PDF_PRINT_HEAD : '#2f2f2f';
      clonedDoc.documentElement.setAttribute('data-theme', 'light');
      clonedDoc.documentElement.style.colorScheme = 'only light';
      clonedDoc.documentElement.style.background = '#ffffff';
      if (clonedDoc.body) {
        clonedDoc.body.style.background = '#ffffff';
        clonedDoc.body.style.color = '#5a5a5a';
      }
      const style = clonedDoc.createElement('style');
      style.textContent =
        'html, body, .print-render-root, .print-sheet, .pedido-card-pdf { background: #ffffff !important; color: #5a5a5a !important; color-scheme: only light !important; }' +
        '.pedido-card-title, .pedido-card-qty-main, .pedido-card-spec-v, .pedido-pdf-spec-v, .print-fmt-resumo-fmt { color: ' + headColor + ' !important; }' +
        '.preco-stack, .preco-stack strong, .preco-desc { color: ' + headColor + ' !important; }' +
        '.pedido-card-hero, .print-totals strong, .pedido-pdf-spec-v.catalog-card-spec-sub { color: ' + accent + ' !important; }' +
        '.pedido-pdf-spec { display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; width: 100% !important; }' +
        '.pedido-pdf-spec-cell { flex: 1 1 0 !important; min-width: 0 !important; text-align: center !important; }' +
        '.pedido-pdf-spec-l, .pedido-pdf-spec-v { display: block !important; text-align: center !important; }' +
        '.pedido-card-spec, .pedido-card-spec-stacked { display: none !important; }' +
        '.pedido-card-thumb-slot { display: flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; }' +
        '.pedido-card-thumb-slot .pedido-card-thumb { object-fit: contain !important; max-width: 100% !important; max-height: 100% !important; width: auto !important; height: auto !important; filter: none !important; border: 0 !important; }';
      clonedDoc.head.appendChild(style);
    }
    function stripUnsafePrintImages(root) {
      if (!root) return;
      root.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src') || '';
        if (src && !isPdfDataUri(src)) {
          const empty = root.ownerDocument.createElement('span');
          empty.className = 'pedido-card-thumb pedido-card-thumb-empty';
          empty.setAttribute('aria-hidden', 'true');
          empty.textContent = '—';
          img.replaceWith(empty);
        }
      });
    }
    async function waitPrintImagesRoot(root) {
      const imgs = [...root.querySelectorAll('img')];
      if (!imgs.length) return;
      await Promise.all(imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 8000);
        });
      }));
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    async function waitPrintFontsRoot(doc) {
      try {
        if (doc.fonts && doc.fonts.load) {
          await doc.fonts.load('400 13px "Libre Franklin"');
          await doc.fonts.load('600 13px "Libre Franklin"');
        }
        if (doc.fonts && doc.fonts.ready) await doc.fonts.ready;
        if (doc.fonts && doc.fonts.check && !doc.fonts.check('13px "Libre Franklin"')) {
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      } catch { /* ignore */ }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    function loadHtml2PdfInWindow(win, doc) {
      if (win.html2pdf) return Promise.resolve(win.html2pdf);
      return new Promise((resolve, reject) => {
        const script = doc.createElement('script');
        script.src = HTML2PDF_URL;
        script.async = true;
        script.onload = () => resolve(win.html2pdf);
        script.onerror = () => reject(new Error('Falha ao carregar gerador PDF'));
        (doc.head || doc.body || doc.documentElement).appendChild(script);
      });
    }
    async function renderPedidoPdfBlob(thumbs) {
      const layout = printPdfLayout();
      const pageWpx = layout.pageWpx;
      const pageWmm = layout.pageWmm;
      const readyThumbs = await ensurePedidoPdfThumbs(thumbs);
      const html = buildPedidoPrintHtml(readyThumbs);
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:fixed;left:0;top:0;width:' + pageWpx + 'px;height:3200px;border:0;opacity:0;pointer-events:none;z-index:2147483646;';
      document.body.appendChild(iframe);
      try {
        const win = iframe.contentWindow;
        const doc = win.document;
        doc.open();
        doc.write(
          '<!DOCTYPE html><html lang="pt-BR" data-theme="light"><head>' + pedidoPdfIframeHead(pageWmm) +
          '</head><body style="margin:0;background:#ffffff;color:#5a5a5a;font-family:\\'Libre Franklin\\',system-ui,sans-serif"><div class="print-render-root" style="width:' + pageWpx + 'px;background:#ffffff">' +
          html +
          '</div></body></html>'
        );
        doc.close();
        await loadHtml2PdfInWindow(win, doc);
        await waitPrintFontsRoot(doc);
        stripUnsafePrintImages(doc.body);
        await waitPrintImagesRoot(doc.body);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const sheet = doc.querySelector('.print-sheet');
        const root = doc.querySelector('.print-render-root');
        if (!sheet) throw new Error('Conteúdo do PDF indisponível');
        const measureEl = root || sheet;
        const heightPx = Math.ceil(Math.max(
          measureEl.scrollHeight || 0,
          measureEl.offsetHeight || 0,
          sheet.scrollHeight || 0,
          sheet.offsetHeight || 0,
          280,
        ) + 48);
        const contentHmm = Math.max(100, pxToMm(heightPx) + 12);
        const useA4Pages = !layout.mobile;
        const pageStyle = doc.createElement('style');
        pageStyle.textContent = printPedidoPrintCss(pageWmm, useA4Pages ? null : contentHmm);
        doc.head.appendChild(pageStyle);
        const canvasScale = pdfCanvasScale();
        const blob = await win.html2pdf().set({
          margin: useA4Pages ? 8 : 3,
          filename: pedidoPdfFilename(),
          image: { type: 'jpeg', quality: 0.94 },
          html2canvas: {
            scale: canvasScale,
            useCORS: true,
            allowTaint: false,
            logging: false,
            width: pageWpx,
            windowWidth: pageWpx,
            height: heightPx,
            windowHeight: heightPx,
            backgroundColor: pdfCanvasBackground(PDF_THEME),
            onclone: injectPdfPrintClone,
          },
          jsPDF: {
            unit: 'mm',
            format: useA4Pages ? 'a4' : [pageWmm, Math.min(contentHmm, 1200)],
            orientation: 'portrait',
          },
          pagebreak: { mode: ['css', 'legacy'], avoid: ['.pedido-card-pdf', '.print-footer', '.print-fmt-resumo-wrap'] },
        }).from(measureEl).outputPdf('blob');
        if (!blob || blob.size < 12000) throw new Error('PDF gerado vazio');
        return blob;
      } finally {
        iframe.remove();
      }
    }
    function openPedidoPdfSheet() {
      pedidoPdfSheetOpen = true;
      document.getElementById('pedido-pdf-sheet')?.classList.add('open');
      syncBodyScrollLock();
    }
    function closePedidoPdfSheet() {
      pedidoPdfSheetOpen = false;
      document.getElementById('pedido-pdf-sheet')?.classList.remove('open');
      syncBodyScrollLock();
    }
    function downloadPedidoPdfFile() {
      if (!pedidoPdfBlobUrl) return;
      const a = document.createElement('a');
      a.href = pedidoPdfBlobUrl;
      a.download = pedidoPdfFilename();
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    async function exportPedidoPdf() {
      if (!pedidoItens().length) return;
      const btn = document.getElementById('pdf-pedido-panel');
      const prevLabel = btn?.textContent || 'PDF do pedido';
      if (btn) { btn.disabled = true; btn.textContent = 'Gerando PDF…'; }
      try {
        let thumbs = await ensurePdfThumbsCatalogLoaded();
        if (btn) btn.textContent = 'A preparar fotos…';
        thumbs = await ensurePedidoPdfThumbs(thumbs);
        const readyUrls = pedidoPdfImageUrls().filter((url) => isPdfDataUri(thumbs[url])).length;
        const totalUrls = pedidoPdfImageUrls().length;
        if (totalUrls && readyUrls < totalUrls) {
          console.warn('[pdf] Miniaturas incompletas:', readyUrls + '/' + totalUrls);
        }
        revokePedidoPdfBlob();
        pedidoPdfBlob = await renderPedidoPdfBlob(thumbs);
        pedidoPdfBlobUrl = URL.createObjectURL(pedidoPdfBlob);
        closePedidoPanel();
        openPedidoPdfSheet();
        downloadPedidoPdfFile();
      } catch (err) {
        console.error(err);
        alert('Não foi possível gerar o PDF. Verifique a ligação à internet e tente de novo.');
      } finally {
        if (btn) {
          btn.disabled = !pedidoItens().length;
          btn.textContent = prevLabel;
        }
      }
    }

    function collectImageUrls() {
      const urls = new Set();
      for (const item of CATALOGO.itens) {
        if (item.imagem_url) urls.add(item.imagem_url);
        for (const img of (item.imagens || [])) {
          if (img && img.url) urls.add(img.url);
        }
      }
      return [...urls];
    }
    function prefersFastBoot() {
      return !!(
        (window.matchMedia && window.matchMedia('(max-width: 768px)').matches)
        || (navigator.maxTouchPoints || 0) > 0
        || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '')
      );
    }
    function setLoadProgress(done, total) {
      const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
      const wrap = document.getElementById('load-ant-fill-wrap');
      if (wrap) wrap.style.height = pct + '%';
      const pctEl = document.getElementById('load-pct');
      if (pctEl) pctEl.textContent = pct + '%';
      const squares = document.querySelectorAll('#load-squares .load-square');
      const filled = total > 0 ? Math.round((done / total) * squares.length) : 0;
      squares.forEach((sq, i) => sq.classList.toggle('filled', i < filled));
      const msg = document.getElementById('load-msg');
      if (msg && total > 0) {
        if (typeof CARMELO_MARCA_SPLASH !== 'undefined' && CARMELO_MARCA_SPLASH) {
          msg.textContent = 'A preparar catálogo — ' + pct + '%';
        } else {
          msg.textContent = prefersFastBoot()
            ? 'A abrir catálogo — ' + pct + '%'
            : 'A aquecer fotos — ' + pct + '% (' + done + ' de ' + total + ')';
        }
      }
    }
    function preloadImages(urls, maxMs) {
      return new Promise((resolve) => {
        if (!urls.length) { setLoadProgress(1, 1); resolve(); return; }
        let done = 0;
        let finished = false;
        const total = urls.length;
        setLoadProgress(0, total);
        const finish = () => {
          if (finished) return;
          finished = true;
          clearTimeout(timeout);
          setLoadProgress(total, total);
          resolve();
        };
        const tick = () => {
          done += 1;
          setLoadProgress(done, total);
          if (done >= total) finish();
        };
        const timeout = setTimeout(finish, maxMs || 5000);
        urls.forEach((url) => {
          const img = new Image();
          img.onload = tick;
          img.onerror = tick;
          img.src = url;
        });
      });
    }
    function revealApp() {
      window.__tintaoBootDone = 1;
      document.body.classList.remove('is-loading');
      const shell = document.getElementById('app-shell');
      if (shell) shell.removeAttribute('aria-hidden');
      const overlay = document.getElementById('load-overlay');
      if (overlay) {
        overlay.setAttribute('aria-busy', 'false');
        overlay.setAttribute('aria-hidden', 'true');
      }
      (window.__tintaoAfterReveal || []).forEach(function (fn) {
        try { fn(); } catch (err) { console.error(err); }
      });
    }
    function initGabriellaFilters() {
      if (CATALOG_SKIN !== 'gabriela') return;
      const fmtSel = document.getElementById('gabriella-filter-formato');
      if (fmtSel && fmtSel.options.length <= 1) {
        const fmtSet = new Set();
        for (const it of CATALOGO.itens) {
          if (it.filter_fmt) fmtSet.add(it.filter_fmt);
        }
        [...fmtSet].sort(compareFormato).forEach((f) => {
          const opt = document.createElement('option');
          opt.value = f;
          opt.textContent = f;
          fmtSel.appendChild(opt);
        });
      }
      const bind = (id, applyVal) => {
        const el = document.getElementById(id);
        if (!el || el.dataset.bound === '1') return;
        el.dataset.bound = '1';
        el.addEventListener('change', () => {
          applyVal(el.value || '');
          applySearch(document.getElementById('search')?.value || '');
        });
      };
      bind('gabriella-filter-material', (v) => { gabriellaFilterMaterial = v; });
      bind('gabriella-filter-linha', (v) => { gabriellaFilterLinha = v; });
      bind('gabriella-filter-formato', (v) => { gabriellaFilterFormato = v; });
    }
    function ensureAppRendered() {
      try {
        migrateHiddenTwinQty();
        renderCatalogo();
        initGabriellaFilters();
        renderPedido();
        updateCartFab();
      } catch (err) {
        console.error(err);
      }
    }
    async function bootApp() {
      const savaneVitrineSplash =
        typeof SAVANE_VITRINE_SPLASH !== 'undefined' && SAVANE_VITRINE_SPLASH;
      const fast =
        (prefersFastBoot() || IS_B2B_CATALOG) && !CARMELO_MARCA_SPLASH && !savaneVitrineSplash;
      if (fast) {
        setLoadProgress(1, 1);
        revealApp();
        await new Promise((resolve) => setTimeout(resolve, 0));
        try { ensureAppRendered(); } catch (err) { console.error(err); }
        return;
      }
      if (savaneVitrineSplash) {
        const minSplashMs = 600;
        const splashStart = Date.now();
        const msg = document.getElementById('load-msg');
        if (msg) {
          msg.textContent =
            typeof CATALOG_SKIN !== 'undefined' && CATALOG_SKIN === 'cejatel'
              ? 'A preparar vitrine Cejatel…'
              : 'A preparar vitrine Savane…';
        }
        try {
          ensureAppRendered();
          if (typeof savaneVitrineRegisterServiceWorker === 'function') {
            await savaneVitrineRegisterServiceWorker();
          }
          const urls =
            typeof savaneVitrineCollectCatalogWarmUrls === 'function'
              ? savaneVitrineCollectCatalogWarmUrls(84)
              : collectImageUrls().slice(0, 84);
          await Promise.race([
            preloadImages(urls, 7500),
            new Promise((resolve) => setTimeout(resolve, 7500)),
          ]);
          if (typeof savaneVitrineCacheWarmUrls === 'function') {
            savaneVitrineCacheWarmUrls(urls);
          }
          await Promise.race([
            typeof savaneVitrineWhenBootFrameReady === 'function'
              ? savaneVitrineWhenBootFrameReady()
              : Promise.resolve(),
            new Promise((resolve) => setTimeout(resolve, 9000)),
          ]);
        } catch (err) {
          console.error(err);
          try { ensureAppRendered(); } catch (e) { console.error(e); }
        } finally {
          const wait = Math.max(0, minSplashMs - (Date.now() - splashStart));
          if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
          revealApp();
        }
        return;
      }
      const minSplashMs = CARMELO_MARCA_SPLASH ? 700 : 900;
      const splashStart = Date.now();
      const msg = document.getElementById('load-msg');
      if (msg) {
        msg.textContent = CARMELO_MARCA_SPLASH
          ? 'A preparar catálogo…'
          : 'A preparar pedido Formigres…';
      }
      try {
        ensureAppRendered();
        const urls = collectImageUrls().slice(0, CARMELO_MARCA_SPLASH ? 40 : 28);
        await Promise.race([
          preloadImages(urls, 5000),
          new Promise((resolve) => setTimeout(resolve, 5000)),
        ]);
      } catch (err) {
        console.error(err);
        ensureAppRendered();
      } finally {
        const wait = Math.max(0, minSplashMs - (Date.now() - splashStart));
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        revealApp();
      }
    }
    let bootSafetyTimer = setTimeout(function bootSafetyReveal() {
      if (window.__tintaoBootDone) return;
      try { ensureAppRendered(); } catch (err) { console.error(err); }
      if (window.__tintaoForceReveal) window.__tintaoForceReveal();
      else revealApp();
    }, 4000);

    bootApp().finally(function () { clearTimeout(bootSafetyTimer); });

    const q = document.getElementById('search');
    const groupSel = document.getElementById('group-by');
    const groupSelD = document.getElementById('group-by-desktop');

    function syncGroupBy(val) {
      groupBy = normalizeGroupBy(val);
      if (groupSel) groupSel.value = groupBy;
      if (groupSelD) groupSelD.value = groupBy;
      try { localStorage.setItem(GROUP_KEY, groupBy); } catch { /* ignore */ }
      renderCatalogo();
    }
    function syncPagleveFilterBadge(btnId, badgeId, selected) {
      const btn = document.getElementById(btnId);
      const badge = document.getElementById(badgeId);
      const n = selected.size;
      const active = n > 0;
      if (btn) btn.classList.toggle('active', active);
      if (badge) {
        badge.hidden = !active;
        badge.textContent = String(n);
      }
    }
    function initPagleveMultiFilter(opts) {
      if (CATALOG_SKIN !== 'pagleve') return;
      const wrap = document.getElementById(opts.optionsId);
      if (!wrap) return;
      const values = new Set();
      for (const item of CATALOGO.itens) {
        const v = opts.valueFromItem(item);
        if (v) values.add(v);
      }
      const order = opts.order || [];
      const extras = [...values].filter((g) => order.indexOf(g) < 0).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      const groups = order.filter((g) => values.has(g)).concat(extras);
      opts.catalogRef.length = 0;
      opts.catalogRef.push(...groups);
      wrap.innerHTML = groups.map((key) =>
        '<label class="pagleve-marca-option"><input type="checkbox" value="' + esc(key) + '" />'
        + '<span>' + esc(opts.label(key)) + '</span></label>',
      ).join('');
      wrap.addEventListener('change', (e) => {
        const input = e.target.closest('input[type="checkbox"]');
        if (!input) return;
        if (input.checked) opts.selected.add(input.value);
        else opts.selected.delete(input.value);
        syncPagleveFilterBadge(opts.btnId, opts.badgeId, opts.selected);
        applySearch(q?.value || '');
      });
      bindClick(opts.btnId, (e) => {
        e.stopPropagation();
        const panel = document.getElementById(opts.panelId);
        const btn = document.getElementById(opts.btnId);
        if (!panel || !btn) return;
        document.querySelectorAll('.pagleve-marca-panel').forEach((p) => {
          if (p.id !== opts.panelId) p.hidden = true;
        });
        document.querySelectorAll('.pagleve-marca-filter-btn').forEach((b) => {
          if (b.id !== opts.btnId) b.setAttribute('aria-expanded', 'false');
        });
        const open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      bindClick(opts.clearId, () => {
        opts.selected.clear();
        wrap.querySelectorAll('input[type="checkbox"]').forEach((el) => { el.checked = false; });
        syncPagleveFilterBadge(opts.btnId, opts.badgeId, opts.selected);
        applySearch(q?.value || '');
      });
      bindClick(opts.allId, () => {
        opts.selected.clear();
        for (const v of opts.catalogRef) opts.selected.add(v);
        wrap.querySelectorAll('input[type="checkbox"]').forEach((el) => { el.checked = true; });
        syncPagleveFilterBadge(opts.btnId, opts.badgeId, opts.selected);
        applySearch(q?.value || '');
      });
    }
    function initSuperficieFilter() {
      initPagleveMultiFilter({
        optionsId: 'filter-superficie-options',
        panelId: 'filter-superficie-panel',
        btnId: 'filter-superficie-btn',
        badgeId: 'filter-superficie-badge',
        clearId: 'filter-superficie-clear',
        allId: 'filter-superficie-all',
        selected: filterSuperficiesSelected,
        catalogRef: pagLeveSuperficieCatalog,
        order: PAGLEVE_TEXTURA_GRUPO_ORDER,
        valueFromItem: (item) => catalogTexturaGrupo(item),
        label: (k) => k,
      });
    }
    function initPeiUsoFilter() {
      initPagleveMultiFilter({
        optionsId: 'filter-uso-options',
        panelId: 'filter-uso-panel',
        btnId: 'filter-uso-btn',
        badgeId: 'filter-uso-badge',
        clearId: 'filter-uso-clear',
        allId: 'filter-uso-all',
        selected: filterPeiUsoSelected,
        catalogRef: pagLevePeiUsoCatalog,
        order: PAGLEVE_PEI_USO_ORDER,
        valueFromItem: (item) => catalogPeiUso(item),
        label: (k) => 'PEI ' + k,
      });
    }
    function itemPrecoEfetivoCatalogo(item) {
      return precoEfetivo(item?.preco_m2);
    }
    function fmtPrecoRangeLabel(v) {
      return 'R$ ' + fmtDecimal(v, v >= 100 ? 0 : 2);
    }
    function syncPrecoRangeSubtitle() {
      const sub = document.getElementById('filter-preco-sub');
      if (!sub) return;
      if (hasDescontoAtivo()) {
        const parts = [];
        if (descontoComercialPct > 0) parts.push('desc. ' + fmtDecimal(descontoComercialPct, 1) + '%');
        const inc = descontoIncentivoPct();
        if (inc > 0) parts.push('incentivo ' + fmtDecimal(inc, 1) + '%');
        sub.textContent = 'Sliders com preço líquido (' + parts.join(' + ') + ').';
      } else {
        sub.textContent = 'Tabela cheia — sem desconto na barra superior.';
      }
    }
    function openPrecoRangeDialog() {
      const overlay = document.getElementById('filter-preco-overlay');
      const btn = document.getElementById('filter-preco-btn');
      if (!overlay) return;
      syncPrecoRangeSubtitle();
      if (pagLeveRefreshPrecoBounds) pagLeveRefreshPrecoBounds({ keepFilter: true });
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }
    function closePrecoRangeDialog() {
      const overlay = document.getElementById('filter-preco-overlay');
      const btn = document.getElementById('filter-preco-btn');
      if (!overlay) return;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      syncBodyScrollLock();
    }
    function refreshPrecoCatalogBounds(opts) {
      if (CATALOG_SKIN !== 'pagleve') return;
      const effs = CATALOGO.itens.map((i) => itemPrecoEfetivoCatalogo(i)).filter((n) => n != null && n > 0);
      if (!effs.length) return;
      const prev = precoCatalogBounds;
      const rawMin = Math.floor(Math.min(...effs) * 10) / 10;
      const rawMax = Math.ceil(Math.max(...effs) * 10) / 10;
      const wasFull = !filterPrecoActive
        || (filterPrecoMin <= (prev.min ?? rawMin) && filterPrecoMax >= (prev.max ?? rawMax));
      precoCatalogBounds = { min: rawMin, max: rawMax, step: rawMax > 80 ? 0.5 : 0.1 };
      const minR = document.getElementById('filter-preco-min-range');
      const maxR = document.getElementById('filter-preco-max-range');
      if (minR && maxR) {
        for (const el of [minR, maxR]) {
          el.min = String(rawMin);
          el.max = String(rawMax);
          el.step = String(precoCatalogBounds.step);
        }
        if (wasFull && !(opts && opts.keepFilter && filterPrecoActive)) {
          filterPrecoActive = false;
          filterPrecoMin = rawMin;
          filterPrecoMax = rawMax;
          minR.value = String(rawMin);
          maxR.value = String(rawMax);
        } else if (filterPrecoActive) {
          filterPrecoMin = Math.max(rawMin, Math.min(filterPrecoMin, rawMax));
          filterPrecoMax = Math.min(rawMax, Math.max(filterPrecoMax, rawMin));
          minR.value = String(filterPrecoMin);
          maxR.value = String(filterPrecoMax);
        } else {
          filterPrecoMin = rawMin;
          filterPrecoMax = rawMax;
          minR.value = String(rawMin);
          maxR.value = String(rawMax);
        }
      }
      syncPrecoRangeUi();
      if (filterPrecoActive) applySearch(q?.value || '');
    }
    function syncPrecoRangeUi() {
      const minR = document.getElementById('filter-preco-min-range');
      const maxR = document.getElementById('filter-preco-max-range');
      const fill = document.getElementById('filter-preco-fill');
      const minL = document.getElementById('filter-preco-min-label');
      const maxL = document.getElementById('filter-preco-max-label');
      if (!minR || !maxR) return;
      let lo = Number(minR.value);
      let hi = Number(maxR.value);
      if (lo > hi) {
        [lo, hi] = [hi, lo];
        minR.value = String(lo);
        maxR.value = String(hi);
      }
      if (minL) minL.textContent = fmtPrecoRangeLabel(lo);
      if (maxL) maxL.textContent = fmtPrecoRangeLabel(hi);
      if (fill && precoCatalogBounds.max > precoCatalogBounds.min) {
        const span = precoCatalogBounds.max - precoCatalogBounds.min;
        const left = ((lo - precoCatalogBounds.min) / span) * 100;
        const width = ((hi - lo) / span) * 100;
        fill.style.left = left + '%';
        fill.style.width = width + '%';
      }
      const btn = document.getElementById('filter-preco-btn');
      const badge = document.getElementById('filter-preco-badge');
      const narrowed = filterPrecoActive && (
        filterPrecoMin > precoCatalogBounds.min || filterPrecoMax < precoCatalogBounds.max
      );
      if (btn) btn.classList.toggle('active', narrowed);
      if (badge) {
        badge.hidden = !narrowed;
        badge.textContent = '·';
      }
    }
    function applyPrecoRangeFilter() {
      const minR = document.getElementById('filter-preco-min-range');
      const maxR = document.getElementById('filter-preco-max-range');
      if (!minR || !maxR) return;
      filterPrecoMin = Number(minR.value);
      filterPrecoMax = Number(maxR.value);
      filterPrecoActive = true;
      syncPrecoRangeUi();
      applySearch(q?.value || '');
      closePrecoRangeDialog();
    }
    function initPrecoRangeFilter() {
      if (CATALOG_SKIN !== 'pagleve') return;
      const minR = document.getElementById('filter-preco-min-range');
      const maxR = document.getElementById('filter-preco-max-range');
      if (!minR || !maxR) return;
      pagLeveRefreshPrecoBounds = refreshPrecoCatalogBounds;
      refreshPrecoCatalogBounds();
      const onSlide = () => syncPrecoRangeUi();
      minR.addEventListener('input', onSlide);
      maxR.addEventListener('input', onSlide);
      bindClick('filter-preco-btn', (e) => {
        e.stopPropagation();
        const overlay = document.getElementById('filter-preco-overlay');
        if (overlay?.classList.contains('open')) closePrecoRangeDialog();
        else openPrecoRangeDialog();
      });
      bindClick('filter-preco-close', closePrecoRangeDialog);
      const overlay = document.getElementById('filter-preco-overlay');
      overlay?.addEventListener('click', (e) => {
        if (e.target === overlay) closePrecoRangeDialog();
      });
      bindClick('filter-preco-apply', applyPrecoRangeFilter);
      bindClick('filter-preco-clear', () => {
        filterPrecoActive = false;
        filterPrecoMin = precoCatalogBounds.min;
        filterPrecoMax = precoCatalogBounds.max;
        minR.value = String(precoCatalogBounds.min);
        maxR.value = String(precoCatalogBounds.max);
        syncPrecoRangeUi();
        applySearch(q?.value || '');
        closePrecoRangeDialog();
      });
      syncPrecoRangeSubtitle();
    }
    function initCatalogControls() {
      if (groupSel) groupSel.value = groupBy;
      if (groupSelD) groupSelD.value = groupBy;
      initSuperficieFilter();
      initPeiUsoFilter();
      initPrecoRangeFilter();
      if (typeof initSavaneFilters === 'function') initSavaneFilters();
      if (CATALOG_SKIN === 'pagleve') {
        document.addEventListener('click', (e) => {
          if (e.target.closest('.pagleve-marca-filter')) return;
          document.querySelectorAll('.pagleve-marca-panel').forEach((p) => { p.hidden = true; });
          document.querySelectorAll('.pagleve-marca-filter-btn').forEach((b) => b.setAttribute('aria-expanded', 'false'));
        });
      }
    }
    function toggleFilterQty(btn) {
      filterQtyOnly = !filterQtyOnly;
      document.querySelectorAll('#filter-qty, #filter-qty-d, #filter-qty-savane-m').forEach((b) => b?.classList.toggle('active', filterQtyOnly));
      applySearch(q?.value || '');
    }
    function bindClick(id, fn) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    }
    initTopControls();
    initCatalogConfirmDialog();
    initCatalogControls();
    ${catalogTourJs ? `${catalogTourJs}\n    ` : ''}function onCatalogViewportChange() {
      if (IS_B2B_CATALOG || CATALOG_SKIN === 'pagleve') renderCatalogo();
      refreshDom();
      applySearch(q?.value || '');
    }
    window.matchMedia('(max-width: 720px)').addEventListener('change', onCatalogViewportChange);
    window.matchMedia('(max-width: 899px)').addEventListener('change', onCatalogViewportChange);
    window.matchMedia('(orientation: portrait)').addEventListener('change', onCatalogViewportChange);
    window.matchMedia('(orientation: landscape)').addEventListener('change', onCatalogViewportChange);

    try {
    let searchDebounceTimer = null;
    const SEARCH_DEBOUNCE_MS = 320;
    function flushSearchNow() {
      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
      }
      applySearch(q?.value || '');
    }
    function scheduleSearchFromInput() {
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchDebounceTimer = null;
        applySearch(q?.value || '');
      }, SEARCH_DEBOUNCE_MS);
    }
    q?.addEventListener('input', scheduleSearchFromInput);
    q?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        flushSearchNow();
      }
    });
    q?.addEventListener('search', () => {
      if (!q.value) flushSearchNow();
    });
    groupSel?.addEventListener('change', () => syncGroupBy(groupSel.value));
    groupSelD?.addEventListener('change', () => syncGroupBy(groupSelD.value));

    bindClick('filter-qty', (e) => toggleFilterQty(e.currentTarget));
    bindClick('filter-qty-d', (e) => toggleFilterQty(e.currentTarget));
    bindClick('clear-qty', clearAllQty);
    bindClick('clear-qty-d', clearAllQty);
    bindClick('clear-qty-main', clearAllQty);
    bindClick('start-qty', startQtyEntry);
    bindClick('start-qty-d', startQtyEntry);
    bindClick('start-qty-savane-m', startQtyEntry);
    bindClick('filter-qty-savane-m', () => toggleFilterQty(document.getElementById('filter-qty-savane-m')));
    bindClick('cart-fab', () => (pedidoOpen ? closePedidoPanel() : openPedidoPanel()));
    bindClick('pedido-close', closePedidoPanel);
    bindClick('pdf-pedido-panel', exportPedidoPdf);
    if (PAGLEVE_PDF_LAYOUT) {
      document.querySelectorAll('.pedido-pdf-layout-opt[data-pdf-layout]').forEach((btn) => {
        btn.addEventListener('click', () => setPedidoPdfLayout(btn.getAttribute('data-pdf-layout')));
      });
      syncPedidoPdfLayoutUi();
    }
    bindClick('pedido-pdf-download', downloadPedidoPdfFile);
    bindClick('pedido-pdf-close', closePedidoPdfSheet);
    document.getElementById('pedido-pdf-sheet')?.addEventListener('click', (e) => {
      if (e.target.id === 'pedido-pdf-sheet') closePedidoPdfSheet();
    });
    bindClick('clear-qty-panel', () => { clearAllQty(); if (!pedidoItens().length) closePedidoPanel(); });
    document.getElementById('pedido-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'pedido-overlay') closePedidoPanel();
    });
    bindClick('toolbar-more', () => {
      const extra = document.getElementById('toolbar-extra');
      if (extra) extra.hidden = !extra.hidden;
    });
    bindClick('expand-all', () => dom.allDetails.forEach((d) => { d.open = true; }));
    bindClick('expand-all-d', () => dom.allDetails.forEach((d) => { d.open = true; }));
    bindClick('collapse-all', () => dom.allDetails.forEach((d) => { d.open = false; }));
    bindClick('collapse-all-d', () => dom.allDetails.forEach((d) => { d.open = false; }));

    document.getElementById('catalogo').addEventListener('input', (e) => {
      const input = e.target.closest('.qty-input');
      if (!input) return;
      setQty(input.dataset.cod, input.value);
    });
    document.getElementById('catalogo').addEventListener('change', (e) => {
      const input = e.target.closest('.qty-input');
      if (!input) return;
      setQty(input.dataset.cod, input.value);
    });
    document.getElementById('catalogo').addEventListener('focusin', (e) => {
      const input = e.target.closest('.qty-input');
      if (!input || !input.closest('.model-row')) return;
      clearQtyFocusRows();
      input.closest('.model-row')?.classList.add('qty-focus-row');
      input.select();
    });
    document.getElementById('catalogo').addEventListener('focusout', (e) => {
      const input = e.target.closest('.qty-input');
      if (!input || !input.closest('.model-row')) return;
      input.closest('.model-row')?.classList.remove('qty-focus-row');
    });
    document.getElementById('catalogo').addEventListener('keydown', handleQtyKeyboardNav);

    document.getElementById('catalogo').addEventListener('click', (e) => {
      const gemeasBtn = e.target.closest('.model-gemeas-trigger');
      if (gemeasBtn) {
        e.preventDefault();
        e.stopPropagation();
        toggleGemeasPanel(gemeasBtn.dataset.cod);
        return;
      }
      const btn = e.target.closest('.thumb-btn');
      if (btn) {
        onThumbClick(btn);
        return;
      }
      const markBtn = e.target.closest('.mark-btn');
      if (markBtn) {
        e.preventDefault();
        e.stopPropagation();
        toggleMark(markBtn.dataset.cod);
        return;
      }
      if (e.target.closest('.qty-input')) return;
      const row = e.target.closest('.model-row');
      if (!row || row.classList.contains('hidden')) return;
      focusQtyInput(row.querySelector('.qty-input'));
    });

    } catch (bootErr) {
      console.error(bootErr);
      clearTimeout(bootSafetyTimer);
      ensureAppRendered();
      revealApp();
    }

    const lb = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbTitle = document.getElementById('lightbox-title');
    const lbMeta = document.getElementById('lightbox-meta');
    const lbDots = document.getElementById('lightbox-dots');
    const btnPrev = document.getElementById('gallery-prev');
    const btnNext = document.getElementById('gallery-next');
    let galeriaAtual = [];
    let galeriaIdx = 0;
    let galeriaItem = null;
    const lbFabricanteLink = document.getElementById('lightbox-fabricante-link');

    function syncLightboxThumbShadow() {
      if (!lbImg) return;
      lbImg.classList.toggle('pedido-card-thumb-shadow', !!B2B_THUMB_SHADOW);
    }

    function syncLightboxFabricanteLink(url) {
      if (!lbFabricanteLink) return;
      const u = String(url || '').trim();
      if (u && /^https?:\\/\\//i.test(u)) {
        lbFabricanteLink.href = u;
        lbFabricanteLink.hidden = false;
      } else {
        lbFabricanteLink.hidden = true;
        lbFabricanteLink.removeAttribute('href');
      }
    }

    function syncLightboxPieceFrame(item, img) {
      lb.classList.remove('lb-piece-square', 'lb-piece-formato', 'lb-piece-free');
      lb.style.removeProperty('--lb-piece-aspect');
      if (!item || !img) {
        lb.classList.add('lb-piece-free');
        return;
      }
      const tipo = String(img.tipo || 'principal').toLowerCase();
      if (typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT) {
        if (tipo === 'principal' || tipo === 'detalhe') {
          lb.classList.add('lb-piece-free');
          return;
        }
      }
      if (tipo === 'ambiente' || tipo === 'showcase' || tipo === 'aplicacao') {
        lb.classList.add('lb-piece-free');
        return;
      }
      const fmt = catalogThumbFormatForItem(item);
      if (fmt.cls.indexOf('catalog-card-thumb-square') >= 0) {
        lb.classList.add('lb-piece-square');
      } else if (fmt.cls.indexOf('catalog-card-thumb-formato') >= 0) {
        lb.classList.add('lb-piece-formato');
        const m = String(fmt.style || '').match(/--thumb-aspect:\\s*([^;"]+)/);
        if (m) lb.style.setProperty('--lb-piece-aspect', m[1].trim());
      } else {
        lb.classList.add('lb-piece-free');
      }
    }

    function renderGaleriaIdx(idx) {
      if (!galeriaAtual.length) return;
      galeriaIdx = ((idx % galeriaAtual.length) + galeriaAtual.length) % galeriaAtual.length;
      const img = galeriaAtual[galeriaIdx];
      lbImg.src = img.url;
      lbImg.alt = lbTitle.textContent;
      lbMeta.textContent = (galeriaAtual.length > 1 ? (galeriaIdx + 1) + ' / ' + galeriaAtual.length + ' · ' : '') + (TIPO_LABEL_GAL[img.tipo] || img.tipo);
      lbMeta.classList.remove('loading');
      syncLightboxPieceFrame(galeriaItem, img);
      if (typeof savaneVitrineSyncLightboxImg === 'function') savaneVitrineSyncLightboxImg(galeriaItem, img);
      lb.classList.toggle('has-multi', galeriaAtual.length > 1);
      lbDots.hidden = galeriaAtual.length <= 1;
      lbDots.innerHTML = galeriaAtual.map((_, i) =>
        '<button type="button" class="lightbox-dot' + (i === galeriaIdx ? ' active' : '') + '" data-idx="' + i + '" aria-label="Foto ' + (i+1) + '"></button>'
      ).join('');
    }

    function openGaleria(imagens, title, loadingMore, produtoUrl, contextItem, startIndex) {
      galeriaItem = contextItem || null;
      galeriaAtual = imagens.length ? imagens : [];
      const idx =
        Number.isFinite(startIndex) && startIndex >= 0
          ? Math.min(startIndex, Math.max(0, galeriaAtual.length - 1))
          : galeriaOpenIndexForItem(contextItem, galeriaAtual, '');
      galeriaIdx = idx;
      lbTitle.textContent = title || 'Modelo';
      if (loadingMore) {
        lbMeta.textContent = 'A carregar mais fotos…';
        lbMeta.classList.add('loading');
      }
      syncLightboxFabricanteLink(produtoUrl);
      renderGaleriaIdx(idx);
      syncLightboxThumbShadow();
      lb.classList.add('open');
      syncBodyScrollLock();
    }

    function closeLightbox() {
      lb.classList.remove('open', 'has-multi', 'b2b-formato-guide-lb', 'lb-piece-square', 'lb-piece-formato', 'lb-piece-free', 'lb-piece-savane-exhibit');
      lb.style.removeProperty('--lb-piece-aspect');
      lbImg.src = '';
      syncLightboxThumbShadow();
      galeriaAtual = [];
      galeriaItem = null;
      syncLightboxFabricanteLink('');
      syncBodyScrollLock();
    }

    const B2B_FORMATO_GUIDE_SRC = ${JSON.stringify(b2bFormatoGuideDataUri)};
    function b2bFormatoGuideEnabled() {
      return !!B2B_FORMATO_GUIDE_SRC;
    }
    function openB2bFormatoGuideZoom() {
      if (!b2bFormatoGuideEnabled()) return;
      openGaleria(
        [{ url: B2B_FORMATO_GUIDE_SRC, tipo: 'principal' }],
        'Referência de tamanhos — formatos',
        false,
        '',
      );
      lb.classList.remove('has-multi');
      lbDots.hidden = true;
      lb.classList.add('b2b-formato-guide-lb');
    }
    document.getElementById('savane-filter-panel')?.addEventListener('click', (e) => {
      if (e.target.closest('#b2b-formato-guide-open')) {
        e.preventDefault();
        openB2bFormatoGuideZoom();
      }
    });

    const FORMIGRES_MARCA_SLUG = {
      formigres: 'formigres',
      premium: 'premium',
      marcela: 'marcela',
      stargolden: 'stargolden',
      jg: 'jg',
      prime: 'prime',
    };
    function formigresMarcaSlugFromItem(item) {
      const nome = normalize(String(item?.marca_nome || 'formigres').trim());
      if (FORMIGRES_MARCA_SLUG[nome]) return FORMIGRES_MARCA_SLUG[nome];
      const compact = nome.replace(/[^a-z0-9]+/g, '');
      return FORMIGRES_MARCA_SLUG[compact] || compact || 'formigres';
    }
    function formigresProdutoUrlFromItem(item) {
      const id = String(item?.formigres_id || '').trim();
      if (!id) return '';
      const marca = formigresMarcaSlugFromItem(item);
      return 'https://www.formigres.com.br/marca.php?marca=' + encodeURIComponent(marca) + '&produto=' + encodeURIComponent(id);
    }
    function fabricanteUrlLooksGeneric(url) {
      const u = String(url || '')
        .trim()
        .replace(/[#?].*$/, '')
        .replace(/\\/+$/, '');
      if (!u) return true;
      if (/\\/(produtos|produto)$/i.test(u)) return true;
      return false;
    }
    function resolveFabricanteProdutoUrl(item) {
      if (!item) return '';
      const raw = String(item.produto_url || '').trim();
      if (CATALOG_SKIN === 'arielle') {
        return /^https?:\\/\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw) ? raw : '';
      }
      if (CATALOG_SKIN === 'formigres') {
        if (raw && raw.includes('marca.php')) return raw;
        const built = formigresProdutoUrlFromItem(item);
        if (built) return built;
        return /^https?:\\/\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw) ? raw : '';
      }
      if (CATALOG_SKIN === 'savane') {
        if (raw && /\\/produto\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw)) return raw;
        return '';
      }
      if (CATALOG_SKIN === 'cejatel') {
        if (raw && /\\/produto\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw)) return raw;
        return '';
      }
      if (CATALOG_SKIN === 'rocha') {
        if (raw && !fabricanteUrlLooksGeneric(raw) && (raw.includes('/produtos/') || /[?&]c=\\d+/i.test(raw))) {
          return raw;
        }
        return '';
      }
      if (CATALOG_SKIN === 'alfagres') {
        if (raw && /\\/produto\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw)) return raw;
        return '';
      }
      if (CATALOG_SKIN === 'gabriela') {
        return /^https?:\\/\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw) ? raw : '';
      }
      if (/^https?:\\/\\//i.test(raw) && !fabricanteUrlLooksGeneric(raw)) return raw;
      if (item.formigres_id) return formigresProdutoUrlFromItem(item);
      return '';
    }
    function onThumbClick(btn) {
      const title = btn.dataset.title || 'Modelo';
      const item = itemsByCode.get(String(btn.dataset.cod || ''));
      const imagens = item ? getGaleria(item) : [];
      const thumbSrc =
        btn.querySelector('img')?.getAttribute('src') ||
        btn.querySelector('img')?.currentSrc ||
        '';
      const startIdx = galeriaOpenIndexForItem(item, imagens, thumbSrc);
      const fabLbUrl =
        typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT
          ? ''
          : resolveFabricanteProdutoUrl(item);
      openGaleria(imagens, title, false, fabLbUrl, item, startIdx);
    }

    btnPrev.addEventListener('click', () => renderGaleriaIdx(galeriaIdx - 1));
    btnNext.addEventListener('click', () => renderGaleriaIdx(galeriaIdx + 1));
    lbDots.addEventListener('click', (e) => {
      const dot = e.target.closest('.lightbox-dot');
      if (!dot) return;
      renderGaleriaIdx(Number(dot.dataset.idx));
    });
    document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.getElementById('filter-preco-overlay')?.classList.contains('open')) closePrecoRangeDialog();
        else if (lb.classList.contains('open')) closeLightbox();
        else if (pedidoPdfSheetOpen) closePedidoPdfSheet();
        else if (pedidoOpen) closePedidoPanel();
      }
      if (!lb.classList.contains('open')) return;
      if (e.key === 'ArrowLeft') renderGaleriaIdx(galeriaIdx - 1);
      if (e.key === 'ArrowRight') renderGaleriaIdx(galeriaIdx + 1);
    });
  </script>
</body>
</html>`;
}

function main() {
  return mainAsync().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

export { main, mainAsync };

async function mainAsync() {
  const jsonPath = findLatestClassifJson();
  if (!jsonPath) {
    console.error(CFG.classifError);
    process.exit(1);
  }

  const classif = readJson(jsonPath);

  if (CFG.skin === 'gabriela' && classif.colecoesLabel) {
    CFG.colecoesLabel = classif.colecoesLabel;
    CFG.colecoesOrder = Object.keys(classif.colecoesLabel).sort((a, b) =>
      String(classif.colecoesLabel[a] || a).localeCompare(String(classif.colecoesLabel[b] || b), 'pt'),
    );
  }

  if (CFG.skipSnapshot) {
    let itens = (classif.itens || []).map((item) => {
      const imagem_url = fixImageUrl(item.imagem_url || '');
      const imagens = (item.imagens || []).length
        ? item.imagens.map((img) => ({ url: fixImageUrl(img.url), tipo: img.tipo || 'principal' }))
        : (imagem_url ? [{ url: imagem_url, tipo: 'principal' }] : []);
      return {
        ...item,
        imagem_url,
        imagens,
        produto_url: item.produto_url || '',
      };
    });
    if (CFG.skin === 'arielle') {
      itens = mergeCarmeloLocalUsoFromSnapshot(itens, CFG.snapshotSlug || 'arielle');
    }
    itens = filterItensByMarcaHub(itens);
    if (MODO === 'cejatel') copyCejatelLogosToDeploy(path.join(path.dirname(OUT_DEPLOY_HTML), 'assets'));
    itens = await enrichVitrineThumbTrimForCfg(itens, path.dirname(OUT_DEPLOY_HTML), CFG);
    itens = await enrichVitrineCatalogPalettesIfNeeded(itens);
    let pdfThumbs = {};
    let pdfThumbsInline = {};
    if (!CFG.skipPdfThumbs) {
      console.error('A gerar miniaturas leves para PDF…');
      pdfThumbs = await buildPdfThumbMap(itens);
      pdfThumbsInline = CFG.pdfThumbsExternal ? {} : pdfThumbs;
    } else {
      console.error('A saltar miniaturas PDF embutidas (catálogo grande).');
    }
    const thumbsCount = Object.values(pdfThumbs).filter(Boolean).length;
    const antLogoDataUri = loadAntLogoDataUri();
    const brandLogoDataUri = loadBrandLogoDataUri(CFG);
    const pdfFontCss = loadPdfFontFaceCss();
    const html = buildHtml({
      classif,
      itens,
      antLogoDataUri,
      brandLogoDataUri,
      pdfThumbs: pdfThumbsInline,
      pdfFontCss,
      cfg: CFG,
    });
    fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
    fs.mkdirSync(path.dirname(OUT_DEPLOY_HTML), { recursive: true });
    fs.writeFileSync(OUT_HTML, html);
    fs.writeFileSync(OUT_DEPLOY_HTML, html);
    if (VITRINE_BUILD) mirrorVitrineDeployIndexHtml(OUT_DEPLOY_HTML);
    if (VITRINE_BUILD && CFG.skin === 'savane') {
      await writeSavaneVitrinePwaDeployFiles(path.dirname(OUT_DEPLOY_HTML), {
        name: CFG.title || 'Savane Cerâmica — Catálogo B2B',
        shortName: 'Savane',
        description: 'Catálogo B2B Savane Cerâmica — vitrine e pedido.',
      });
    }
    if (!CFG.skipPdfThumbs) {
      fs.writeFileSync(OUT_PDF_THUMBS, `${JSON.stringify(pdfThumbs)}\n`);
      if (CFG.pdfThumbsExternal) {
        const deployThumbs = path.join(path.dirname(OUT_DEPLOY_HTML), 'pdf-thumbs.json');
        fs.writeFileSync(deployThumbs, `${JSON.stringify(pdfThumbs)}\n`);
      }
    }
    const htmlKb = Math.round(fs.statSync(OUT_DEPLOY_HTML).size / 1024);
    console.log(JSON.stringify({
      ok: true,
      modo: MODO,
      itens: itens.length,
      comFoto: itens.filter((i) => i.imagem_url).length,
      pdfThumbs: thumbsCount,
      htmlKb,
      fonte: jsonPath,
      html: OUT_HTML,
      deployHtml: OUT_DEPLOY_HTML,
      publicUrl: PUBLIC_URL,
      pdfThumbsFile: OUT_PDF_THUMBS,
    }, null, 2));
    return;
  }

  const snapshotSlug = CFG.snapshotSlug || 'formigres';
  const snapshotRaw = readJson(snapshotPath(snapshotSlug));
  const snapshot = snapshotSlug === 'savane'
    ? loadSavaneSnapshotFromFile(snapshotRaw)
    : snapshotSlug === 'rocha'
      ? loadRochaSnapshotFromFile(snapshotRaw)
    : snapshotSlug === 'alfagres'
      ? loadAlfagresSnapshotFromFile(snapshotRaw)
    : snapshotSlug === 'cejatel'
      ? loadCejatelSnapshotFromFile(snapshotRaw)
      : snapshotSlug === 'gabriela'
        ? loadGabrielaSnapshotFromFile(snapshotRaw)
        : loadSnapshotFromFile(snapshotRaw);
  if (!snapshot) {
    console.error(`Snapshot ${snapshotSlug} ausente. Rode: npm run catalogo:snapshot-${snapshotSlug}`);
    process.exit(1);
  }

  const itensBase = enrichItens(classif.itens || [], snapshot, CFG);
  let itens = itensBase;
  if (!CFG.skipApiEnrich) {
    console.error('A carregar galerias do site Formigres (api/produto.php)…');
    itens = await enrichItensImagensFromApi(itensBase, {
      concurrency: 16,
      onProgress: (done, total) => console.error(`  galerias ${done}/${total}`),
    });
  } else if (CFG.skin === 'savane' || CFG.skin === 'rocha' || CFG.skin === 'alfagres') {
    const portalLabel =
      CFG.skin === 'rocha' ? 'Grupo Rocha' : CFG.skin === 'alfagres' ? 'Alfagrês' : 'Savane';
    console.error(`${portalLabel} — galerias do snapshot (sem API individual).`);
  } else {
    console.error('Modo snapshot — a saltar chamadas API individuais (só foto principal). Use CATALOGO_FORMIGRES_SKIP_API_ENRICH=1 para publicação rápida.');
  }
  let gemeasStats = null;
  if (CFG.skin === 'formigres' && !CFG.skipGemeasDedup) {
    const deduped = dedupeFormigresGemeas(itens);
    itens = deduped.itens;
    gemeasStats = deduped.stats;
    console.error(`Gêmeas: ${gemeasStats.twinGroups} grupos · ${gemeasStats.hidden} linhas fundidas · ${gemeasStats.visible} visíveis`);
  }
  itens = filterItensByMarcaHub(itens);
  if (MODO === 'cejatel') copyCejatelLogosToDeploy(path.join(path.dirname(OUT_DEPLOY_HTML), 'assets'));
  itens = await enrichVitrineThumbTrimForCfg(itens, path.dirname(OUT_DEPLOY_HTML), CFG);
  itens = await enrichVitrineCatalogPalettesIfNeeded(itens);
  let pdfThumbs = {};
  if (!CFG.skipPdfThumbs) {
    console.error('A gerar miniaturas leves para PDF…');
    pdfThumbs = await buildPdfThumbMap(itens);
  } else {
    console.error('A saltar miniaturas PDF embutidas (catálogo grande).');
  }
  const thumbsCount = Object.values(pdfThumbs).filter(Boolean).length;
  const antLogoDataUri = loadAntLogoDataUri();
  const brandLogoDataUri = loadBrandLogoDataUri(CFG);
  const pdfFontCss = loadPdfFontFaceCss();
  const html = buildHtml({ classif, itens, antLogoDataUri, brandLogoDataUri, pdfThumbs, pdfFontCss, cfg: CFG });

  fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_DEPLOY_HTML), { recursive: true });
  fs.writeFileSync(OUT_HTML, html);
  fs.writeFileSync(OUT_DEPLOY_HTML, html);
  if (VITRINE_BUILD) mirrorVitrineDeployIndexHtml(OUT_DEPLOY_HTML);
  if (VITRINE_BUILD && CFG.skin === 'savane') {
    await writeSavaneVitrinePwaDeployFiles(path.dirname(OUT_DEPLOY_HTML), {
      name: CFG.title || 'Savane Cerâmica — Catálogo B2B',
      shortName: 'Savane',
      description: 'Catálogo B2B Savane Cerâmica — vitrine e pedido.',
    });
  }
  fs.writeFileSync(OUT_PDF_THUMBS, `${JSON.stringify(pdfThumbs)}\n`);
  if (VITRINE_BUILD) ensureVitrineDeployVercelJson(OUT_DEPLOY_HTML);
  if (MODO === 'formigres') ensureFormigresPublicRootAccess();

  const htmlKb = Math.round(fs.statSync(OUT_DEPLOY_HTML).size / 1024);
  const thumbsKb = Math.round(fs.statSync(OUT_PDF_THUMBS).size / 1024);

  console.log(JSON.stringify({
    ok: true,
    modo: MODO,
    itens: itens.length,
    comFoto: itens.filter((i) => i.imagem_url).length,
    comGaleria: itens.filter((i) => (i.imagens || []).length > 1).length,
    gemeas: gemeasStats,
    pdfThumbs: thumbsCount,
    htmlKb,
    thumbsKb,
    fonte: jsonPath,
    html: OUT_HTML,
    deployHtml: OUT_DEPLOY_HTML,
    publicUrl: PUBLIC_URL,
    pdfThumbsFile: OUT_PDF_THUMBS,
  }, null, 2));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) main();
