# Catálogo Alfagrês — B2B P38

Layout facet (Savane/Rocha), filtros por **textura**, **formato** e **classe de uso 1–5**.

## Link público

**https://catalogo-alfagres-p38.vercel.app/**

## Regenerar

```bash
npm run catalogo:snapshot-alfagres
npm run catalogo:classificar-alfagres
npm run catalogo:html-alfagres
```

## Deploy Vercel

Projeto **`catalogo-alfagres-p38`**

- GitHub Secret (CI automático no `main`): **`VERCEL_CATALOGO_ALFAGRES_PROJECT_ID`** = `prj_21eg8RLCilkVMfuWVVZ7fiqkO6YU`
- Root Directory (se ligar o repo): `deploy/catalogo-alfagres`
- Framework: Other (estático, sem build)

Deploy manual:

```bash
cd deploy/catalogo-alfagres
npx vercel deploy --prod --yes --archive=tgz --project catalogo-alfagres-p38
```

Variável ao gerar HTML: `CATALOGO_ALFAGRES_PUBLIC_URL=https://catalogo-alfagres-p38.vercel.app/`