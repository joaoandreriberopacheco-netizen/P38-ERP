# Catálogo Grupo Rocha — B2B P38

Layout facet (mesma pegada Savane) com **toggle Cerâmica / Porcelanato** como no [portal oficial](https://www.portalgruporocha.com.br/produtos).

## Regenerar

```bash
npm run catalogo:publicar-rocha
```

Teste do toggle: `node scripts/catalogo/test-catalogo-rocha-toggle.mjs`

## Vercel

1. Criar projecto estático apontando a `deploy/catalogo-rocha`.
2. Gravar `VERCEL_CATALOGO_ROCHA_PROJECT_ID` nos secrets do GitHub (mesmo padrão Savane).
3. URL prevista: `CATALOGO_ROCHA_PUBLIC_URL` → `https://catalogo-grupo-rocha-p38.vercel.app/`