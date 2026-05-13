# Sistema de puntaje

## Reglas por defecto

| Acierto | Puntos |
|---|---|
| Resultado correcto (1 / X / 2) | 3 |
| Diferencia de goles correcta (no marcador exacto) | +1 (4 total) |
| Marcador exacto | +4 (7 total) |
| Acertar al campeón (bonus al final de fase de grupos) | +20 |
| Acertar goleador del Mundial (bonus al final) | +15 |

> **Diferencia de goles correcta** significa: acertaste el resultado *y* la diferencia. Ejemplo: predicción 2-1, real 3-2 → resultado correcto (local gana) + diferencia correcta (+1) = **4 puntos**.

## Algoritmo

```ts
// src/lib/scoring/calculate.ts
export function calculatePoints(
  prediction: { home: number; away: number },
  actual: { home: number; away: number }
): number {
  const predOutcome = sign(prediction.home - prediction.away);
  const actOutcome  = sign(actual.home - actual.away);

  if (predOutcome !== actOutcome) return 0;          // 0 si erró el resultado

  // Resultado acertado
  let pts = 3;

  const predDiff = prediction.home - prediction.away;
  const actDiff  = actual.home - actual.away;

  if (predDiff === actDiff) pts += 1;                 // diferencia exacta
  if (prediction.home === actual.home &&
      prediction.away === actual.away) pts += 3;      // marcador exacto

  return pts;
}

const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
```

## Configuración por liga

Cada liga puede sobrescribir los puntajes default. El campo `leagues.scoring_config` es un JSONB:

```json
{
  "outcome": 3,
  "goal_difference_bonus": 1,
  "exact_score_bonus": 4,
  "champion_bonus": 20,
  "top_scorer_bonus": 15
}
```

Si una liga no setea `scoring_config`, se usan los defaults.

## Recálculo

El recálculo de scores se dispara cuando un partido pasa a `finished`:

1. `/api/sync-results` (cron en Fase 2) detecta cambio `live → finished`.
2. Para cada `prediction` del partido, ejecuta `calculatePoints` con la config de la liga del usuario.
3. Upsert en tabla `scores` (`league_id`, `user_id`, `total_points`, `predictions_count`, `exact_count`).

Se hace en una transacción Postgres para que la tabla no quede en estado inconsistente durante el cálculo.

## Empate en la tabla

Si dos usuarios tienen el mismo `total_points`, ordenar por:
1. Cantidad de marcadores exactos (`exact_count`).
2. Cantidad total de predicciones acertadas con cualquier puntaje (`scored_count`).
3. Fecha de creación del perfil (más antiguo gana — historia en la liga).
