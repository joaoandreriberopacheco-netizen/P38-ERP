# Catálogo B2B — Gabriella Revestimentos

**Produção:** https://catalogo-gabriella-p38.vercel.app/

Regenerar HTML (raiz do repo):

```bash
npm run catalogo:publicar-gabriela
```

## Projecto Vercel

- Nome: `catalogo-gabriella-p38`
- **Project ID:** `prj_YyFYtqOaKlBk5qTUqLZK4q4UWxpN` → GitHub Secret `VERCEL_CATALOGO_GABRIELLA_PROJECT_ID`
- `VERCEL_TOKEN` e `VERCEL_ORG_ID` são os mesmos do deploy principal P38.

Deploy manual (projecto dedicado, sem `npm ci` do ERP):

```bash
cd deploy/catalogo-gabriella && npx vercel deploy --prod --yes --archive=tgz \
  --project prj_YyFYtqOaKlBk5qTUqLZK4q4UWxpN
```

Push na `main` que altere `deploy/catalogo-gabriella/**` dispara o workflow **Vercel Deploy — Catálogo Gabriella** (ou **Run workflow** manual), após configurar o secret.

Opcional ao regenerar: `CATALOGO_GABRIELLA_PUBLIC_URL=https://catalogo-gabriella-p38.vercel.app/`