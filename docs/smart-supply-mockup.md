# Smart Supply — mockup desktop (pré-produção)

Referências visuais em `docs/exports/`:

| Ficheiro | Uso |
|----------|-----|
| `smart-supply-desktop-dark-reference.jpg` | **Alvo UI** modo escuro (finance/ops) |
| `smart-supply-desktop-reference.jpg` | Variante clara (rascunho inicial) |
| `smart-supply-desktop-dark-reference.html` | Pré-visualização local do mockup escuro |

## Colunas (tree grid)

1. **LED** — semáforo à esquerda (🔴 ruptura · 🟡 PF 30d ruim · ⚪ ok), sobe nos ramos.
2. **Descrição (consolidada)** — árvore camp hier 01–05 (fase 1); depois 4×3.
3. **Estoque** — físico; sublinha `+N virt` quando há pendente aprovado.
4. **Média/dia** — velocidade (base para PF e cotação).
5. **Ponto futuro (30d)** — projeção com estoque efetivo.

## Regras de negócio v1 (contrato de simplicidade)

- **Estoque virtual:** pedido **aprovado** e **não recepcionado** soma ao físico (sem ETA).
- **Efetivo** = físico + virtual (toggle «Estoque virtual» ligado por defeito).
- **PF<sub>30</sub>** = efetivo − média×30.
- **Lista → cotação:** quantidade sugerida = `max(0, −PF) + média×20` (editável na bandeja).
- **Cotação:** rascunho sem fornecedor obrigatório; logística assume recepção ~20d (regra de equipa, exceções no chão).

## Integração compra

Bandeja fixa **Lista de compras** → botão **Enviar para cotação (N)**.