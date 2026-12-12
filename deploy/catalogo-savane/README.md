# Catálogo Savane — portfolio P38

Catálogo B2B **white-label** no portfolio P38. Conteúdo espelhado do site público [savane.com.br](https://www.savane.com.br/).

## Regenerar

```bash
npm run catalogo:publicar-savane
```

Gera `deploy/catalogo-savane/index.html` a partir do snapshot + classificação local (`docs/imports-local/`).

## Preços

Demonstrativos (portfolio) — ver `scripts/lib/savaneTabelaPrecos.mjs`. Não vinculam à Savane.

## Deploy Vercel

Projeto estático: root = `deploy/catalogo-savane`. Opcional: `CATALOGO_SAVANE_PUBLIC_URL` ao regenerar o HTML.