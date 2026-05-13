-- =====================================================================
-- Motor de scoring + recálculo automático + realtime
-- =====================================================================
-- Cuando un partido pasa a status=finished con goles cargados, recalcula
-- el total de puntos de cada (user, league) afectado y actualiza scores.
-- Las tablas matches y scores se publican en supabase_realtime para que
-- el frontend reciba los cambios sin polling.
-- =====================================================================

-- 1) Default extendido de scoring_config con stage_multipliers.
--    Para ligas creadas antes de esta migración, agregamos los multipliers.
alter table public.leagues
  alter column scoring_config set default '{
    "outcome": 3,
    "goal_difference_bonus": 1,
    "exact_score_bonus": 4,
    "champion_bonus": 25,
    "top_scorer_bonus": 15,
    "stage_multipliers": {
      "group": 1,
      "round_of_32": 1,
      "round_of_16": 1.5,
      "quarter_final": 2,
      "semi_final": 2.5,
      "third_place": 2,
      "final": 3
    }
  }'::jsonb;

-- Migrar ligas existentes para que tengan los nuevos campos
update public.leagues
   set scoring_config = scoring_config || '{
     "champion_bonus": 25,
     "top_scorer_bonus": 15,
     "stage_multipliers": {
       "group": 1,
       "round_of_32": 1,
       "round_of_16": 1.5,
       "quarter_final": 2,
       "semi_final": 2.5,
       "third_place": 2,
       "final": 3
     }
   }'::jsonb
 where not (scoring_config ? 'stage_multipliers');

-- 2) Función "pura" que calcula puntos de una predicción dado un resultado.
create or replace function public.calculate_prediction_points(
  p_pred_home int,
  p_pred_away int,
  p_act_home  int,
  p_act_away  int,
  p_stage     text,
  p_cfg       jsonb
) returns jsonb
language plpgsql immutable as $$
declare
  v_outcome_pts int := coalesce((p_cfg->>'outcome')::int, 3);
  v_diff_pts    int := coalesce((p_cfg->>'goal_difference_bonus')::int, 1);
  v_exact_pts   int := coalesce((p_cfg->>'exact_score_bonus')::int, 4);
  v_mult        numeric := 1;
  v_points      numeric := 0;
  v_outcome_hit boolean := false;
  v_diff_hit    boolean := false;
  v_exact       boolean := false;
  v_pred_sign   int := sign(p_pred_home - p_pred_away);
  v_act_sign    int := sign(p_act_home  - p_act_away);
begin
  v_mult := coalesce((p_cfg->'stage_multipliers'->>p_stage)::numeric, 1);

  if v_pred_sign = v_act_sign then
    v_outcome_hit := true;
    v_points := v_outcome_pts;

    if (p_pred_home - p_pred_away) = (p_act_home - p_act_away) then
      v_diff_hit := true;
      v_points := v_points + v_diff_pts;
    end if;

    if p_pred_home = p_act_home and p_pred_away = p_act_away then
      v_exact := true;
      v_points := v_points + v_exact_pts;
    end if;
  end if;

  v_points := round(v_points * v_mult);

  return jsonb_build_object(
    'points',      v_points::int,
    'outcome_hit', v_outcome_hit,
    'diff_hit',    v_diff_hit,
    'exact',       v_exact
  );
end;
$$;

-- 3) Recalcula scores agregados para un par (user, league) desde cero.
--    Es idempotente: corre sobre todos los partidos finalizados.
create or replace function public.recalculate_scores_for_user_league(
  p_user_id   uuid,
  p_league_id uuid
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cfg jsonb;
begin
  select scoring_config into v_cfg from public.leagues where id = p_league_id;
  if v_cfg is null then return; end if;

  with computed as (
    select public.calculate_prediction_points(
      p.home_goals, p.away_goals,
      m.home_goals, m.away_goals,
      m.stage::text,
      v_cfg
    ) as result
    from public.predictions p
    join public.matches m on m.id = p.match_id
    where p.user_id = p_user_id
      and m.status  = 'finished'
      and m.home_goals is not null
      and m.away_goals is not null
  ),
  agg as (
    select
      coalesce(sum((result->>'points')::int), 0)                                     as total_points,
      count(*)                                                                       as predictions_count,
      count(*) filter (where (result->>'points')::int > 0)                           as scored_count,
      count(*) filter (where (result->>'exact')::boolean)                            as exact_count
    from computed
  )
  insert into public.scores (league_id, user_id, total_points, predictions_count, scored_count, exact_count, updated_at)
  select p_league_id, p_user_id, total_points, predictions_count, scored_count, exact_count, now()
    from agg
  on conflict (league_id, user_id) do update set
    total_points      = excluded.total_points,
    predictions_count = excluded.predictions_count,
    scored_count      = excluded.scored_count,
    exact_count       = excluded.exact_count,
    updated_at        = now();
end;
$$;

-- 4) Recalcula scores para todos los usuarios/ligas afectados por un partido.
create or replace function public.recalculate_scores_for_match(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  for r in (
    select distinct p.user_id, lm.league_id
      from public.predictions p
      join public.league_members lm on lm.user_id = p.user_id
     where p.match_id = p_match_id
  ) loop
    perform public.recalculate_scores_for_user_league(r.user_id, r.league_id);
  end loop;
end;
$$;

-- 5) Trigger: cuando un partido pasa a finished o cambia el marcador final,
--    dispara el recálculo de scores.
create or replace function public.on_match_finished_recalc()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'finished'
     and new.home_goals is not null
     and new.away_goals is not null
     and (
       coalesce(old.status::text, '') is distinct from new.status::text
       or coalesce(old.home_goals, -1) is distinct from new.home_goals
       or coalesce(old.away_goals, -1) is distinct from new.away_goals
     )
  then
    perform public.recalculate_scores_for_match(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_match_recalc_scores on public.matches;
create trigger trg_match_recalc_scores
  after update on public.matches
  for each row execute function public.on_match_finished_recalc();

-- 6) Habilitar Realtime para que el frontend reciba cambios sin polling.
--    (Si la publicación ya está, no falla.)
do $$ begin
  alter publication supabase_realtime add table public.scores;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null;
end $$;
