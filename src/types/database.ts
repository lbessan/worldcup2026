/**
 * Tipos de DB generados a mano para la Fase 1.
 * En producción se regeneran con: `supabase gen types typescript`.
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

export interface Organization {
  id: string;
  domain: string;
  display_name: string;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  organization_id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  api_id: number;
  name: string;
  short_name: string | null;
  flag_url: string | null;
  group_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  api_id: number;
  stage: MatchStage;
  group_code: string | null;
  matchday: number | null;
  home_team_id: string | null;
  away_team_id: string | null;
  kickoff_at: string;
  venue: string | null;
  city: string | null;
  status: MatchStatus;
  home_goals: number | null;
  away_goals: number | null;
  home_goals_ht: number | null;
  away_goals_ht: number | null;
  winner_team_id: string | null;
  updated_at: string;
}

export interface League {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  join_code: string;
  scoring_config: ScoringConfig;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface LeagueMember {
  league_id: string;
  user_id: string;
  role: LeagueRole;
  joined_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  match_id: string;
  home_goals: number;
  away_goals: number;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Score {
  league_id: string;
  user_id: string;
  total_points: number;
  predictions_count: number;
  scored_count: number;
  exact_count: number;
  updated_at: string;
}

/* ----------------------- Tipo compuesto Database -------------------- */

type Row<T> = T;
type Insert<T> = Partial<T> & Pick<T, Extract<keyof T, never>>;
type Update<T> = Partial<T>;

export interface Database {
  public: {
    Tables: {
      organizations:  { Row: Row<Organization>;  Insert: Insert<Organization>;  Update: Update<Organization>  };
      profiles:       { Row: Row<Profile>;       Insert: Insert<Profile>;       Update: Update<Profile>       };
      teams:          { Row: Row<Team>;          Insert: Insert<Team>;          Update: Update<Team>          };
      matches:        { Row: Row<Match>;         Insert: Insert<Match>;         Update: Update<Match>         };
      leagues:        { Row: Row<League>;        Insert: Insert<League>;        Update: Update<League>        };
      league_members: { Row: Row<LeagueMember>;  Insert: Insert<LeagueMember>;  Update: Update<LeagueMember>  };
      predictions:    { Row: Row<Prediction>;    Insert: Insert<Prediction>;    Update: Update<Prediction>    };
      scores:         { Row: Row<Score>;         Insert: Insert<Score>;         Update: Update<Score>         };
    };
    Views: Record<string, never>;
    Functions: {
      generate_join_code: { Args: Record<string, never>; Returns: string };
      current_org_id:     { Args: Record<string, never>; Returns: string };
    };
    Enums: {
      match_status: MatchStatus;
      match_stage:  MatchStage;
      league_role:  LeagueRole;
    };
  };
}
