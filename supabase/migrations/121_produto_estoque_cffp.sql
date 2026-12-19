-- Produtos vendidos na loja mas com estoque CFFP (não entram no faturamento da empresa).
alter table public.produto
  add column if not exists estoque_cffp boolean not null default false;

comment on column public.produto.estoque_cffp is
  'Quando true: vendas do produto aparecem no PDV mas são excluídas de totais de faturamento e margem da loja (estoque CFFP).';