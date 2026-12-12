# Catálogos B2B — Grupo Carmelo Fior (P38)

## Estrutura

| URL (relativo) | Conteúdo |
|----------------|----------|
| `/` | **Hub** — banner quadrado por marca |
| `/marcas/arielle/` | Catálogo Arielle (experiência B2B completa) |
| `/marcas/{slug}/` | Demais marcas do grupo (Cecafi, Fiorano, Idealle, Pisoforte, Realle, Carmelo Fior Porcelanato) |

## Regenerar tudo

```bash
npm run catalogo:publicar-carmelo-fior
```

Só o hub (com contagens da última classificação):

```bash
npm run catalogo:hub-carmelo-fior
```

Uma marca:

```bash
node scripts/catalogo/gerar-html-arielle-catalogo.mjs --marca-slug cecafi
```

## Preços e Suframa

Derivados da tabela Formigres com **~3% de desconto** (regra Arielle), aplicados ao snapshot completo do grupo antes do filtro por marca.

Cada catálogo usa a **UF de origem do polo fabril** da marca (impacta ICMS interestadual e incentivo Suframa):

| Marca | Polo | UF |
|-------|------|-----|
| Cecafi, Fiorano, Idealle, Porcelanato | Cordeirópolis | SP |
| Arielle | Nossa Senhora do Socorro | SE |
| Pisoforte | Criciúma | SC |
| Realle | Goianinha | RN |

Logos oficiais: `npm run catalogo:fetch-carmelo-fior-logos`

## Deploy Vercel

Projecto isolado `catalogo-arielle-p38`. Secret GitHub: `VERCEL_CATALOGO_ARIELLE_PROJECT_ID`.

Portal oficial: [carmelofior.com.br](https://www.carmelofior.com.br/produtos)