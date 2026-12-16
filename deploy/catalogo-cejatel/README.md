# Catálogos B2B — Grupo Cejatel (P38)

Hub multimarcas + catálogos por linha (Woo Store API do site oficial).

## Link público

**https://catalogo-cejatel-p38.vercel.app/**

| Rota | Conteúdo |
|------|----------|
| `/` | Hub — escolher marca |
| `/marcas/todas/` | Consolidado (149 SKUs) |
| `/marcas/cejatel/` | Linha Cejatel |
| `/marcas/raffinato-hd/` | Raffinato HD |
| `/marcas/raffinato-prime/` | Raffinato Prime |
| `/marcas/premier/` | Premier |

## Regenerar

```bash
npm run catalogo:publicar-cejatel
```

## Preços

Demonstrativos (derivados Formigres × 0,97 + fator por marca) — ver `scripts/lib/cejatelTabelaPrecos.mjs`. Não são valores comerciais.

## Deploy Vercel

- Pasta publicada: `deploy/catalogo-cejatel`
- Projeto **`catalogo-cejatel-p38`** — ID: `prj_yEaTA3PbTeRhniWAcTGQKOKgNgKQ`
- GitHub Secret: **`VERCEL_CATALOGO_CEJATEL_PROJECT_ID`** = esse ID
- Framework: Other (sem build)
- Workflow: `.github/workflows/vercel-deploy-catalogo-cejatel.yml`
- Deploy manual:

```bash
cd deploy/catalogo-cejatel && npx vercel deploy --prod --yes --project prj_yEaTA3PbTeRhniWAcTGQKOKgNgKQ
```

Opcional ao regenerar HTML: `CATALOGO_CEJATEL_PUBLIC_URL=https://catalogo-cejatel-p38.vercel.app/`

Site oficial: [cejatel.com.br/produtos](https://www.cejatel.com.br/produtos/)