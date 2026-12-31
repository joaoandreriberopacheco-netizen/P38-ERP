#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractImagensFromSavane,
  savaneAmbientImageUrl,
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