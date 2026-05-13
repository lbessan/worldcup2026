/**
 * Tipos sueltos de dominio que usamos en la app.
 *
 * En Fase 1 los clientes de Supabase están sin genérico tipado para no
 * trabarnos con tipos generados a mano. Cuando configures la CLI con
 * `npx supabase login && supabase link`, podés correr:
 *
 *   npx supabase gen types typescript --linked > src/types/supabase.ts
 *
 * y agregar el genérico <Database> a los `createClient` / `createServerClient`
 * para activar el type-checking completo sobre las queries.
 */

export type MatchStatus = "scheduled" | "live" | "finished" | "postponed" | "cancelled";
export type MatchStage =
  | "group"
  | "round_of_32"
  | "round_of_16"
  | "quarter_final"
  | "semi_final"
  | "third_place"
  | "final";
export type LeagueRole = "owner" | "admin" | "member";

export interface ScoringConfig {
  outcome: number;
  goal_difference_bonus: number;
  exact_score_bonus: number;
  champion_bonus: number;
  top_scorer_bonus: number;
}
