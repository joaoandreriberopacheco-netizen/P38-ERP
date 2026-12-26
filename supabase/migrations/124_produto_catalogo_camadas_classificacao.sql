-- 124_produto_catalogo_camadas_classificacao.sql
-- Camada 4 do catálogo em colunas (Supabase = fonte da verdade).
-- SKU = campo_hierarquico_1..3 + nome; classificação = catalogo_* + h4/h5 + categoria_nome.

alter table public.produto add column if not exists catalogo_etapa text;
alter table public.produto add column if not exists catalogo_categoria text;

comment on column public.produto.catalogo_etapa is
  'Classificação catálogo (camada 1): etapa de negócio. Não compõe o nome do SKU.';
comment on column public.produto.catalogo_categoria is
  'Classificação catálogo (camada 2): categoria drill (texto livre). Distinto de categoria_nome (lista A–J).';
comment on column public.produto.campo_hierarquico_1 is 'Composição SKU: produto compra (obrigatório).';
comment on column public.produto.campo_hierarquico_2 is 'Composição SKU: atributo 1.';
comment on column public.produto.campo_hierarquico_3 is 'Composição SKU: atributo 2.';
comment on column public.produto.campo_hierarquico_4 is 'Classificação catálogo: linha.';
comment on column public.produto.campo_hierarquico_5 is 'Classificação catálogo: subcategoria.';

create index if not exists idx_produto_catalogo_etapa on public.produto (catalogo_etapa)
  where catalogo_etapa is not null and btrim(catalogo_etapa) <> '';

create index if not exists idx_produto_catalogo_categoria on public.produto (catalogo_categoria)
  where catalogo_categoria is not null and btrim(catalogo_categoria) <> '';

-- Backfill etapa a partir de tags legadas `etapa:...` (tags = jsonb array de strings)
update public.produto p
set catalogo_etapa = src.etapa
from (
  select
    id,
    (
      select regexp_replace(elem, '^etapa:', '', 'i')
      from jsonb_array_elements_text(coalesce(tags, '[]'::jsonb)) as elem
      where elem ~* '^etapa:'
      limit 1
    ) as etapa
  from public.produto
) src
where p.id = src.id
  and src.etapa is not null
  and btrim(src.etapa) <> ''
  and (p.catalogo_etapa is null or btrim(p.catalogo_etapa) = '');