-- Run this once in the Supabase SQL editor.
-- Healthy Paws Challenge: players (name, phone, pet) + finished runs + public leaderboard.

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 24),
  phone text,
  pet text check (pet is null or pet in ('dog', 'cat')),
  created_at timestamptz not null default now()
);

alter table public.players add column if not exists phone text;
alter table public.players add column if not exists pet text;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'players_pet_check'
  ) then
    alter table public.players
      add constraint players_pet_check check (pet is null or pet in ('dog', 'cat'));
  end if;
end $$;

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  client_run_id uuid not null unique,
  score integer not null check (score between 0 and 2000),
  healthy_collected integer not null default 0 check (healthy_collected between 0 and 200),
  junk_collected integer not null default 0 check (junk_collected between 0 and 200),
  finished_at timestamptz not null default now(),
  status text not null default 'completed' check (status = 'completed'),
  created_at timestamptz not null default now()
);

create index if not exists game_sessions_player_score_idx
  on public.game_sessions (player_id, score desc, healthy_collected desc);

create index if not exists players_phone_idx
  on public.players (phone)
  where phone is not null;

-- One row per name: that player's best finished run.
-- Same score: the run with more good food stays. Then the earlier finish.
create or replace view public.leaderboard
with (security_invoker = false) as
select
  best.name,
  best.score,
  best.healthy,
  best.junk
from (
  select distinct on (lower(btrim(p.name)))
    btrim(p.name) as name,
    s.score,
    s.healthy_collected as healthy,
    s.junk_collected as junk
  from public.game_sessions s
  join public.players p on p.id = s.player_id
  where s.status = 'completed'
  order by lower(btrim(p.name)), s.score desc, s.healthy_collected desc, s.finished_at asc
) best;

alter table public.players enable row level security;
alter table public.game_sessions enable row level security;

revoke all on table public.players from anon, authenticated;
revoke all on table public.game_sessions from anon, authenticated;
revoke all on table public.leaderboard from anon, authenticated;
grant select on table public.leaderboard to anon, authenticated;

-- Drop old overloads if present, then create the Healthy Paws submit RPC.
drop function if exists public.submit_score(text, integer, integer, integer, uuid);
drop function if exists public.submit_score(text, integer, integer, integer, uuid, text, text);

create or replace function public.submit_score(
  player_name text,
  player_score integer,
  player_healthy integer,
  player_junk integer,
  run_id uuid,
  player_phone text default null,
  player_pet text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_name text := btrim(player_name);
  clean_phone text := nullif(regexp_replace(coalesce(player_phone, ''), '\D', '', 'g'), '');
  clean_pet text := lower(btrim(coalesce(player_pet, '')));
  rider_id uuid;
begin
  if clean_name is null or char_length(clean_name) < 1 or char_length(clean_name) > 24 then
    raise exception 'invalid name';
  end if;
  if player_score is null or player_score < 0 or player_score > 2000 then
    raise exception 'invalid score';
  end if;
  if player_healthy is null or player_healthy < 0 or player_healthy > 200 then
    raise exception 'invalid healthy count';
  end if;
  if player_junk is null or player_junk < 0 or player_junk > 200 then
    raise exception 'invalid junk count';
  end if;
  if run_id is null then
    raise exception 'invalid run';
  end if;
  if clean_pet is not null and clean_pet <> '' and clean_pet not in ('dog', 'cat') then
    raise exception 'invalid pet';
  end if;
  if clean_pet = '' then
    clean_pet := null;
  end if;

  if exists (select 1 from public.game_sessions where client_run_id = run_id) then
    return;
  end if;

  -- Prefer existing player by phone so name/phone stay linked across runs.
  if clean_phone is not null then
    select id into rider_id
    from public.players
    where phone = clean_phone
    order by created_at asc
    limit 1;

    if rider_id is not null then
      update public.players
      set
        name = clean_name,
        pet = coalesce(clean_pet, pet)
      where id = rider_id;
    end if;
  end if;

  if rider_id is null then
    insert into public.players (name, phone, pet)
    values (clean_name, clean_phone, clean_pet)
    returning id into rider_id;
  end if;

  insert into public.game_sessions (
    player_id,
    client_run_id,
    score,
    healthy_collected,
    junk_collected,
    status
  )
  values (
    rider_id,
    run_id,
    player_score,
    player_healthy,
    player_junk,
    'completed'
  );
exception
  when unique_violation then
    return;
end;
$$;

revoke all on function public.submit_score(text, integer, integer, integer, uuid, text, text) from public;
grant execute on function public.submit_score(text, integer, integer, integer, uuid, text, text) to anon, authenticated;
