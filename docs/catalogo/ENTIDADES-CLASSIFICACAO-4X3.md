# Classificação 4×3 — entidades em vez de tags

Objetivo (negócio): **etapa, categoria, subcategoria e linha** são listas **controladas** (escolhes num cadastro), não texto solto nem tags. Os **três últimos níveis** (produto compra + atributos) continuam no **cadastro do SKU**.

## Mapa mental (o que pediste)

| Bloco | Camadas | Onde vive |
|-------|---------|-----------|
| **Classificação “3+1”** | Etapa → Categoria → Subcategoria | **Uma família de entidade** (mesmo conjunto, hierárquico) |
| **Linha** | Linha | **Entidade independente** (complementar; seleccionável) |
| **Composição do SKU** | Produto compra, Atributo 1, Atributo 2 | **Colunas do `produto`** (como hoje `campo_hierarquico_1`…`3`) |

A lista **A–J** (`categoria_nome` no produto) é **outra coisa**: classificação comercial/fiscal. Pode continuar em paralelo.

## Hoje no P38 (transição)

| Camada | Hoje no Supabase | Problema |
|--------|------------------|----------|
| Etapa | tag `etapa:` + colunas `catalogo_etapa` **só no git** (migração 124 ainda não aplicada em produção) | Leitura confusa; tags antigas |
| Categoria (drill) | texto / inferência + `categoria_nome` A–J | Mistura lista A–J com categoria do catálogo |
| Subcategoria | `campo_hierarquico_5` (texto livre) | Qualquer um digita qualquer valor |
| Linha | `campo_hierarquico_4` (texto livre) | Idem |
| PC / A1 / A2 | `campo_hierarquico_1`…`3` | OK para compor nome do SKU |

**Supercharger** grava H1–H5 + nome + `categoria_nome` quando faz sentido; etapa deveria ir para **coluna** (ou FK), não só tag.

## Modelo alvo (SQL)

### 1) `catalogo_classificacao` — etapa, categoria, subcategoria (um conjunto)

Árvore com `parent_id` e `nivel`:

- `nivel = 'etapa'`
- `nivel = 'categoria'` → `parent_id` = etapa
- `nivel = 'subcategoria'` → `parent_id` = categoria

Campos sugeridos: `id`, `parent_id`, `nivel`, `codigo` (opcional), `nome`, `ordem`, `ativo`.

No **produto**:

- `catalogo_subcategoria_id` → FK (etapa e categoria resolvem-se subindo a árvore)

Alternativa equivalente: três tabelas (`catalogo_etapa`, `catalogo_categoria`, `catalogo_subcategoria`) com FKs em cadeia — mesma ideia, mais explícito no SQL.

### 2) `catalogo_linha` — independente

- `id`, `codigo`, `nome`, `ativo`, `ordem`, notas
- Opcional: `catalogo_subcategoria_id` se no futuro quiseres **sugerir** linhas por subcategoria (sem obrigar)

No **produto**:

- `catalogo_linha_id` → FK

### 3) Composição (inalterada na essência)

Manter no `produto`:

- `campo_hierarquico_1` = produto compra  
- `campo_hierarquico_2` = atributo 1  
- `campo_hierarquico_3` = atributo 2  
- `nome` = vitrine  

Mais tarde pode virar entidades (`produto_compra`, `atributo_catalogo`) se quiseres o mesmo “só seleccionar, não inventar” nos três de baixo.

## Leitura na árvore (app)

`resolveCatalogCamadasPath` passa a:

1. Etapa / categoria / subcategoria → **JOIN** em `catalogo_classificacao` (ou colunas espelho preenchidas pelo FK)
2. Linha → **JOIN** `catalogo_linha`
3. PC, A1, A2 → colunas do produto

**Zero dependência de tags** para classificação (tags ficam só para coisas legado / marketing se precisares).

## Cadastro (UI)

- Ecrã **“Classificação catálogo”**: árvore etapa → categoria → subcategoria (CRUD só aqui)
- Ecrã **“Linhas”**: lista `catalogo_linha`
- **Produto / Supercharger**: dropdowns ou pesquisa ligada a essas entidades (não input livre)

## Migração de dados (Supercharger → entidades)

1. Aplicar migração **124** (colunas `catalogo_etapa`, `catalogo_categoria` no `produto`) — passo rápido até existirem tabelas FK.
2. Popular `catalogo_classificacao` + `catalogo_linha` a partir do Excel actual (valores distintos).
3. Script: para cada SKU, resolver ou criar nós e gravar `catalogo_subcategoria_id` + `catalogo_linha_id`.
4. Manter H1–H3 como hoje; deprecar tags `etapa:` / `caminho:`.

## Estado (dez/2026)

- Migrações **124** + **125** aplicadas no Supabase P38.
- Tabelas `catalogo_classificacao` e `catalogo_linha` populadas pelo sync do Supercharger.
- `produto` com `catalogo_etapa`, `catalogo_categoria`, `catalogo_subcategoria_id`, `catalogo_linha_id`.
- Sync: `scripts/sync-catalogo-4x3-hierarquia-supabase.mjs` (taxonomia + colunas + FKs).
- Árvore: `catalogCamadasPath.js` lê colunas SQL primeiro.

## Próximo

- UI de cadastro (dropdowns) para `catalogo_classificacao` e `catalogo_linha` no ProdutoForm.

Ver também: [P38-SUPERCHARGER-EXCEL.md](./P38-SUPERCHARGER-EXCEL.md).