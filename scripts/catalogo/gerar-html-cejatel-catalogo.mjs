#!/usr/bin/env node
/** npm run catalogo:html-cejatel -- --marca-slug premier */
process.argv.push('--modo', 'cejatel');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();