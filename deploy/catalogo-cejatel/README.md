# Catálogo B2B — Cejatel (P38)

Site estático **único** (modelo Formigres): a raiz do domínio abre o catálogo consolidado (~149 referências exportadora).

## Link público

**https://catalogo-cejatel-p38.vercel.app/** → `catalogo.html` (rewrite Vercel)

Rotas legadas `/marcas/*` redirecionam para o mesmo catálogo.

## Regenerar

```bash
npm run catalogo:publicar-cejatel
```

## Preços

Tabela Comercial Exportadora + markup de catálogo (ver `files/cejatel/tabela-exportadora-comercial.json` e `scripts/lib/cejatelTabelaPrecos.mjs`).

## Deploy Vercel

- Pasta: `deploy/catalogo-cejatel`
- Projeto **`catalogo-cejatel-p38`** — ID: `prj_yEaTA3PbTeRhniWAcTGQKOKgNgKQ`
- Entrada de validação: **`catalogo.html`** (não hub `index.html`)

```bash
cd deploy/catalogo-cejatel && npx vercel deploy --prod --yes --project prj_yEaTA3PbTeRhniWAcTGQKOKgNgKQ
```

Site oficial: [cejatel.com.br/produtos](https://www.cejatel.com.br/produtos/)