alter table public.turno_caixa
  add column if not exists total_vendas_cffp numeric(14, 2) not null default 0;

comment on column public.turno_caixa.total_vendas_cffp is
  'Valor das vendas de produtos estoque CFFP no turno (não incluído em total_vendas da loja).';