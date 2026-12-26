-- 125_catalogo_classificacao_linha.sql
-- Entidades auxiliares: classificação 4×3 (etapa→categoria→subcategoria) + linha independente.

create table if not exists public.catalogo_classificacao (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.catalogo_classificacao (id) on delete restrict,
  nivel text not null check (nivel in ('etapa', 'categoria', 'subcategoria')),
  nome text not null,
  codigo text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint catalogo_classificacao_parent_nivel check (
    (nivel = 'etapa' and parent_id is null)
    or (nivel in ('categoria', 'subcategoria') and parent_id is not null)
  )
);

create unique index if not exists uq_catalogo_classificacao_etapa_nome
  on public.catalogo_classificacao (lower(btrim(nome)))
  where nivel = 'etapa';

create unique index if not exists uq_catalogo_classificacao_child_nome
  on public.catalogo_classificacao (parent_id, lower(btrim(nome)))
  where nivel in ('categoria', 'subcategoria');

create index if not exists idx_catalogo_classificacao_parent on public.catalogo_classificacao (parent_id);
create index if not exists idx_catalogo_classificacao_nivel on public.catalogo_classificacao (nivel);

create table if not exists public.catalogo_linha (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  codigo text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_catalogo_linha_nome on public.catalogo_linha (lower(btrim(nome)));

alter table public.produto
  add column if not exists catalogo_subcategoria_id uuid references public.catalogo_classificacao (id) on delete set null;

alter table public.produto
  add column if not exists catalogo_linha_id uuid references public.catalogo_linha (id) on delete set null;

create index if not exists idx_produto_catalogo_subcategoria on public.produto (catalogo_subcategoria_id)
  where catalogo_subcategoria_id is not null;

create index if not exists idx_produto_catalogo_linha on public.produto (catalogo_linha_id)
  where catalogo_linha_id is not null;

comment on table public.catalogo_classificacao is
  'Árvore etapa → categoria → subcategoria (parte 4 do catálogo 4×3).';
comment on table public.catalogo_linha is
  'Linhas de catálogo (camada 4 drill); independente da árvore etapa/categoria/subcategoria.';

drop trigger if exists trg_catalogo_classificacao_updated on public.catalogo_classificacao;
create trigger trg_catalogo_classificacao_updated
before update on public.catalogo_classificacao
for each row execute function public.set_updated_at();

drop trigger if exists trg_catalogo_linha_updated on public.catalogo_linha;
create trigger trg_catalogo_linha_updated
before update on public.catalogo_linha
for each row execute function public.set_updated_at();

alter table public.catalogo_classificacao enable row level security;
alter table public.catalogo_linha enable row level security;

drop policy if exists catalogo_classificacao_select on public.catalogo_classificacao;
create policy catalogo_classificacao_select on public.catalogo_classificacao
  for select to authenticated, anon, service_role using (true);

drop policy if exists catalogo_classificacao_write on public.catalogo_classificacao;
create policy catalogo_classificacao_write on public.catalogo_classificacao
  for all to authenticated using (true) with check (true);

drop policy if exists catalogo_linha_select on public.catalogo_linha;
create policy catalogo_linha_select on public.catalogo_linha
  for select to authenticated, anon, service_role using (true);

drop policy if exists catalogo_linha_write on public.catalogo_linha;
create policy catalogo_linha_write on public.catalogo_linha
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on public.catalogo_classificacao to authenticated, service_role;
grant select, insert, update, delete on public.catalogo_linha to authenticated, service_role;
grant select on public.catalogo_classificacao to anon;
grant select on public.catalogo_linha to anon;