-- Closet: viajes (la maleta).
--
--  * closet_viajes          un viaje del usuario: nombre y cuántos días dura.
--  * closet_viaje_prendas   qué prendas del closet van en la maleta de ese viaje.
--
-- La maleta solo guarda referencias (viaje, prenda): no copia imágenes ni datos de la prenda, así que un viaje
-- ocupa unos bytes. Borrar el viaje borra sus filas en cascada y deja el closet intacto; borrar una prenda del
-- closet la saca de todas las maletas.
--
-- Normalización: closet_viajes depende solo de su id; closet_viaje_prendas es una relación pura (viaje, prenda)
-- sin atributos → 4FN. FKs compuestas (fk, user_id), mismo patrón que el resto del esquema, para que una maleta
-- solo use prendas propias.
--
-- Cambio ADITIVO. Ejecutar completo en el SQL Editor de Supabase (una sola transacción). Requiere 20261107_closet.sql.

begin;

-- 0. Guardia ------------------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.closet_prendas') is null then
    raise exception 'closet_viajes: falta la tabla closet_prendas (correr antes 20261107_closet.sql)';
  end if;
end $$;

-- 1. Tablas ---------------------------------------------------------------------------------------
create table closet_viajes (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  nombre      text        not null,
  dias        smallint    not null,
  created_at  timestamptz not null default now(),
  constraint closet_viajes_id_user_key unique (id, user_id),
  constraint closet_viajes_nombre_ck check (char_length(btrim(nombre)) between 1 and 60),
  constraint closet_viajes_dias_ck check (dias between 1 and 60)
);
create index idx_closet_viajes_user_created on closet_viajes (user_id, created_at desc);

create table closet_viaje_prendas (
  viaje_id   uuid not null,
  user_id    uuid not null,
  prenda_id  uuid not null,
  constraint closet_viaje_prendas_pkey primary key (viaje_id, prenda_id),
  constraint closet_viaje_prendas_viaje_fk foreign key (viaje_id, user_id)
    references closet_viajes (id, user_id) on delete cascade,
  constraint closet_viaje_prendas_prenda_fk foreign key (prenda_id, user_id)
    references closet_prendas (id, user_id) on delete cascade
);
create index idx_closet_viaje_prendas_prenda on closet_viaje_prendas (prenda_id);

-- 2. RLS ----------------------------------------------------------------------------------------
alter table closet_viajes        enable row level security;
alter table closet_viaje_prendas enable row level security;

create policy "closet_viajes: own rows" on closet_viajes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "closet_viaje_prendas: own rows" on closet_viaje_prendas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. Aserciones -----------------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.closet_viajes') is null or to_regclass('public.closet_viaje_prendas') is null then
    raise exception 'closet_viajes: no se crearon las tablas';
  end if;
  raise notice 'closet_viajes ok: tablas y políticas creadas';
end $$;

commit;

-- Rollback (borra los viajes; el closet no se toca):
--   begin;
--   drop table if exists closet_viaje_prendas;
--   drop table if exists closet_viajes;
--   commit;
