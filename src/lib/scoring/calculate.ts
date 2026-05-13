import type { ScoringConfig } from "@/types/database";

export const DEFAULT_SCORING: ScoringConfig = {
  outcome: 3,
  goal_difference_bonus: 1,
  exact_score_bonus: 4,
  champion_bonus: 20,
  top_scorer_bonus: 15,
};

const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);

/**
 * Calcula los puntos de una predicción dado el resultado real y la
 * configuración de scoring de la liga.
 *
 * @returns objeto con los puntos y flags para alimentar `scores`.
 */
export function calculatePoints(
  prediction: { home: number; away: number },
  actual: { home: number; away: number },
  cfg: ScoringConfig = DEFAULT_SCORING
): { points: number; outcome_hit: boolean; diff_hit: boolean; exact: boolean } {
  const predOutcome = sign(prediction.home - prediction.away);
  const actOutcome = sign(actual.home - actual.away);

  if (predOutcome !== actOutcome) {
    return { points: 0, outcome_hit: false, diff_hit: false, exact: false };
  }

  let points = cfg.outcome;
  const diff_hit = prediction.home - prediction.away === actual.home - actual.away;
  const exact = prediction.home === actual.home && prediction.away === actual.away;

  if (diff_hit) points += cfg.goal_difference_bonus;
  if (exact) points += cfg.exact_score_bonus;

  return { points, outcome_hit: true, diff_hit, exact };
}
