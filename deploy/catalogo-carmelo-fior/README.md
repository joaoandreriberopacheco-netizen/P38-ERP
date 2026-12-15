# Catálogos B2B — Grupo Carmelo Fior (P38)

## URL pública

**Canónica (Vercel):** https://catalogo-carmelo-fior-p38.vercel.app/

Domínio próprio (recomendado na Vercel → Settings → Domains): por exemplo `catalogo.carmelofior.com.br`. Depois de apontar o DNS, grave:

- GitHub / Cursor: `CATALOGO_CARMELO_FIOR_PUBLIC_URL=https://catalogo.carmelofior.com.br/`
- Regenerar HTML: `npm run catalogo:publicar-carmelo-fior`

Legado (ainda aceite ao gerar links): `CATALOGO_ARIELLE_PUBLIC_URL`. O antigo `catalogo-arielle-p38.vercel.app` pode redirecionar para o novo domínio no painel Vercel.

## Estrutura

| URL (relativo) | Conteúdo |
|----------------|----------|
| `/` | **Hub** — banner quadrado por marca |
| `/marcas/arielle/` | Catálogo Arielle |
| `/marcas/{slug}/` | Cecafi, Fiorano, Idealle, Pisoforte, Realle, Carmelo Fior Porcelanato |

## Regenerar tudo

```bash
npm run catalogo:publicar-carmelo-fior
```

## Deploy Vercel

- Pasta publicada: `deploy/catalogo-carmelo-fior` (antes `catalogo-arielle`)
- Projecto Vercel: renomear para **`catalogo-carmelo-fior-p38`** (ID mantém-se: `prj_CqmhkxAr7jG438YBk77f1KB2Koxl`)
- Secret GitHub: **`VERCEL_CATALOGO_CARMELO_FIOR_PROJECT_ID`** (mesmo valor que o antigo `VERCEL_CATALOGO_ARIELLE_PROJECT_ID`)
- Workflow: `.github/workflows/vercel-deploy-catalogo-carmelo-fior.yml`

Portal oficial: [carmelofior.com.br](https://www.carmelofior.com.br/produtos)