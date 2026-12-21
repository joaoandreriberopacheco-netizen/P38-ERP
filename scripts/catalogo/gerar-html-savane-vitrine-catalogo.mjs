#!/usr/bin/env node
/**
 * Savane — catálogo vitrine (coverflow), paralelo ao HTML clássico.
 * npm run catalogo:html-savane-vitrine
 */
process.argv.push('--modo', 'savane', '--layout', 'vitrine');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();