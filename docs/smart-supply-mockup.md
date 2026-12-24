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

### Sugestão vs coluna «Qtd. comprador» (override)

| Qtd. comprador | O que vai para lista / cotação | Coluna Sugestão |
|----------------|-------------------------------|-----------------|
| vazia | valor da **Sugestão** | intacta (referência) |
| preenchida | valor do **comprador** | **não muda** (continua o cálculo do sistema) |

- **Efetiva** enviada = `coalesce(qtd_comprador, sugestao_sistema)`.
- Bandeja pode repetir os dois campos ou só editar «Qtd. comprador».

### Auditoria em relatórios

- Gravar no envio: **`quantidade_sugerida_sistema`** (snapshot) + **`quantidade_efetiva`** (após override).
- PDF/Excel: **Sugerida | Comprador | Efetiva | Δ** (omitir coluna Comprador se vazia em todo o lote).
- Nota: *«Sugestão automática; override opcional na coluna Qtd. comprador.»*