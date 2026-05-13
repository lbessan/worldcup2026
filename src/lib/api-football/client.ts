/**
 * Wrapper mínimo de API-Football (v3).
 * Docs: https://www.api-football.com/documentation-v3
 *
 * Mundial 2026 → league = 1, season = 2026 (FIFA World Cup).
 */

const HOST = process.env.API_FOOTBALL_HOST ?? "v3.football.api-sports.io";
const BASE = `https://${HOST}`;

export const WC2026 = { league: 1, season: 2026 } as const;

type FixtureResponse = {
  response: Array<{
    fixture: {
      id: number;
      date: string;             // ISO
      timestamp: number;
      venue: { name: string | null; city: string | null };
      status: { short: string; long: string }; // NS, 1H, HT, 2H, FT, PST, CANC, ...
    };
    league: {
      id: number;
      season: number;
      round: string;            // "Group A - 1", "Round of 16", "Quarter-finals", ...
    };
    teams: {
      home: { id: number; name: string; logo: string };
      away: { id: number; name: string; logo: string };
    };
    goals: { home: number | null; away: number | null };
    score: { halftime: { home: number | null; away: number | null } };
  }>;
};

type TeamsResponse = {
  response: Array<{
    team: { id: number; name: string; code: string | null; logo: string };
  }>;
};

async function call<T>(path: string): Promise<T> {
  if (!process.env.API_FOOTBALL_KEY) {
    throw new Error("API_FOOTBALL_KEY no configurada");
  }
  const res = await fetch(`${BASE}${path}`, {
    headers: { "x-apisports-key": process.env.API_FOOTBALL_KEY },
    // Sin cache: estos endpoints se consumen desde route handlers/scripts
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API-Football ${path} → HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/* ----------------------------- Endpoints ----------------------------- */

export function getWorldCupFixtures() {
  return call<FixtureResponse>(`/fixtures?league=${WC2026.league}&season=${WC2026.season}`);
}

export function getWorldCupTeams() {
  return call<TeamsResponse>(`/teams?league=${WC2026.league}&season=${WC2026.season}`);
}

export function getLiveFixtures() {
  // Solo los partidos del Mundial que están en vivo
  return call<FixtureResponse>(`/fixtures?league=${WC2026.league}&season=${WC2026.season}&live=all`);
}

/* ----------------------------- Mapeos -------------------------------- */

export function mapStatus(short: string): "scheduled" | "live" | "finished" | "postponed" | "cancelled" {
  if (["1H", "HT", "2H", "ET", "BT", "P", "SUSP", "INT", "LIVE"].includes(short)) return "live";
  if (["FT", "AET", "PEN"].includes(short)) return "finished";
  if (["PST", "TBD"].includes(short)) return "postponed";
  if (["CANC", "ABD", "AWD", "WO"].includes(short)) return "cancelled";
  return "scheduled";
}

/**
 * Mapea el `round` de API-Football a nuestro enum match_stage.
 * Ejemplos: "Group A - 1", "Round of 32", "Round of 16",
 *           "Quarter-finals", "Semi-finals", "3rd Place Final", "Final".
 */
export function mapStage(round: string): {
  stage: "group" | "round_of_32" | "round_of_16" | "quarter_final" | "semi_final" | "third_place" | "final";
  group_code: string | null;
  matchday: number | null;
} {
  const r = round.toLowerCase();
  if (r.startsWith("group")) {
    // "Group A - 1"
    const m = /group\s+([a-l])\s*-\s*(\d+)/i.exec(round);
    return { stage: "group", group_code: m?.[1]?.toUpperCase() ?? null, matchday: m ? Number(m[2]) : null };
  }
  if (r.includes("round of 32"))    return { stage: "round_of_32",   group_code: null, matchday: null };
  if (r.includes("round of 16"))    return { stage: "round_of_16",   group_code: null, matchday: null };
  if (r.includes("quarter"))        return { stage: "quarter_final", group_code: null, matchday: null };
  if (r.includes("semi"))           return { stage: "semi_final",    group_code: null, matchday: null };
  if (r.includes("3rd") || r.includes("third")) return { stage: "third_place", group_code: null, matchday: null };
  return { stage: "final", group_code: null, matchday: null };
}
