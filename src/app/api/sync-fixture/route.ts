import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  getWorldCupMatches,
  getWorldCupTeams,
  mapStage,
  mapStatus,
  extractGroupCode,
} from "@/lib/football-data/client";

/**
 * Cron que popula `teams` y `matches` con datos de football-data.org.
 *
 * Protección: header `x-cron-secret: $CRON_SECRET`.
 * Configurado como Vercel Cron diario en vercel.json.
 *
 * Idempotente: usa upsert por api_id.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // --- 1. Teams ---
  const teamsRes = await getWorldCupTeams();
  const teamRows = teamsRes.teams.map((t) => ({
    api_id: t.id,
    name: t.name,
    short_name: t.tla,
    flag_url: t.crest,
  }));
  if (teamRows.length > 0) {
    const { error } = await admin.from("teams").upsert(teamRows, { onConflict: "api_id" });
    if (error) return NextResponse.json({ stage: "teams", error: error.message }, { status: 500 });
  }

  // Lookup api_id → uuid
  const { data: allTeams } = await admin.from("teams").select("id, api_id");
  const teamIdByApi = new Map<number, string>(
    (allTeams ?? []).map((t: any) => [t.api_id, t.id])
  );

  // --- 2. Matches ---
  const matchesRes = await getWorldCupMatches();
  const matchRows = matchesRes.matches.map((m) => ({
    api_id: m.id,
    stage: mapStage(m.stage),
    group_code: extractGroupCode(m.group),
    matchday: m.matchday,
    home_team_id: teamIdByApi.get(m.homeTeam.id) ?? null,
    away_team_id: teamIdByApi.get(m.awayTeam.id) ?? null,
    kickoff_at: m.utcDate,
    venue: m.venue ?? null,
    city: null, // football-data.org no expone la ciudad
    status: mapStatus(m.status),
    home_goals: m.score.fullTime.home,
    away_goals: m.score.fullTime.away,
    home_goals_ht: m.score.halfTime.home,
    away_goals_ht: m.score.halfTime.away,
  }));

  if (matchRows.length > 0) {
    const { error } = await admin.from("matches").upsert(matchRows, { onConflict: "api_id" });
    if (error) return NextResponse.json({ stage: "matches", error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    teams: teamRows.length,
    matches: matchRows.length,
    syncedAt: new Date().toISOString(),
  });
}

// GET para que el cron de Vercel (que dispara por GET) también funcione.
export async function GET(req: NextRequest) {
  return POST(req);
}
