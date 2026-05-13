-- =====================================================================
-- Default league por organización + auto-join al sign-up
-- =====================================================================
-- Modelo: cada `organization` puede tener UNA liga marcada como
-- `is_default = true`. Cuando un usuario nuevo se loguea, el trigger
-- handle_new_user crea su profile + (si existe) lo agrega como `member`
-- a la liga default de su org.
-- =====================================================================

-- 1. Columna is_default
alter table public.leagues
  add column if not exists is_default boolean not null default false;

-- Garantizamos como máximo UNA liga default por org.
create unique index if not exists leagues_one_default_per_org
  on public.leagues(organization_id)
  where is_default;

-- 2. Reescribimos handle_new_user para que también sume al usuario a la
--    liga default de la org (si existe).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_domain         text;
  v_org_id         uuid;
  v_default_league uuid;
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

  -- Auto-join a la liga default de la org, si existe
  select id into v_default_league
  from public.leagues
  where organization_id = v_org_id and is_default
  limit 1;

  if v_default_league is not null then
    insert into public.league_members(league_id, user_id, role)
    values (v_default_league, new.id, 'member')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

-- 3. Política RLS para que los owners/admins puedan UPDATE is_default
-- (ya cubierto por la policy "leagues: update by owner/admin" existente)
