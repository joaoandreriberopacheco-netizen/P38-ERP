# Smart Supply — mockup desktop (pré-produção)

Referências visuais em `docs/exports/`:

| Ficheiro | Uso |
|----------|-----|
| `smart-supply-desktop-dark-v2-sugestao.jpg` | **Alvo UI** — grelha escura + Sugestão |
| `smart-supply-cotacao-dialog-click.jpg` | Diálogo «Cotações abertas» (clique na coluna Cot.) |
| `smart-supply-desktop-dark-reference.jpg` | Mockup escuro v1 (sem Sugestão) |
| `smart-supply-desktop-reference.jpg` | Variante clara (rascunho inicial) |
| `smart-supply-desktop-dark-reference.html` | Pré-visualização local (atualizar img se necessário) |

## Colunas (tree grid)

1. **LED** — semáforo à esquerda (🔴 ruptura · 🟡 PF 30d ruim · ⚪ ok), sobe nos ramos.
2. **Cot.** (binário, folha) — `0` vazio; `1` indicador âmbar clicável se o SKU está em cotação **aberta** (`Rascunho` | `Em Análise`, ver `COTACAO_ABERTA_STATUSES`). **Clique** abre diálogo (não hover).
3. **Descrição (consolidada)** — árvore camp hier 01–05 (fase 1); depois 4×3.
4. **Estoque** — físico; sublinha `+N virt` quando há pendente aprovado.
5. **Média/dia** — velocidade (base para PF e cotação).
6. **Ponto futuro (30d)** — projeção com estoque efetivo.
7. **Sugestão** — quantidade **calculada pelo sistema** (`max(0, −PF) + média×20`), **somente leitura** na grelha. **Hover só no título** (ⓘ): *até **50 dias de venda** (30d + 20d).*
8. **Qtd. comprador** (coluna extra, folha) — opcional. **Vazia** → usa a Sugestão. **Preenchida** → **sobrescreve** para lista/cotação/envio. Relatórios guardam **Sugerida** + **Efetiva** (comprador ou igual à sugerida).

### Diálogo «Cotações abertas» (clique em Cot. = 1)

- Título: SKU / descrição curta.
- Lista: `numero` · status · qtd · data · **Abrir** (vai à cotação).
- Rodapé: total em cotações; comparação com **Sugestão** Smart Supply (se já cobre, nota «só acompanhar»).
- Acções: **Adicionar sugestão à COT-…** (rascunho preferencial), **Criar nova cotação**, **Cancelar**.
- Cot. = 0: célula não clicável.

## Regras de negócio v1 (contrato de simplicidade)

- **Estoque virtual:** pedido **aprovado** e **não recepcionado** soma ao físico (sem ETA).
- **Efetivo** = físico + virtual (toggle «Estoque virtual» ligado por defeito).
- **PF<sub>30</sub>** = efetivo − média×30.
- **Sugestão (coluna):** mesma fórmula da lista — `max(0, −PF) + média×20`; explicação **30d + 20d** apenas no **hover do cabeçalho** da coluna.
- **Lista → cotação:** copia a sugestão das linhas marcadas (editável na bandeja).
- **Cotação:** rascunho sem fornecedor obrigatório; logística assume recepção ~20d (regra de equipa, exceções no chão).

## Envio para cotação (quem entra)

- Universo = **filtros activos** → folhas com **Sugestão > 0** (árvore recolhida não esconde folhas do recorte).
- **Por defeito:** excluir SKUs com **Cot. = 1** (já em cotação aberta).
- Chip opcional: **Incluir já em cotação**.
- Resumo no envio: *N novos · M ignorados (em cotação)*.

## Integração compra

Bandeja **Lista de compras** → **Enviar para cotação (N)**.

### Quantidade editável vs auditoria (relatórios)

- Na UI, o comprador **pode alterar** a quantidade (bandeja, e opcionalmente inline na coluna Sugestão) por **intuição de mercado** — o sistema não bloqueia.
- Ao gravar na cotação (ou no registo do envio Smart Supply), persistir **sempre dois valores** por linha:
  - **`quantidade_sugerida_sistema`** — calculada por `max(0, −PF) + média×20` **no momento do envio** (imutável depois).
  - **`quantidade`** / **`quantidade_comercial`** — o que o comprador **efetivamente** mandou (editável).
- **Relatórios e PDFs** (cotação, ritmo de compra, export diretoria) mostram **as duas colunas** quando diferem, ex.: `Sugerida (sistema) | Pedida (comprador) | Δ`.
- Tooltip/nota padrão nos relatórios: *«A sugestão é referência automática; a quantidade pedida é decisão do comprador.»*
- Objetivo: **rastreabilidade** — não «culpar o sistema» se a reposição falhar após alteração manual.