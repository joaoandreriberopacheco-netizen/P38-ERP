# Catálogo Grupo Rocha — B2B P38

Layout facet (mesma pegada Savane) com **toggle Cerâmica / Porcelanato** como no [portal oficial](https://www.portalgruporocha.com.br/produtos).

## Link público

**https://catalogo-grupo-rocha-p38.vercel.app/**

## Regenerar

```bash
npm run catalogo:publicar-rocha
```

Teste: `node scripts/catalogo/test-catalogo-rocha-toggle.mjs`

## Marca (portal oficial)

Assets em `scripts/catalogo/assets/` — `npm run catalogo:rocha-brand-assets` para atualizar do portal:

- `rocha-logo-vermelho.svg` / `rocha-logo.svg` (masthead)
- `rocha-logo-ceramica.png`, `rocha-logo-porcelanato.png`
- `rocha-favicon-32.png`, `rocha-favicon-64.png`
- Cor primária: **#cd131d** · guia de formatos: `rocha-referencia-formatos.png`

## Deploy Vercel

Projeto **`catalogo-grupo-rocha-p38`** — ID: `prj_uztmAKWnB7GtN31JYK0e8AeckT3b`

- GitHub Secret: **`VERCEL_CATALOGO_ROCHA_PROJECT_ID`** = esse ID
- Root Directory (se ligar o repo): `deploy/catalogo-rocha`
- Framework: Other (sem build)
- Deploy manual: `cd deploy/catalogo-rocha && npx vercel deploy --prod --yes --project prj_uztmAKWnB7GtN31JYK0e8AeckT3b`

Opcional ao regenerar HTML: `CATALOGO_ROCHA_PUBLIC_URL=https://catalogo-grupo-rocha-p38.vercel.app/`