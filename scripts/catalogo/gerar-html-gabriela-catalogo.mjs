#!/usr/bin/env node
/** npm run catalogo:html-gabriela */
process.argv.push('--modo', 'gabriela');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();