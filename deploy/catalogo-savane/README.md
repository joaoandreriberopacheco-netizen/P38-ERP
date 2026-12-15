# Catálogo Savane — portfolio P38

Catálogo B2B **white-label** no portfolio P38. Identidade alinhada ao **brandbook Savane** (preto `#373435`, terracota, Montserrat) e conteúdo do site [savane.com.br](https://www.savane.com.br/).

## Link público

**https://catalogo-savane-p38.vercel.app/**

## Regenerar

```bash
npm run catalogo:publicar-savane
```

Gera `deploy/catalogo-savane/index.html` a partir do snapshot + classificação local (`docs/imports-local/`).

**Fotos de ambiente:** vêm do campo `ambients[]` da API Savane (`ProductController/index`), pasta `public/images/products/ambients/` — o mesmo que o botão **AMBIENTE** na página do produto. Depois de mudanças no extractor, rode `npm run catalogo:snapshot-savane` antes de classificar/HTML.

## Preços

Demonstrativos (portfolio) — ver `scripts/lib/savaneTabelaPrecos.mjs`. Não vinculam à Savane.

## Deploy Vercel

Projeto **`catalogo-savane-p38`** — ID: `prj_5FnYYBxTOWRIHkF6QNux8A7v5Ykg`

- GitHub Secret: **`VERCEL_CATALOGO_SAVANE_PROJECT_ID`** = esse ID
- Root Directory (se ligar o repo): `deploy/catalogo-savane`
- Framework: Other (sem build)
- Deploy manual: `cd deploy/catalogo-savane && npx vercel deploy --prod --yes --project prj_5FnYYBxTOWRIHkF6QNux8A7v5Ykg`

Opcional: `CATALOGO_SAVANE_PUBLIC_URL=https://catalogo-savane-p38.vercel.app/` ao regenerar o HTML.