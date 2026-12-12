#!/usr/bin/env node
/**
 * Gera HTML do catálogo Savane — portfolio white-label P38.
 * npm run catalogo:html-savane
 */
process.argv.push('--modo', 'savane');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();