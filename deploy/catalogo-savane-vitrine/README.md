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

### Por `git push` (recomendado)

1. Regenerar e commitar `deploy/catalogo-savane-vitrine/index.html` na **`main`**.
2. O workflow [`.github/workflows/vercel-deploy-catalogo-savane-vitrine.yml`](../../.github/workflows/vercel-deploy-catalogo-savane-vitrine.yml) corre automaticamente.
3. Ou em **GitHub → Actions → «Vercel Deploy — Catálogo Savane vitrine» → Run workflow**.

Se aparecer *api-deployments-free-per-day*, o HTML já está no repo — o cron [`vercel-deploy-catalogos-retry.yml`](../../.github/workflows/vercel-deploy-catalogos-retry.yml) tenta de 4 em 4 horas.

**Opcional (menos bloqueios de quota):** no dashboard Vercel, ligar este repositório ao projecto com **Root Directory** `deploy/catalogo-savane-vitrine` e **Production Branch** `main`.

### Manual (CLI)

```bash
cd deploy/catalogo-savane-vitrine
npx vercel deploy --prod --yes --archive=tgz --project catalogo-savane-vitrine-p38
```

### Pré-visualizar local (Cursor Cloud / porta 3460)

O proxy do ambiente escuta a **porta 3460** — o servidor tem de usar **`0.0.0.0`**, não só `127.0.0.1`:

```bash
cd deploy/catalogo-savane-vitrine
python3 -m http.server 3460 --bind 0.0.0.0
```

Abre o link **Port 3460** que o Cursor mostra no browser, ou `http://localhost:3460/` na VM.