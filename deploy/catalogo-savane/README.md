# Catálogo Savane — portfolio P38

Catálogo B2B **white-label** no portfolio P38. Identidade alinhada ao **brandbook Savane** (preto `#373435`, terracota, Montserrat) e conteúdo do site [savane.com.br](https://www.savane.com.br/).

## Link público

**https://catalogo-savane-p38.vercel.app/**

## Regenerar

```bash
npm run catalogo:publicar-savane
```

Gera `deploy/catalogo-savane/index.html` a partir do snapshot + classificação local (`docs/imports-local/`).

**Fotos de ambiente:** vêm do campo `ambients[]` da API Savane (`ProductController/index`), pasta `public/images/products/ambients/` — o mesmo que o botão **AMBIENTE** na página do produto. O snapshot também tenta `ProductController/show` para modelos que a listagem traz só com faces (`npm run catalogo:snapshot-savane`; para pular: `--skip-ambient-enrich`). Depois de mudanças no extractor, rode o snapshot antes de classificar/HTML.

## Preços

Demonstrativos (portfolio) — ver `scripts/lib/savaneTabelaPrecos.mjs`. Não vinculam à Savane.

## Ver no PC sem Vercel (preview local)

Na raiz do repositório, com o HTML já gerado em `deploy/catalogo-savane/`:

```bash
git fetch origin
git checkout main   # ou branch cursor/catalogo-b2b-preview-34d8
npm run catalogo:preview-savane
```

Abra **http://127.0.0.1:5190/** no browser. Outras marcas: `catalogo:preview-formigres`, `catalogo:preview-fiorano`.

## Deploy Vercel

Projeto **`catalogo-savane-p38`** — ID: `prj_5FnYYBxTOWRIHkF6QNux8A7v5Ykg`

- GitHub Secret: **`VERCEL_CATALOGO_SAVANE_PROJECT_ID`** = esse ID
- Root Directory (se ligar o repo): `deploy/catalogo-savane`
- Framework: Other (sem build)
- Deploy manual: `cd deploy/catalogo-savane && npx vercel deploy --prod --yes --project prj_5FnYYBxTOWRIHkF6QNux8A7v5Ykg`

Opcional: `CATALOGO_SAVANE_PUBLIC_URL=https://catalogo-savane-p38.vercel.app/` ao regenerar o HTML.