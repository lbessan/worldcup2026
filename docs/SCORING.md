# Sistema de puntaje

## Reglas por defecto

| Acierto | Puntos base |
|---|---|
| Resultado correcto (1 / X / 2) | 3 |
| Diferencia de goles correcta (no exacto) | +1 (4 total) |
| Marcador exacto | +4 (7 total) |
| Acertar campeón (bonus al final de fase de grupos) | +25 |
| Acertar goleador del Mundial (bonus al final) | +15 |

## Multiplicador por fase

Los partidos de eliminación valen más:

| Fase | Multiplicador |
|---|---:|
| Grupos | x1 |
| 32vos | x1 |
| Octavos | x1.5 |
| Cuartos | x2 |
| Semis | x2.5 |
| 3° puesto | x2 |
| **Final** | **x3** |

Ejemplo: marcador exacto en la final = 7 × 3 = **21 puntos**.

## Algoritmo (Postgres)

La función `public.calculate_prediction_points(...)` en SQL es la fuente de
verdad. Toma:

- Predicción (`pred_home`, `pred_away`)
- Resultado real (`act_home`, `act_away`)
- Fase del partido (para aplicar el multiplicador)
- Config de scoring de la liga (JSONB)

Devuelve `{ points, outcome_hit, diff_hit, exact }`.

## Configuración por liga

Cada liga puede sobrescribir cualquier campo del default. El campo
`leagues.scoring_config` es un JSONB:

```json
{
  "outcome": 3,
  "goal_difference_bonus": 1,
  "exact_score_bonus": 4,
  "champion_bonus": 25,
  "top_scorer_bonus": 15,
  "stage_multipliers": {
    "group":         1,
    "round_of_32":   1,
    "round_of_16":   1.5,
    "quarter_final": 2,
    "semi_final":    2.5,
    "third_place":   2,
    "final":         3
  }
}
```

Si una liga no setea algún campo, se usa el default.

## Recálculo automático

Cuando un partido pasa a `status = 'finished'` con `home_goals` y
`away_goals` no nulos, el trigger `trg_match_recalc_scores` (en
`matches`) dispara:

1. `recalculate_scores_for_match(match_id)` — encuentra todos los
   `(user_id, league_id)` que tienen una predicción en ese partido
   y están en alguna liga.
2. Por cada par, ejecuta `recalculate_scores_for_user_league(user, league)`
   que **recalcula desde cero** sumando todas las predicciones del
   usuario en partidos `finished`, usando el `scoring_config` de la liga.
3. Hace `upsert` en `scores` con los totales actualizados.

Idempotente: si reorden cambian goles o status, recalcula sin acumular.

## Empate en la tabla

Si dos usuarios tienen el mismo `total_points`, se desempata por:

1. Cantidad de marcadores exactos (`exact_count`).
2. Cantidad de predicciones acertadas (`scored_count`).
3. Fecha de creación del perfil (más antiguo gana).

## Tabla en vivo (Realtime)

Las tablas `scores` y `matches` están en la publicación
`supabase_realtime`. El componente `LiveStandings.tsx` se suscribe al
canal `scores:<league_id>` y refetchea cuando llega cualquier cambio.

## Cómo simular el flujo (sin esperar al Mundial)

Usá el endpoint `POST /api/admin/set-match-score` con el header
`x-cron-secret`, o directamente el script PowerShell:

```powershell
# Fijar resultado final
.\scripts\simulate-match.ps1 `
  -BaseUrl "https://worldcup2026-flax-theta.vercel.app" `
  -CronSecret "tu-secret" `
  -ApiId 123 -Home 2 -Away 1

# Simular partido en vivo, gol por gol cada 8 segundos
.\scripts\simulate-match.ps1 `
  -BaseUrl "https://worldcup2026-flax-theta.vercel.app" `
  -CronSecret "tu-secret" `
  -ApiId 123 -Home 2 -Away 1 -Live -StepSeconds 8
```

Mientras corre el script, abrí la página de la liga en otra pestaña y
vas a ver la tabla actualizándose sola con el badge "EN VIVO" pulsando.
