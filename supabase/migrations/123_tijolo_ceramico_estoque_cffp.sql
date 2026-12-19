-- Produto vendido hoje como estoque do sócio (CFFP); flag não estava ligada no cadastro.
update public.produto
set estoque_cffp = true
where id = '20428921-0fc2-4e14-864f-ac2a26732377';

comment on column public.produto.estoque_cffp is
  'Venda na loja sem faturamento/margem da empresa (ex.: tijolo/seixo CFFP).';