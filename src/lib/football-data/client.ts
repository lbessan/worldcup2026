/**
 * Wrapper de football-data.org (v4).
 * Docs: https://www.football-data.org/documentation/api
 *
 * Mundial 2026 → competition code "WC", season 2026.
 *
 * Plan gratuito: 10 requests/minuto, sin límite mensual.
 * Cubre fixtures, equipos, marcadores y estado del partido.
 * No cubre eventos detallados (goleadores, tarjetas, cambios).
 */

const BASE = "https://api.football-data.org/v4";

export const WC2026 = { competition: "WC", season: 2026 } as const;

/* -------------------------- Tipos de la API -------------------------- */

export type FdMatchStatus =
  | "SCHEDULED" | "TIMED" | "IN_PLAY" | "PAUSED"
  | "FINISHED" | "SUSPENDED" | "POSTPONED" | "CANCELLED" | "AWARDED";

export type FdStage =
  | "GROUP_STAGE"
  | "LAST_32" | "LAST_16"
  | "QUARTER_FINALS" | "SEMI_FINALS"
  | "THIRD_PLACE" | "FINAL";

type FdTeam = {
  id: number;
  name: string;
  tla: string | null;
  crest: string | null;
};

type FdMatch = {
  id: number;
  utcDate: string;
  status: FdMatchStatus;
  stage: FdStage;
  group: string | null;     // "GROUP_A"
  matchday: number | null;
  homeTeam: FdTeam;
  awayTeam: FdTeam;
  score: {
    fullTime: { home: number | null; away: number | null };
    halfTime: { home: number | null; away: number | null };
  };
  venue?: string | null;
};

type MatchesResponse = { matches: FdMatch[]; count: number };
type TeamsResponse   = { teams: FdTeam[]; count: number };

/* ---------------------------- Fetch helper --------------------------- */

async function call<T>(path: string): Promise<T> {
  if (!process.env.FOOTBALL_DATA_TOKEN) {
    throw new Error("FOOTBALL_DATA_TOKEN no configurada");
  }
  const res = await fetch(`${BASE}${path}`, {
    headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_TOKEN },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`football-data.org ${path} → HTTP ${res.status} ${body}`);
  }
  return res.json() as Promise<T>;
}

/* ----------------------------- Endpoints ----------------------------- */

export function getWorldCupTeams() {
  return call<TeamsResponse>(`/competitions/${WC2026.competition}/teams?season=${WC2026.season}`);
}

export function getWorldCupMatches() {
  return call<MatchesResponse>(`/competitions/${WC2026.competition}/matches?season=${WC2026.season}`);
}

/** Solo partidos en vivo (status IN_PLAY o PAUSED). */
export function getLiveMatches() {
  return call<MatchesResponse>(
    `/competitions/${WC2026.competition}/matches?season=${WC2026.season}&status=IN_PLAY,PAUSED`
  );
}

/* ------------------------------- Mapeos ------------------------------ */

export function mapStatus(s: FdMatchStatus):
  "scheduled" | "live" | "finished" | "postponed" | "cancelled" {
  switch (s) {
    case "IN_PLAY":
    case "PAUSED":
      return "live";
    case "FINISHED":
    case "AWARDED":
      return "finished";
    case "POSTPONED":
    case "SUSPENDED":
      return "postponed";
    case "CANCELLED":
      return "cancelled";
    case "SCHEDULED":
    case "TIMED":
    default:
      return "scheduled";
  }
}

export function mapStage(stage: FdStage):
  "group" | "round_of_32" | "round_of_16" | "quarter_final" | "semi_final" | "third_place" | "final" {
  switch (stage) {
    case "GROUP_STAGE":    return "group";
    case "LAST_32":        return "round_of_32";
    case "LAST_16":        return "round_of_16";
    case "QUARTER_FINALS": return "quarter_final";
    case "SEMI_FINALS":    return "semi_final";
    case "THIRD_PLACE":    return "third_place";
    case "FINAL":          return "final";
  }
}

/** "GROUP_A" → "A". null o string libre → null. */
export function extractGroupCode(group: string | null): string | null {
  if (!group) return null;
  const m = /^GROUP_([A-Z])$/.exec(group);
  return m?.[1] ?? null;
}

export type { FdMatch, FdTeam, MatchesResponse, TeamsResponse };
