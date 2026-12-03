-- Closet: outfits favoritos.
--
--  * closet_outfits          un outfit guardado por el usuario (el "me gusta").
--  * closet_outfit_prendas   qué prenda va en cada ranura del outfit (gorra, capa1..3, bottom, calzado, accesorio).
--
-- Normalización: el outfit no guarda su "firma" (se deriva de sus filas hijas, la calcula la app con firmaOutfit)
-- → sin redundancia. Una fila hija = (outfit, ranura) → prenda; sin dependencias multivaluadas → 4FN.
-- FKs compuestas (fk, user_id), mismo patrón que el resto del esquema, para que un outfit solo use prendas propias.
--
-- Al borrar una prenda, sus filas en closet_outfit_prendas se borran en cascada y el trigger borra el outfit
-- completo: un favorito que ya no se puede armar desaparece.
--
-- Cambio ADITIVO. Ejecutar completo en el SQL Editor de Supabase (una sola transacción). Requiere 20261107_closet.sql.

begin;

-- 0. Guardia ------------------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.closet_prendas') is null then
    raise exception 'closet_outfits: falta la tabla closet_prendas (correr antes 20261107_closet.sql)';
  end if;
end $$;

-- 1. Tablas ---------------------------------------------------------------------------------------
create table closet_outfits (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint closet_outfits_id_user_key unique (id, user_id)
);
create index idx_closet_outfits_user_created on closet_outfits (user_id, created_at desc);

create table closet_outfit_prendas (
  outfit_id  uuid not null,
  user_id    uuid not null,
  ranura     text not null,
  prenda_id  uuid not null,
  constraint closet_outfit_prendas_pkey primary key (outfit_id, ranura),
  constraint closet_outfit_prendas_prenda_key unique (outfit_id, prenda_id),
  constraint closet_outfit_prendas_ranura_ck
    check (ranura in ('gorra', 'capa1', 'capa2', 'capa3', 'bottom', 'calzado', 'accesorio')),
  constraint closet_outfit_prendas_outfit_fk foreign key (outfit_id, user_id)
    references closet_outfits (id, user_id) on delete cascade,
  constraint closet_outfit_prendas_prenda_fk foreign key (prenda_id, user_id)
    references closet_prendas (id, user_id) on delete cascade
);
create index idx_closet_outfit_prendas_prenda on closet_outfit_prendas (prenda_id);

-- 2. Un outfit al que le falta una prenda se borra completo -----------------------------------------
create function closet_outfit_borrar_incompleto() returns trigger
language plpgsql as $$
begin
  delete from closet_outfits where id = old.outfit_id;
  return null;
end $$;

create trigger closet_outfit_prendas_borrar_incompleto
  after delete on closet_outfit_prendas
  for each row execute function closet_outfit_borrar_incompleto();

-- 3. RLS ----------------------------------------------------------------------------------------
alter table closet_outfits        enable row level security;
alter table closet_outfit_prendas enable row level security;

create policy "closet_outfits: own rows" on closet_outfits
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "closet_outfit_prendas: own rows" on closet_outfit_prendas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Aserciones -----------------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.closet_outfits') is null or to_regclass('public.closet_outfit_prendas') is null then
    raise exception 'closet_outfits: no se crearon las tablas';
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'closet_outfit_prendas_borrar_incompleto') then
    raise exception 'closet_outfits: no se creó el trigger';
  end if;
  raise notice 'closet_outfits ok: tablas, trigger y políticas creados';
end $$;

commit;

-- Rollback (borra los favoritos):
--   begin;
--   drop table if exists closet_outfit_prendas;
--   drop table if exists closet_outfits;
--   drop function if exists closet_outfit_borrar_incompleto();
--   commit;
