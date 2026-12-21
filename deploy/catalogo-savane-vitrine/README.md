# Catálogo Savane — Vitrine (coverflow)

Segunda versão do catálogo Savane: foco em **um modelo de cada vez**, carrossel suave e **loja em baixo** (preço, paletes, total). O catálogo clássico (`deploy/catalogo-savane`) permanece inalterado.

## Link público

**https://catalogo-savane-vitrine-p38.vercel.app/**

Lista clássica: **https://catalogo-savane-p38.vercel.app/** (link «Modo vitrine» / «Lista clássica» nos dois).

## Regenerar

```bash
npm run catalogo:html-savane-vitrine
```

Usa a mesma classificação/snapshot que o Savane clássico (`docs/imports-local/savane/`).

## Deploy Vercel

Projeto **`catalogo-savane-vitrine-p38`**

```bash
cd deploy/catalogo-savane-vitrine
npx vercel deploy --prod --yes --archive=tgz --project catalogo-savane-vitrine-p38
```