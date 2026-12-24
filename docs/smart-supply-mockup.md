# Smart Supply — mockup desktop (pré-produção)

Referências visuais em `docs/exports/`:

| Ficheiro | Uso |
|----------|-----|
| `smart-supply-desktop-dark-v2-sugestao.jpg` | Mockup escuro + coluna Sugestão |
| `smart-supply-cotacao-dialog-click.jpg` | Diálogo «Cotações abertas» (clique na coluna Cot.) |
| `smart-supply-desktop-dark-v2-sugestao.jpg` | **Alvo UI** modo escuro (grelha) |
| `smart-supply-desktop-dark-reference.jpg` | Mockup escuro v1 (sem Sugestão) |
| `smart-supply-desktop-reference.jpg` | Variante clara (rascunho inicial) |
| `smart-supply-desktop-dark-reference.html` | Pré-visualização local (atualizar img se necessário) |

## Colunas (tree grid)

1. **LED** — semáforo à esquerda (🔴 ruptura · 🟡 PF 30d ruim · ⚪ ok), sobe nos ramos.
2. **Descrição (consolidada)** — árvore camp hier 01–05 (fase 1); depois 4×3.
3. **Estoque** — físico; sublinha `+N virt` quando há pendente aprovado.
4. **Média/dia** — velocidade (base para PF e cotação).
5. **Ponto futuro (30d)** — projeção com estoque efetivo.
6. **Sugestão** — quantidade a pedir na unidade vitrine (`max(0, −PF) + média×20`), editável ao ir para a lista. **Hover / tooltip:** *«Equivalente a até **50 dias de venda**: cobre o horizonte do PF (**30d**) + **20d** de colchão (regra logística).»* No cenário **efetivo ≈ 0**, a sugestão ≈ `média×50`.

## Regras de negócio v1 (contrato de simplicidade)

- **Estoque virtual:** pedido **aprovado** e **não recepcionado** soma ao físico (sem ETA).
- **Efetivo** = físico + virtual (toggle «Estoque virtual» ligado por defeito).
- **PF<sub>30</sub>** = efetivo − média×30.
- **Sugestão (coluna):** mesma fórmula da lista — `max(0, −PF) + média×20`; tooltip explica **30d + 20d = até 50d de venda**.
- **Lista → cotação:** copia a sugestão das linhas marcadas (editável na bandeja).
- **Cotação:** rascunho sem fornecedor obrigatório; logística assume recepção ~20d (regra de equipa, exceções no chão).

## Integração compra

Bandeja fixa **Lista de compras** → botão **Enviar para cotação (N)**.