# Catálogo B2B — modo vitrine (todas as marcas facet)

Mesmo motor da [Savane vitrine](https://catalogo-savane-vitrine-p38.vercel.app/): carrossel horizontal **plano** (5 peças visíveis, centro em destaque, **sem torção 3D** — geometria do formato preservada), índice lateral de formatos no desktop, dock de pedido. Miniaturas (filmstrip/grade) usam o **mesmo aspecto** do formato, em tamanho menor, com `contain`.

**Área de exposição (palco + miniaturas):** cada foto vive num **contentor transparente** (`overflow: hidden`) com tamanho fixo pelo formato. A imagem cresce com `contain` até **uma borda encostar** no contentor — não “infla” para fora da vitrine, e **não amplia além dos pixels reais** do ficheiro (evita borrão quando o site só tem mini). O palco escolhe a **melhor URL de face** na galeria (`_original` antes de ambiente/trim). **Retrato em régua:** rotação −90° só quando isso aumenta a área visível; o encaixe é recalculado no `resize`.

## Marcas suportadas

| Marca | HTML clássico | Vitrine (deploy) | Comando |
|-------|---------------|------------------|---------|
| Savane | `deploy/catalogo-savane/` | `deploy/catalogo-savane-vitrine/` | `npm run catalogo:html-savane-vitrine` |
| Alfagrês | `deploy/catalogo-alfagres/` | `deploy/catalogo-alfagres-vitrine/` | `npm run catalogo:html-alfagres-vitrine` |
| Grupo Rocha | `deploy/catalogo-rocha/` | `deploy/catalogo-rocha-vitrine/` | `npm run catalogo:html-rocha-vitrine` |
| Formigres | `deploy/catalogo-formigres/` | `deploy/catalogo-formigres-vitrine/` | `npm run catalogo:html-formigres-vitrine` |
| Gabriella | `deploy/catalogo-gabriella/` | `deploy/catalogo-gabriella-vitrine/` | `npm run catalogo:html-gabriela-vitrine` |
| Cejatel | `deploy/catalogo-cejatel/` | `deploy/catalogo-cejatel-vitrine/` | `npm run catalogo:html-cejatel-vitrine` |
| Carmelo Fior | `deploy/catalogo-carmelo-fior/marcas/*/` | `deploy/catalogo-carmelo-fior-vitrine/marcas/*/` | `npm run catalogo:html-carmelo-fior-vitrine` |

Gerar **todos** (requer JSON de classificação em `docs/imports-local/`):

```bash
npm run catalogo:html-todos-vitrine
```

## Vercel

```bash
npm run catalogo:deploy-todos-vitrine
```

Cria o projeto na Vercel (se faltar) e faz deploy produção de todas as pastas `*-vitrine`.

| Vitrine live |
|--------------|
| https://catalogo-savane-vitrine-p38.vercel.app/ |
| https://catalogo-alfagres-vitrine-p38.vercel.app/ |
| https://catalogo-rocha-vitrine-p38.vercel.app/ |
| https://catalogo-formigres-vitrine-p38.vercel.app/ |
| https://catalogo-gabriella-vitrine-p38.vercel.app/ |
| https://catalogo-cejatel-vitrine-p38.vercel.app/ |
| https://catalogo-carmelo-fior-vitrine-p38.vercel.app/marcas/{slug}/ |

URLs públicas (override): variáveis `CATALOGO_*_VITRINE_PUBLIC_URL` em `scripts/lib/catalogoVitrineBuild.mjs`.

## Grok Build (hosting alternativo)

Quando a Vercel não publica (quota, projeto em falta, etc.), cada pasta `deploy/catalogo-*-vitrine` pode ir para o **Grok Build** com `publish-app` (mesmo fluxo da Cejatel vitrine).

| Pasta deploy | Slug da app | URL (após publicar) |
|--------------|-------------|---------------------|
| `deploy/catalogo-cejatel-vitrine` | `catalogo-cejatel-vitrine` | `https://catalogo-cejatel-vitrine.apps.grok.bot/` |
| `deploy/catalogo-savane-vitrine` | `catalogo-savane-vitrine` | `https://catalogo-savane-vitrine.apps.grok.bot/` |
| `deploy/catalogo-alfagres-vitrine` | `catalogo-alfagres-vitrine` | `https://catalogo-alfagres-vitrine.apps.grok.bot/` |
| `deploy/catalogo-formigres-vitrine` | `catalogo-formigres-vitrine` | `https://catalogo-formigres-vitrine.apps.grok.bot/` |
| `deploy/catalogo-gabriella-vitrine` | `catalogo-gabriella-vitrine` | `https://catalogo-gabriella-vitrine.apps.grok.bot/` |
| `deploy/catalogo-carmelo-fior-vitrine` | `catalogo-carmelo-fior-vitrine` | `https://catalogo-carmelo-fior-vitrine.apps.grok.bot/` (hub) · `…/marcas/{slug}/` |
| `deploy/catalogo-rocha-vitrine` | `catalogo-rocha-vitrine` | `https://catalogo-rocha-vitrine.apps.grok.bot/` |

Visibilidade recomendada: **privado** (login Grok Build), igual ao catálogo B2B. A Cejatel vitrine pode ter **auto-republish** ligado nas definições da app.

Regenerar HTML antes de publicar: `npm run catalogo:html-todos-vitrine` (ou por marca). Commit + push na `main`.

Na **vitrine** (ex.: `catalogo-savane-vitrine-p38`), o FAB no cabeçalho alterna três modos na **mesma URL**: **vitrine** (carrossel), **galeria** (grelha) e **detalhes** (lista acordeão — o mesmo conteúdo que o HTML clássico em `catalogo-savane-p38`). No deploy só-clássico, o link **Modo vitrine** abre a vitrine.

## Casca Savane (referência única de layout)

O que **não muda** entre marcas (motor `savaneVitrineLayout.mjs` + CSS de paridade B2B):

- Carrossel, cortina entre formatos, mood board (peça + ambiente + textura + **faixa de miniaturas das faces**), filmstrip, dock, curtidas, lupa, filtros facetados.
- Ordem e estrutura dos **cards** no pedido / modo detalhes (`buildB2bSavaneParityLayoutCss` + `buildB2bRichCatalogUiCss`).

O que **muda por marca**: logo, cores (`--accent`), tipografia de título, fotos, nomes, JSON de classificação, `thumb-trim` no deploy.

**Cejatel vitrine** foi a primeira réplica completa desta casca (`vitrineBootSplash`, `likeKey`, trim de thumbs, `index.html` para Grok Build). Outras marcas facet devem seguir o mesmo checklist antes do deploy.