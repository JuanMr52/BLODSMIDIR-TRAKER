-- Bloodsmidir Tracker · esquema mínimo (Supabase / PostgreSQL)

create table members (
  id               text primary key,          -- ID exacto del jugador en Albion
  name             text not null,
  guild_id         text not null,
  role             text default 'Sin datos',  -- Tanque, Healer, DPS Melee, DPS Ranged, Soporte
  recent_weapons   jsonb default '[]',        -- [{type:"T8_MAIN_SWORD@2", count:5}, ...]
  roles_updated_at timestamptz,
  active           boolean default true,      -- false si ya no está en el gremio
  updated_at       timestamptz default now()
);

create table fame_snapshots (
  id             bigserial primary key,
  player_id      text references members(id) on delete cascade,
  captured_at    timestamptz not null default now(),
  pvp_fame       bigint default 0,
  pve_fame       bigint default 0,
  gathering_fame bigint default 0,
  crafting_fame  bigint default 0,
  total_fame     bigint default 0
);
create index on fame_snapshots (player_id, captured_at desc);

-- Ranking de fama ganada en las últimas 24 h
create view leaderboard_24h as
select m.id, m.name, m.role,
       l.total_fame - coalesce(o.total_fame, l.total_fame) as fame_24h
from members m
join lateral (
  select total_fame from fame_snapshots
  where player_id = m.id order by captured_at desc limit 1) l on true
left join lateral (
  select total_fame from fame_snapshots
  where player_id = m.id and captured_at <= now() - interval '24 hours'
  order by captured_at desc limit 1) o on true
where m.active
order by fame_24h desc;

-- Inactivos: 0 de fama ganada en los últimos N días
-- (solo incluye jugadores con al menos N días de historial)
create function inactive_members(days int default 3)
returns table (id text, name text, fame_gain bigint)
language sql stable as $$
  select m.id, m.name, l.total_fame - o.total_fame
  from members m
  join lateral (
    select total_fame from fame_snapshots
    where player_id = m.id order by captured_at desc limit 1) l on true
  join lateral (
    select total_fame from fame_snapshots
    where player_id = m.id
      and captured_at <= now() - make_interval(days => days)
    order by captured_at desc limit 1) o on true
  where m.active and l.total_fame - o.total_fame = 0;
$$;
