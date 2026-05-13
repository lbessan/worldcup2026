-- =====================================================================
-- Prode Mundial 2026 — schema inicial
-- =====================================================================
-- Convenciones:
--   * Todas las tablas tienen created_at/updated_at.
--   * IDs externos (de API-Football) se guardan en columnas *_api_id INTEGER
--     para poder hacer upsert sin depender de orden de inserción.
--   * RLS está activado en todas las tablas con datos de usuario.
-- =====================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- organizations  (= empresa, una por dominio de email)
-- ---------------------------------------------------------------------
create table public.organizations (
  id           uuid primary key default uuid_generate_v4(),
  domain       text not null unique,                -- "miempresa.com"
  display_name text not null,                       -- "Mi Empresa SA"
  logo_url     text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- profiles  (1-1 con auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email           text not null,
  display_name    text,
  avatar_url      text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.profiles(organization_id);

-- ---------------------------------------------------------------------
-- teams  (48 selecciones — populado por sync con API-Football)
-- ---------------------------------------------------------------------
create table public.teams (
  id          uuid primary key default uuid_generate_v4(),
  api_id      integer not null unique,             -- ID en API-Football
  name        text not null,
  short_name  text,                                 -- "ARG", "BRA"
  flag_url    text,
  group_code  text,                                 -- "A".."L" (12 grupos en WC2026)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- matches  (104 partidos del Mundial — populado por sync)
-- ---------------------------------------------------------------------
create type match_status as enum ('scheduled','live','finished','postponed','cancelled');
create type match_stage  as enum ('group','round_of_32','round_of_16','quarter_final','semi_final','third_place','final');

create table public.matches (
  id              uuid primary key default uuid_generate_v4(),
  api_id          integer not null unique,
  stage           match_stage not null,
  group_code      text,                              -- "A".."L" en fase de grupos
  matchday        integer,                           -- jornada dentro del grupo (1..3)
  home_team_id    uuid references public.teams(id),
  away_team_id    uuid references public.teams(id),
  kickoff_at      timestamptz not null,
  venue           text,
  city            text,
  status          match_status not null default 'scheduled',
  home_goals      integer,
  away_goals      integer,
  home_goals_ht   integer,                           -- halftime
  away_goals_ht   integer,
  winner_team_id  uuid references public.teams(id),  -- útil para etapas de eliminación
  updated_at      timestamptz not null default now()
);
create index on public.matches(kickoff_at);
create index on public.matches(status);
create index on public.matches(stage);

-- ---------------------------------------------------------------------
-- leagues  (liga de pronósticos dentro de una organization)
-- ---------------------------------------------------------------------
create table public.leagues (
  id              uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name            text not null,
  description     text,
  join_code       text not null unique,              -- 8 chars alfanuméricos
  scoring_config  jsonb not null default '{
    "outcome": 3,
    "goal_difference_bonus": 1,
    "exact_score_bonus": 4,
    "champion_bonus": 20,
    "top_scorer_bonus": 15
  }'::jsonb,
  created_by      uuid not null references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.leagues(organization_id);

-- ---------------------------------------------------------------------
-- league_members
-- ---------------------------------------------------------------------
create type league_role as enum ('owner','admin','member');

create table public.league_members (
  league_id  uuid not null references public.leagues(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role       league_role not null default 'member',
  joined_at  timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index on public.league_members(user_id);

-- ---------------------------------------------------------------------
-- predictions
-- ---------------------------------------------------------------------
create table public.predictions (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  match_id    uuid not null references public.matches(id) on delete cascade,
  home_goals  integer not null check (home_goals >= 0 and home_goals <= 20),
  away_goals  integer not null check (away_goals >= 0 and away_goals <= 20),
  locked_at   timestamptz,                            -- se setea al kickoff
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, match_id)
);
create index on public.predictions(match_id);
create index on public.predictions(user_id);

-- ---------------------------------------------------------------------
-- scores  (cache de puntaje por usuario por liga)
-- ---------------------------------------------------------------------
create table public.scores (
  league_id          uuid not null references public.leagues(id) on delete cascade,
  user_id            uuid not null references public.profiles(id) on delete cascade,
  total_points       integer not null default 0,
  predictions_count  integer not null default 0,
  scored_count       integer not null default 0,     -- predicciones con > 0 pts
  exact_count        integer not null default 0,     -- marcadores exactos
  updated_at         timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index on public.scores(league_id, total_points desc);

-- =====================================================================
-- Trigger: updated_at automático
-- =====================================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  for t in select unnest(array[
    'organizations','profiles','teams','matches',
    'leagues','predictions'
  ]) loop
    execute format(
      'create trigger trg_%I_updated before update on public.%I
         for each row execute function public.set_updated_at()', t, t);
  end loop;
end$$;

-- =====================================================================
-- Trigger: cuando un usuario nuevo se registra en auth.users,
-- creamos su profile y la organization si no existe.
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_domain text;
  v_org_id uuid;
begin
  v_domain := split_part(new.email, '@', 2);

  -- Upsert organization
  insert into public.organizations(domain, display_name)
  values (v_domain, initcap(split_part(v_domain, '.', 1)))
  on conflict (domain) do update set updated_at = now()
  returning id into v_org_id;

  -- Crear profile
  insert into public.profiles(id, organization_id, email, display_name, avatar_url)
  values (
    new.id,
    v_org_id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.email),
    new.raw_user_meta_data->>'avatar_url'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Trigger: bloquear predicciones al kickoff
-- =====================================================================
create or replace function public.lock_prediction_on_kickoff()
returns trigger language plpgsql as $$
declare v_kickoff timestamptz;
begin
  select kickoff_at into v_kickoff from public.matches where id = new.match_id;
  if v_kickoff is not null and now() >= v_kickoff then
    raise exception 'prediction_locked: el partido ya comenzó';
  end if;
  return new;
end;
$$;

create trigger trg_predictions_lock
  before insert or update on public.predictions
  for each row execute function public.lock_prediction_on_kickoff();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.organizations  enable row level security;
alter table public.profiles       enable row level security;
alter table public.teams          enable row level security;
alter table public.matches        enable row level security;
alter table public.leagues        enable row level security;
alter table public.league_members enable row level security;
alter table public.predictions    enable row level security;
alter table public.scores         enable row level security;

-- Helper: organization_id del usuario actual
create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

-- organizations: cada usuario ve solo la suya
create policy "org: self read" on public.organizations
  for select using (id = public.current_org_id());

-- profiles: ver perfiles de la misma org
create policy "profile: read same org" on public.profiles
  for select using (organization_id = public.current_org_id());
create policy "profile: update self" on public.profiles
  for update using (id = auth.uid());

-- teams y matches: público (lectura libre para usuarios autenticados)
create policy "teams: read auth" on public.teams
  for select using (auth.uid() is not null);
create policy "matches: read auth" on public.matches
  for select using (auth.uid() is not null);

-- leagues: visibles a miembros de la misma org
create policy "leagues: read same org" on public.leagues
  for select using (organization_id = public.current_org_id());
create policy "leagues: insert in own org" on public.leagues
  for insert with check (organization_id = public.current_org_id() and created_by = auth.uid());
create policy "leagues: update by owner/admin" on public.leagues
  for update using (
    exists (
      select 1 from public.league_members lm
      where lm.league_id = leagues.id
        and lm.user_id = auth.uid()
        and lm.role in ('owner','admin')
    )
  );

-- league_members: ver miembros de ligas en las que estoy
create policy "members: read own leagues" on public.league_members
  for select using (
    exists (
      select 1 from public.league_members me
      where me.league_id = league_members.league_id and me.user_id = auth.uid()
    )
  );
create policy "members: join (self)" on public.league_members
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.leagues l
      where l.id = league_id and l.organization_id = public.current_org_id()
    )
  );
create policy "members: leave (self)" on public.league_members
  for delete using (user_id = auth.uid());

-- predictions: solo el propio usuario las maneja, pero los miembros
-- de la liga las pueden ver una vez que el partido empezó (locked_at != null)
create policy "predictions: read own" on public.predictions
  for select using (user_id = auth.uid());
create policy "predictions: read locked of league mates" on public.predictions
  for select using (
    locked_at is not null
    and exists (
      select 1
      from public.league_members lm_self
      join public.league_members lm_other on lm_other.league_id = lm_self.league_id
      where lm_self.user_id  = auth.uid()
        and lm_other.user_id = predictions.user_id
    )
  );
create policy "predictions: insert/update own" on public.predictions
  for insert with check (user_id = auth.uid());
create policy "predictions: update own pre-kickoff" on public.predictions
  for update using (user_id = auth.uid() and locked_at is null);

-- scores: visibles dentro de la liga
create policy "scores: read in own leagues" on public.scores
  for select using (
    exists (
      select 1 from public.league_members lm
      where lm.league_id = scores.league_id and lm.user_id = auth.uid()
    )
  );

-- =====================================================================
-- Función: generate_join_code  (8 chars alfanuméricos sin ambigüedad)
-- =====================================================================
create or replace function public.generate_join_code()
returns text language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- sin 0,O,1,I
  code text := '';
  i int;
begin
  for i in 1..8 loop
    code := code || substr(alphabet, 1 + floor(random()*length(alphabet))::int, 1);
  end loop;
  return code;
end;
$$;
