-- Produtos vendidos na loja mas com estoque/compra de terceiro (não entram no faturamento da empresa).
alter table public.produto
  add column if not exists estoque_terceiro boolean not null default false;

comment on column public.produto.estoque_terceiro is
  'Quando true: vendas do produto aparecem no PDV mas são excluídas de totais de faturamento e margem da loja.';