# Catálogo Formigres — demonstração P38

Site estático **separado** do ERP. Linha completa Formigres (~1 500 modelos) — demonstração B2B.

## Link público

**https://p38-fg-catalogo-2be33ba9.vercel.app/** — catálogo abre na **raiz** do domínio.

O caminho com slug antigo (`/fg-…/`) continua a funcionar por compatibilidade (`vercel.json`).

### Trocar ou adicionar slug legado (opcional)

```bash
npm run catalogo:rotacionar-acesso-formigres -- --yes
```

A URL canónica de partilha é sempre a **raiz** do domínio.

Visual alinhado ao site [formigres.com.br](https://www.formigres.com.br/) — vermelho #da1c24, fontes Montserrat/Inter, logo oficial.

## Regenerar conteúdo (produtos/preços)

```bash
npm run catalogo:publicar-formigres
```

Isto corre classificação do snapshot e gera `deploy/catalogo-formigres/catalogo.html`. A raiz do domínio reescreve para esse ficheiro (sem página de “acesso restrito”).

## Preços

- Por formato e linha (Cerâmica / Premium / RT), aplicados automaticamente na classificação.

## Deploy Vercel

Projecto Vercel `p38-fg-catalogo-2be33ba9` (antes `catalogo-formigres-p38`; ID: `prj_FIL3vda5AshbjOZJOX39d9sQWs3b`). Secret GitHub: `VERCEL_CATALOGO_FORMIGRES_PROJECT_ID`. Opcional: `CATALOGO_FORMIGRES_PUBLIC_URL` ao regenerar HTML.