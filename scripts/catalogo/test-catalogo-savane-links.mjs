#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractImagensFromSavane,
  savaneAmbientImageUrl,
  savaneAmbienteUrlRejected,
  savanePickBestAmbienteUrl,
  savaneProdutoPageUrl,
  savaneUrlLooksAmbiente,
} from '../lib/savaneCatalog.mjs';

assert.equal(
  savaneProdutoPageUrl({ slug: 'loft-cream-91114291' }),
  'https://www.savane.com.br/produto/loft-cream-91114291',
);

assert.equal(
  savaneAmbientImageUrl('wood-taupe-e-essence-capuccino-compresses-a6fec423b6.jpg'),
  'https://www.savane.com.br/public/images/products/ambients/wood-taupe-e-essence-capuccino-compresses-a6fec423b6.jpg',
);

const gal = extractImagensFromSavane({
  imagem_url: 'https://example.com/face1.jpg',
  images: [
    { url: 'https://example.com/face1.jpg' },
    { url: 'https://example.com/face2.jpg' },
  ],
  ambients: [{ url: 'https://example.com/ambiente.jpg' }],
});
assert.deepEqual(
  gal.map((g) => g.tipo),
  ['principal', 'ambiente', 'detalhe'],
);
assert.equal(gal[1].url, 'https://example.com/ambiente.jpg');

assert.equal(
  savaneUrlLooksAmbiente(
    'https://www.savane.com.br/public/images/products/ambients/rovere-antico-f3-efb2535d18.png',
  ),
  true,
);

assert.equal(savaneAmbienteUrlRejected('https://x/no-image-pagina.jpg'), true);
assert.equal(
  savaneAmbienteUrlRejected(
    'https://www.savane.com.br/public/images/products/ambients/1-2bfa474e5f.png',
  ),
  true,
);

const grigioPick = savanePickBestAmbienteUrl(
  { titulo: 'Terrazzine Grigio', imagem_url: 'https://x/4a4800085ea65ffb26050b9f54a09342_original.jpg' },
  [
    'https://www.savane.com.br/public/images/products/ambients/terrazzo-grafite-2af6064fd9.png',
    'https://www.savane.com.br/public/images/products/ambients/677ae2b53c981837f8589d3ad81df6dd_original.jpg',
  ],
);
assert.equal(
  grigioPick,
  'https://www.savane.com.br/public/images/products/ambients/677ae2b53c981837f8589d3ad81df6dd_original.jpg',
);


const galAmbInFaces = extractImagensFromSavane({
  imagem_url: 'https://example.com/face1.jpg',
  images: [
    { url: 'https://example.com/face1.jpg' },
    {
      url: 'https://example.com/public/images/products/ambients/cena-compresses-abcd.jpg',
    },
    { url: 'https://example.com/face2.jpg' },
  ],
  ambients: [],
});
assert.deepEqual(
  galAmbInFaces.map((g) => g.tipo),
  ['principal', 'ambiente', 'detalhe'],
);

const html = fs.readFileSync(
  path.join(process.cwd(), 'deploy', 'catalogo-savane', 'index.html'),
  'utf8',
);
const hasProdutoPath = html.includes('/produto/') && !html.includes('savane.com.br/produtos/loft');
const checks = {
  unitUrl: true,
  unitGallery: true,
  htmlProdutoSlugPath: hasProdutoPath || html.includes('/produto/'),
  noProdutosListingFallback: !html.includes('https://www.savane.com.br/produtos/loft-cream'),
};

console.log(JSON.stringify({ ok: Object.values(checks).every(Boolean), checks }, null, 2));
process.exit(Object.values(checks).every(Boolean) ? 0 : 1);