# Vendas com estoque de terceiro

## Negócio

Alguns produtos são comprados por um sócio/terceiro, ficam na loja e são vendidos no mesmo PDV, mas **não são faturamento nem margem da empresa** (ex.: tijolo, cesto). O dinheiro pode transitar na gaveta e ser repassado ao dono do estoque sem entrar no financeiro da loja.

## Cadastro (Produto)

- Campo booleano: **`estoque_terceiro`** (padrão `false`).
- Não reutilizar **`ativo`**: `ativo` continua a significar produto ativo/inativo no catálogo.

## Totais e margem

- **Gestão de Vendas / Consulta / Caixa (total útil):** soma só a parte da loja; o valor das linhas com `estoque_terceiro` aparece à parte.
- **Relatório de Margem / KPI do dashboard:** linhas desses produtos são ignoradas (`relatorioMargemCalculos`).
- Pedidos mistos: desconto rateado por linha (mesma lógica da margem).

## Caixa PDV

- **Recolhimento de Caixa** (existente): sai da gaveta e entra na conta financeira configurada (Caixa Geral).
- **Recolhimento Estoque Terceiro** (novo): só debita a conta do caixa PDV; **sem** lançamento financeiro nem crédito em outra conta.

## Fechamento

O relatório de fechamento mostra:

- Vendas (loja)
- Vendas estoque terceiro (quando houver)
- Lista por produto (quantidade e valor líquido)

## Migração

`supabase/migrations/121_produto_estoque_terceiro.sql` — coluna `produto.estoque_terceiro`.