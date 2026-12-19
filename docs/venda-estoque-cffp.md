# Vendas com estoque CFFP

## Negócio

Alguns produtos são comprados fora do estoque da loja (CFFP), ficam na loja e são vendidos no mesmo PDV, mas **não são faturamento nem margem da empresa** (ex.: tijolo, cesto). O dinheiro pode transitar na gaveta e ser repassado sem entrar no financeiro da loja.

## Cadastro (Produto)

- Campo booleano: **`estoque_cffp`** (padrão `false`).
- **Onde marcar:** Produtos → editar → aba **Avançado** → seção **Comportamento no PDV** → **Estoque CFFP**.
- Cada **linha de venda** usa o cadastro do **produto daquela linha** (id no `pedido_venda_item`). Se o tijolo vendido for outro SKU no catálogo, é preciso marcar **esse** produto — não outro com nome parecido.
- Não reutilizar **`ativo`**: `ativo` continua a significar produto ativo/inativo no catálogo.

## Totais e margem

- **Gestão de Vendas / Consulta / Caixa (total útil):** soma só a parte da loja; o valor das linhas com `estoque_cffp` aparece à parte.
- **Relatório de Margem / KPI do dashboard:** linhas desses produtos são ignoradas (`relatorioMargemCalculos`).
- Pedidos mistos: desconto rateado por linha (mesma lógica da margem).
- O KPI **Vendas CFFP** usa o **valor pago** no pedido (com desconto), não a soma bruta das linhas antes do desconto.

## Caixa PDV

- **Recolhimento de Caixa** (existente): sai da gaveta e entra na conta financeira configurada (Caixa Geral).
- **Recolhimento Estoque CFFP** (novo): só debita a conta do caixa PDV; **sem** lançamento financeiro nem crédito em outra conta.

## Fechamento

O relatório de fechamento mostra:

- Vendas (loja)
- Vendas estoque CFFP (quando houver)
- Lista por produto (quantidade e valor líquido)

## Migração

`supabase/migrations/121_produto_estoque_cffp.sql` — coluna `produto.estoque_cffp`.