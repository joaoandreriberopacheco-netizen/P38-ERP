#!/usr/bin/env node
/** npm run catalogo:html-rocha */
process.argv.push('--modo', 'rocha');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();