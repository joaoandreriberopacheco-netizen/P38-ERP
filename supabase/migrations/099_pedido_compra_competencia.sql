-- 099 — Coluna competencia (YYYY-MM) em pedido_compra — editável; default na criação.
-- Filtro SQL: WHERE competencia = '2026-11' (índice idx_pedido_compra_competencia).

alter table public.pedido_compra
  add column if not exists competencia text
  check (competencia is null or competencia ~ '^\d{4}-\d{2}$');

comment on column public.pedido_compra.competencia is
  'Competência civil YYYY-MM do pedido; editável; preenchida na criação se omitida.';

create index if not exists idx_pedido_compra_competencia
  on public.pedido_compra (competencia);

create or replace function public.trg_pedido_compra_competencia_insert_fn()
returns trigger
language plpgsql
as $$
begin
  if new.competencia is null then
    if new.data_emissao is not null then
      new.competencia := to_char(new.data_emissao, 'YYYY-MM');
    else
      new.competencia := to_char(
        coalesce(new.created_at, now()) at time zone 'America/Rio_Branco',
        'YYYY-MM'
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_pedido_compra_competencia_insert on public.pedido_compra;
create trigger trg_pedido_compra_competencia_insert
  before insert on public.pedido_compra
  for each row
  execute function public.trg_pedido_compra_competencia_insert_fn();